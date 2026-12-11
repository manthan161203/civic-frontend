/**
 * The bottom sheet the profile edits open in (ui/Sheet): a title with a close button,
 * scrolling content, and Cancel / Save pinned at the bottom.
 */

import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import Button from '../../components/ui/Button';
import Sheet from '../../components/ui/Sheet';
import { useT } from '@/i18n';
import { useTheme } from '../../theme';

interface ProfileSheetProps {
  title: string;
  isVisible: boolean;
  isSaving: boolean;
  saveLabel: string;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
}

export default function ProfileSheet({
  title,
  isVisible,
  isSaving,
  saveLabel,
  onClose,
  onSave,
  children,
}: ProfileSheetProps) {
  const t = useT();
  return (
    <Sheet
      isVisible={isVisible}
      onClose={onClose}
      title={title}
      footer={
        <View style={styles.actions}>
          <Button variant="secondary" onPress={onClose} style={styles.action}>
            {t('common.actions.cancel')}
          </Button>
          <Button onPress={onSave} isLoading={isSaving} loadingText={t('common.words.saving')} style={styles.action}>
            {saveLabel}
          </Button>
        </View>
      }
    >
      {children}
    </Sheet>
  );
}

/** A labelled group inside a profile sheet: the label above the field, in the theme's type. */
export function useFieldStyles() {
  const theme = useTheme();
  return useMemo(
    () =>
      StyleSheet.create({
        group: { gap: 6, marginBottom: 6 },
        label: { ...theme.type.label, color: theme.colors['ink-muted'] },
      }),
    [theme],
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1 },
});
