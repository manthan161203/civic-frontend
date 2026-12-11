/**
 * Filing a report: check for similar issues nearby, send it (or keep it on
 * the device when there is no connection), then upload the photos.
 *
 * Reporting a problem is exactly when a citizen is least likely to have
 * signal: a flooded underpass, a basement car park. Offline reports replay
 * through POST /sync when the connection returns; photos cannot travel in that
 * JSON batch, so they wait on the device for the new issue's id.
 */

import { useState } from 'react';
import { toApiError } from '@civic/api-client';
import type { IssueCreate, IssueResponse } from '@civic/api-types';

import { ACTIONS, enqueue } from '../../../api/offlineQueue';
import { notify, notifyError } from '../../../lib/notify';
import { logger } from '../../../utils/logger';
import { issuesApi } from '../issues.api';
import { buildPhotoForm, type LocalPhoto } from '../photoForm.utils';

const DUPLICATE_RADIUS_KM = 0.3;

export type SubmitOutcome =
  | { kind: 'reported'; issueId: string }
  | { kind: 'saved_offline' }
  /** `placeError`: the server refused the place (no ward covers it); the screen shows it on the Place step. */
  | { kind: 'not_sent'; placeError?: string };

/** The fields the server names when it refuses where a report is. */
const PLACE_FIELDS = ['location', 'ward_id'] as const;
/** ValidationError prefixes its message with "Invalid <field>: "; the rest is the plain sentence. */
const FIELD_PREFIX = /^Invalid [\w ]+:\s*/;

/** The server's own words when it refused the place, e.g. a point outside every ward (422). */
function findPlaceError(error: unknown): string | null {
  const fieldErrors = toApiError(error).fieldErrors;
  const message = PLACE_FIELDS.map((field) => fieldErrors?.[field]).find(Boolean);
  return message ? message.replace(FIELD_PREFIX, '') : null;
}

function describePhotos(count: number): string {
  return `${count} photo${count === 1 ? '' : 's'}`;
}

async function saveOffline(report: IssueCreate, photos: LocalPhoto[]): Promise<void> {
  await enqueue(ACTIONS.CREATE_ISSUE, { payload: report, local: { photos } });
}

export function useReportSubmission({ isOffline }: { isOffline: boolean }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [duplicates, setDuplicates] = useState<IssueResponse[]>([]);

  /** Open issues of the same type within 300 m. A failed check does not stop the report. */
  const findDuplicates = async (report: IssueCreate): Promise<IssueResponse[]> => {
    if (isOffline) return [];
    try {
      const nearby = await issuesApi.listNearby({
        latitude: report.latitude,
        longitude: report.longitude,
        radiusKm: DUPLICATE_RADIUS_KM,
        issueType: report.issue_type,
      });
      return nearby.filter((issue) => issue.status !== 'resolved');
    } catch {
      return [];
    }
  };

  const send = async (report: IssueCreate, photos: LocalPhoto[]): Promise<SubmitOutcome> => {
    setDuplicates([]);
    setIsSubmitting(true);
    try {
      if (isOffline) {
        await saveOffline(report, photos);
        notify.warn(
          photos.length
            ? `Saved offline. Your report and ${describePhotos(photos.length)} go out when you reconnect.`
            : 'Saved offline. Your report goes out when you reconnect.',
          6000,
        );
        return { kind: 'saved_offline' };
      }

      let created: IssueResponse;
      try {
        created = await issuesApi.report(report);
      } catch (error) {
        // The connection dropped mid-submit: keep the report rather than lose
        // what was typed and photographed.
        const apiError = toApiError(error);
        if (apiError.kind === 'network' || apiError.kind === 'timeout') {
          await saveOffline(report, photos);
          notify.warn('Connection lost — saved. Your report goes out when you reconnect.', 6000);
          return { kind: 'saved_offline' };
        }
        throw error;
      }

      // The issue exists from here on. A photo failure used to be treated as
      // the report failing, and a dropped connection then queued and filed it
      // a second time.
      if (photos.length) {
        try {
          await issuesApi.addPhotos(created.id, await buildPhotoForm(photos));
        } catch (error) {
          logger.warn('Report', 'Photo upload failed after the issue was created', error);
          notify.warn(`Reported, but the ${describePhotos(photos.length)} did not upload.`, 6000);
          return { kind: 'reported', issueId: created.id };
        }
      }
      notify.success('Reported. Thank you.');
      return { kind: 'reported', issueId: created.id };
    } catch (error) {
      const placeError = findPlaceError(error);
      if (placeError) {
        notify.error(placeError, 6000);
        return { kind: 'not_sent', placeError };
      }
      notifyError(error, 'Could not send the report.');
      return { kind: 'not_sent' };
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Sends the report, unless similar issues are nearby: then they are shown
   * and the outcome is `not_sent` until the reporter picks one or reports anyway.
   */
  const submit = async (report: IssueCreate, photos: LocalPhoto[]): Promise<SubmitOutcome> => {
    setIsSubmitting(true);
    const found = await findDuplicates(report);
    setIsSubmitting(false);
    if (found.length) {
      setDuplicates(found);
      return { kind: 'not_sent' };
    }
    return send(report, photos);
  };

  return { isSubmitting, duplicates, submit, send, dismissDuplicates: () => setDuplicates([]) };
}
