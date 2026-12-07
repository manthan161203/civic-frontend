/**
 * Options for a screen inside a Tabs layout that has no tab button but is opened with
 * router.push or a redirect (setup, leaderboard, subscriptions, task history, shifts).
 *
 * Hide the button with tabBarItemStyle, never with `href: null`. On web, expo-router leaves a
 * route with `href: null` out of the URL mapping, so navigating to it lands on the first tab
 * instead. For setup that was a freeze: the root layout redirected an incomplete profile to
 * /setup, the tab router fell back to the home tab, the root layout redirected again, and the
 * two looped until React stopped with "Maximum update depth exceeded".
 */
export const HIDDEN_TAB_OPTIONS = {
  tabBarItemStyle: { display: 'none' },
} as const;
