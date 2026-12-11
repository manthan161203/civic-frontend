/**
 * The issue screen's top bar: back, the issue's type, and report and share. It is a solid bar
 * from the top of the screen (status bar included) down, laid over the scrolling content, so
 * the content passes beneath it instead of showing through the clock and around the buttons.
 * The screen measures it (`onHeightChange`) to start its content just below.
 */

import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';

import IconButton from '../../../components/ui/IconButton';
import ScreenHeader from '../../../components/ui/ScreenHeader';

/** The bar's height under the status bar before it has been measured: a 42 dp button and padding. */
export const TOP_BAR_CONTENT_HEIGHT = 62;
const BUTTON_SIZE = 42;

interface IssueTopBarProps {
  title: string;
  onBack: () => void;
  /** Report and share; left out while the issue loads. */
  onFlag?: () => void;
  onShare?: () => void;
  onHeightChange?: (height: number) => void;
}

export default function IssueTopBar({ title, onBack, onFlag, onShare, onHeightChange }: IssueTopBarProps) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const actions =
    onFlag || onShare ? (
      <>
        {onFlag ? (
          <IconButton icon="flag" accessibilityLabel={t('issue.topBar.report')} onPress={onFlag} variant="soft" size={BUTTON_SIZE} />
        ) : null}
        {onShare ? (
          <IconButton icon="share" accessibilityLabel={t('issue.topBar.share')} onPress={onShare} variant="soft" size={BUTTON_SIZE} />
        ) : null}
      </>
    ) : undefined;

  return (
    <View
      style={styles.bar}
      onLayout={(event) => onHeightChange?.(event.nativeEvent.layout.height)}
    >
      <ScreenHeader
        variant="surface"
        title={title}
        onBack={onBack}
        right={actions}
        style={[styles.header, { paddingTop: insets.top + 10 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: { paddingHorizontal: 16, paddingBottom: 10 },
});
