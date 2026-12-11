/**
 * How each reward event reads in a points history, for citizens and workers alike. One entry per
 * event the backend records (POINT_VALUES and RESOLUTION_REVERSED_EVENT in civic-backend
 * app/services/rewards_service.py), so no row falls back to a raw key.
 */

import type { IconName } from '../../components/ui/Icon';
import type { TileTone } from '../../components/ui/IconTile';

export interface RewardEventMeta {
  icon: IconName;
  tone: TileTone;
  label: string;
}

export const REWARD_EVENT_META: Readonly<Record<string, RewardEventMeta>> = {
  report_issue: { icon: 'file-text', tone: 'primary', label: 'Reported an issue' },
  first_report: { icon: 'gift', tone: 'accent', label: 'First report bonus' },
  issue_resolved: { icon: 'check-circle', tone: 'success', label: 'Your report was fixed' },
  vote_received: { icon: 'thumbs-up', tone: 'saffron', label: 'Upvote on your report' },
  rate_issue: { icon: 'star', tone: 'saffron', label: 'Rated a fix' },
  aadhar_verified: { icon: 'shield-check', tone: 'success', label: 'Aadhaar verified' },
  resolve_issue: { icon: 'check-circle', tone: 'success', label: 'Fixed an issue' },
  first_resolution: { icon: 'gift', tone: 'accent', label: 'First fix bonus' },
  five_star_rating: { icon: 'star', tone: 'saffron', label: 'Five-star rating' },
  fast_resolve: { icon: 'zap', tone: 'info', label: 'Fast fix bonus' },
  weekly_streak: { icon: 'flame', tone: 'danger', label: 'Weekly streak' },
  resolution_reversed: { icon: 'undo', tone: 'neutral', label: 'Fix reopened, points taken back' },
};

/** The entry for `eventType`; an event the app does not know yet reads in plain words. */
export function getRewardEventMeta(eventType: string | null | undefined): RewardEventMeta {
  const known = eventType ? REWARD_EVENT_META[eventType] : undefined;
  if (known) return known;
  const words = (eventType ?? '').replace(/_/g, ' ').trim();
  return {
    icon: 'circle-dot',
    tone: 'neutral',
    label: words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Points',
  };
}
