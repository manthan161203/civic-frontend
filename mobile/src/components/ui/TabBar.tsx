/**
 * The floating tab bar (docs/DESIGN-SYSTEM.md, section 5): a white, rounded bar over the canvas
 * with four tabs and, in the middle, the raised saffron civic action: Report for citizens,
 * Tasks for workers. Given to expo-router's `<Tabs tabBar={...}>`.
 *
 * Only the routes listed in `items` get a button; every other screen in the navigator (setup,
 * leaderboard, notifications...) is opened by router.push and keeps HIDDEN_TAB_OPTIONS. A screen
 * whose options set `tabBarStyle: { display: 'none' }` hides the bar (setup, the report flow).
 *
 * The bar sits in the layout under the screens rather than over them, so no content or focus
 * ever hides behind it (WCAG 2.4.11).
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { useT } from '../../i18n';
import { haptics } from '../../lib/haptics';
import { useTheme } from '../../theme';
import Icon, { type IconName } from './Icon';

export interface TabBarItem {
  /** The route file's name: "index", "map", "report". */
  name: string;
  label: string;
  icon: IconName;
  /** The raised saffron button in the middle. */
  isCentral?: boolean;
  badgeCount?: number;
  accessibilityLabel?: string;
}

interface TabBarProps extends BottomTabBarProps {
  items: readonly TabBarItem[];
}

const BAR_HEIGHT = 68;
const CENTRAL_SIZE = 60;
const CENTRAL_LIFT = 30;
/**
 * How far the raised middle button reaches up into the screen above the bar. A list on a tab
 * screen adds it to its bottom padding, or the button covers the last row's buttons.
 */
export const TAB_BAR_CENTRAL_OVERHANG = CENTRAL_LIFT;
const MAX_BADGE = 99;
const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };

export default function TabBar({ state, descriptors, emitter, navigateToTab, insets, items }: TabBarProps) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const focusedRoute = state.routes[state.index];
  const focusedOptions = focusedRoute ? descriptors[focusedRoute.key]?.options : undefined;
  const focusedBarStyle = focusedOptions?.tabBarStyle as { display?: string } | undefined;
  if (focusedBarStyle?.display === 'none') return null;

  const press = (routeKey: string, isFocused: boolean) => {
    const event = emitter.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });
    if (!isFocused && !event.defaultPrevented) {
      haptics.selection();
      navigateToTab(routeKey);
    }
  };

  return (
    <View
      style={[styles.dock, { backgroundColor: colors.canvas, paddingBottom: Math.max(insets.bottom, 12) }]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.bar,
          theme.elevation[2],
          { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: theme.radius.xl + 2 },
        ]}
        accessibilityRole="tablist"
      >
        {items.map((item) => {
          const route = state.routes.find((candidate) => candidate.name === item.name);
          if (!route) return null;
          const isFocused = focusedRoute?.key === route.key;
          const label = item.accessibilityLabel ?? item.label;

          if (item.isCentral) {
            return (
              <Pressable
                key={route.key}
                onPress={() => press(route.key, isFocused)}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: isFocused }}
                style={({ pressed }) => [styles.centralSlot, pressed && styles.pressed]}
              >
                <View
                  style={[
                    styles.centralRing,
                    { borderColor: colors.canvas, borderRadius: theme.radius.lg + 6, backgroundColor: colors.canvas },
                  ]}
                >
                  <LinearGradient
                    colors={theme.saffronGradient}
                    start={GRADIENT_START}
                    end={GRADIENT_END}
                    style={[styles.central, { borderRadius: theme.radius.lg + 2 }]}
                  >
                    <Icon name={item.icon} size={26} color={colors['on-saffron']} strokeWidth={2.6} />
                  </LinearGradient>
                </View>
                <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors['ink-muted'] }]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          }

          const ink = isFocused ? colors.primary : colors['ink-subtle'];
          const badgeCount = item.badgeCount ?? 0;
          return (
            <Pressable
              key={route.key}
              onPress={() => press(route.key, isFocused)}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityLabel={badgeCount > 0 ? t('nav.tabBar.newCount', { label, count: badgeCount }) : label}
              accessibilityState={{ selected: isFocused }}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View>
                <Icon
                  name={item.icon}
                  size={22}
                  color={ink}
                  fill={isFocused ? colors['primary-soft'] : 'none'}
                />
                {badgeCount > 0 ? (
                  <View style={[styles.badge, { backgroundColor: colors.saffron, borderRadius: theme.radius.full }]}>
                    <Text style={[theme.fonts.extrabold, styles.badgeText, { color: colors['on-saffron'] }]}>
                      {badgeCount > MAX_BADGE ? `${MAX_BADGE}+` : badgeCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[theme.type.caption, isFocused ? theme.fonts.bold : theme.fonts.semibold, { color: ink }]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { paddingHorizontal: 14, paddingTop: 6 },
  bar: {
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: StyleSheet.hairlineWidth,
  },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3 },
  pressed: { opacity: 0.7 },
  centralSlot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: BAR_HEIGHT, paddingBottom: 6 },
  centralRing: {
    position: 'absolute',
    top: -CENTRAL_LIFT,
    borderWidth: 6,
  },
  central: { width: CENTRAL_SIZE, height: CENTRAL_SIZE, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12 },
});
