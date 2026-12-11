/**
 * A calm note on Today when the worker's position is not being shared: the permission was
 * refused, or the phone's location is off. It replaces the system prompt that used to reopen
 * in a loop (B59). Its button is the only thing that asks again; the cross hides it until the
 * problem changes.
 */

import { Linking, StyleSheet, Text, View } from 'react-native';

import Button from '../../../components/ui/Button';
import IconButton from '../../../components/ui/IconButton';
import IconTile from '../../../components/ui/IconTile';
import { useT } from '../../../i18n';
import { useTheme } from '../../../theme';
import { shareWorkerLocation, useWorkerLocationStore } from '../workerLocation';

export default function WorkerLocationNotice() {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const { status, canAskAgain, isNoticeDismissed, dismissNotice } = useWorkerLocationStore();

  if (isNoticeDismissed || (status !== 'permissionDenied' && status !== 'servicesOff')) return null;

  const isServicesOff = status === 'servicesOff';
  const message = isServicesOff
    ? t('components.workerLocation.servicesOff')
    : t('components.workerLocation.permissionDenied');
  // Once Android stops showing the prompt, only the app's settings page can change it.
  const opensSettings = !isServicesOff && !canAskAgain;

  return (
    <View
      style={[styles.notice, { backgroundColor: colors['warning-soft'], borderRadius: theme.radius.md }]}
      accessibilityRole="summary"
    >
      <IconTile icon="pin" tone="warning" size={36} />
      <View style={styles.body}>
        <Text style={[theme.type.body, { color: colors['warning-strong'] }]}>{message}</Text>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => {
            if (opensSettings) Linking.openSettings().catch(() => undefined);
            else shareWorkerLocation({ isUserInitiated: true });
          }}
        >
          {isServicesOff
            ? t('components.workerLocation.turnOn')
            : opensSettings
              ? t('components.workerLocation.openSettings')
              : t('components.workerLocation.allow')}
        </Button>
      </View>
      <IconButton icon="close" accessibilityLabel={t('components.workerLocation.hide')} variant="plain" size={36} onPress={dismissNotice} />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, marginBottom: 12 },
  body: { flex: 1, gap: 10, alignItems: 'flex-start' },
});
