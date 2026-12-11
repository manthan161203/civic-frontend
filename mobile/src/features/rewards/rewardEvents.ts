/**
 * How each reward event reads in a points history, for citizens and workers alike. One entry per
 * event the backend records (POINT_VALUES and RESOLUTION_REVERSED_EVENT in civic-backend
 * app/services/rewards_service.py), so no row falls back to a raw key.
 */

import type { IconName } from '../../components/ui/Icon';
import type { TileTone } from '../../components/ui/IconTile';
import { t as translateNow, type Translate } from '@/i18n';

export interface RewardEventMeta {
  icon: IconName;
  tone: TileTone;
  label: string;
}

interface RewardEventEntry {
  icon: IconName;
  tone: TileTone;
  labelKey: string;
}

export const REWARD_EVENT_META: Readonly<Record<string, RewardEventEntry>> = {
  report_issue: { icon: 'file-text', tone: 'primary', labelKey: 'citizen.rewardEvents.reportIssue' },
  first_report: { icon: 'gift', tone: 'accent', labelKey: 'citizen.rewardEvents.firstReport' },
  issue_resolved: { icon: 'check-circle', tone: 'success', labelKey: 'citizen.rewardEvents.issueResolved' },
  vote_received: { icon: 'thumbs-up', tone: 'saffron', labelKey: 'citizen.rewardEvents.voteReceived' },
  rate_issue: { icon: 'star', tone: 'saffron', labelKey: 'citizen.rewardEvents.rateIssue' },
  aadhar_verified: { icon: 'shield-check', tone: 'success', labelKey: 'citizen.rewardEvents.aadhaarVerified' },
  resolve_issue: { icon: 'check-circle', tone: 'success', labelKey: 'citizen.rewardEvents.resolveIssue' },
  first_resolution: { icon: 'gift', tone: 'accent', labelKey: 'citizen.rewardEvents.firstResolution' },
  five_star_rating: { icon: 'star', tone: 'saffron', labelKey: 'citizen.rewardEvents.fiveStarRating' },
  fast_resolve: { icon: 'zap', tone: 'info', labelKey: 'citizen.rewardEvents.fastResolve' },
  weekly_streak: { icon: 'flame', tone: 'danger', labelKey: 'citizen.rewardEvents.weeklyStreak' },
  resolution_reversed: { icon: 'undo', tone: 'neutral', labelKey: 'citizen.rewardEvents.resolutionReversed' },
};

/**
 * The entry for `eventType`, its label in the app's language; an event the app does not know
 * yet reads in plain words. A component passes its own `t` from `useT()`.
 */
export function getRewardEventMeta(eventType: string | null | undefined, t: Translate = translateNow): RewardEventMeta {
  const known = eventType ? REWARD_EVENT_META[eventType] : undefined;
  if (known) return { icon: known.icon, tone: known.tone, label: t(known.labelKey) };
  const words = (eventType ?? '').replace(/_/g, ' ').trim();
  return {
    icon: 'circle-dot',
    tone: 'neutral',
    label: words ? words.charAt(0).toUpperCase() + words.slice(1) : t('citizen.rewardEvents.fallback'),
  };
}

/**
 * The backend's level names (rewards_service._LEVELS) as keys; the worker screens own the words
 * (`worker.levels.*`) and the citizen screens show the same ones.
 */
const REWARD_LEVEL_NAME_KEYS: Readonly<Record<string, string>> = {
  Newcomer: 'worker.levels.newcomer',
  Active: 'worker.levels.active',
  Contributor: 'worker.levels.contributor',
  Champion: 'worker.levels.champion',
  Hero: 'worker.levels.hero',
  Legend: 'worker.levels.legend',
};

/** A level name in the app's language; one this version does not know is shown as the server sent it. */
export function getRewardLevelLabel(levelName: string | null | undefined, t: Translate = translateNow): string {
  if (!levelName) return '';
  const key = REWARD_LEVEL_NAME_KEYS[levelName];
  return key ? t(key) : levelName;
}
