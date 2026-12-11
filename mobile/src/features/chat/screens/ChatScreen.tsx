/**
 * The civic assistant. Questions go to /api/v1/chat, which answers from the user's own data
 * (their issues, points, announcements) and nothing more. Opened from an issue, the chat is
 * about that issue.
 */

import { getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import Icon from '../../../components/ui/Icon';
import IconTile from '../../../components/ui/IconTile';
import ScreenHeader from '../../../components/ui/ScreenHeader';
import { haptics } from '../../../lib/haptics';
import { enterFade } from '../../../lib/motion';
import { useAuthStore } from '../../../store/authStore';
import { useTheme, type Theme } from '../../../theme';
import { useIssue } from '../../issues/issues.queries';
import {
  MAX_MESSAGE_CHARACTERS,
  SHOW_COUNT_FROM,
  buildGeneralSuggestions,
  buildIssueSuggestions,
  parseReply,
  type ReplyBlock,
} from '../chat.utils';
import { useChat, type ChatMessage } from '../useChat';
import { useLanguage, useT } from '@/i18n';

const TYPING_DOT_COUNT = 3;
const TYPING_PULSE_MS = 600;

export default function ChatScreen() {
  const t = useT();
  const language = useLanguage();
  const { issue_id: issueIdParam } = useLocalSearchParams<{ issue_id?: string }>();
  const issueId = typeof issueIdParam === 'string' && issueIdParam ? issueIdParam : null;
  const router = useRouter();
  const userName = useAuthStore((state: { user?: { name?: string } | null }) => state.user?.name);
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { data: issue } = useIssue(issueId);
  const { messages, send, isSending } = useChat(issueId);
  const [draft, setDraft] = useState('');

  // Rebuilt on every render, so a language change shows at once.
  const suggestions = issue ? buildIssueSuggestions(issue) : buildGeneralSuggestions();
  const greeting = issue
    ? t('issue.chat.greetingIssue', { type: getIssueTypeLabel(issue.issue_type, language).toLowerCase() })
    : userName
      ? t('issue.chat.greetingNamed', { name: userName })
      : t('issue.chat.greeting');

  const submit = (text: string) => {
    if (!text.trim() || isSending) return;
    haptics.tap();
    send(text);
    setDraft('');
  };

  // Newest at the bottom: the list is inverted, so the data runs newest first.
  const newestFirst = useMemo(() => [...messages].reverse(), [messages]);

  // Back to the issue it was opened from, or Home.
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.navigate('/(citizen)/');
  };

  return (
    // The header is inside, so the view starts at the top of the screen and needs no offset. The
    // composer rides on the keyboard on Android too (keyboard-controller); React Native's own
    // avoider did nothing there, so the question box sat under the keyboard.
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <ScreenHeader
        variant="surface"
        title={t('issue.chat.title')}
        subtitle={t('issue.chat.subtitle')}
        onBack={goBack}
      />
      {issue && (
        <Pressable
          style={styles.context}
          onPress={() => router.push(`/issue/${issue.id}`)}
          accessibilityRole="link"
          accessibilityLabel={t('issue.chat.contextA11y', {
            type: getIssueTypeLabel(issue.issue_type, language),
            status: getIssueStatusLabel(issue.status, language),
          })}
        >
          <IconTile icon="file-text" tone="primary" size={32} />
          <Text style={styles.contextText} numberOfLines={1}>
            {getIssueTypeLabel(issue.issue_type, language)} · {getIssueStatusLabel(issue.status, language)}
          </Text>
          <Icon name="chevron-right" size={16} color={theme.colors['ink-subtle']} />
        </Pressable>
      )}

      <FlatList
        inverted
        data={newestFirst}
        keyExtractor={(message) => message.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={isSending ? <TypingIndicator styles={styles} /> : undefined}
        ListFooterComponent={
          <View style={[styles.bubble, styles.assistantBubble]}>
            <Text style={styles.assistantText}>{greeting}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <MessageBubble message={item} styles={styles} onRetry={submit} />
        )}
      />

      {messages.length === 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.suggestionRow}
          contentContainerStyle={styles.suggestions}
          keyboardShouldPersistTaps="handled"
        >
          {suggestions.map((suggestion) => (
            <Pressable
              key={suggestion.label}
              style={styles.chip}
              onPress={() => submit(suggestion.prompt)}
              accessibilityRole="button"
            >
              <Text style={styles.chipText}>{suggestion.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <View style={styles.composer}>
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder={t('issue.chat.placeholder')}
            placeholderTextColor={theme.colors['ink-subtle']}
            multiline
            maxLength={MAX_MESSAGE_CHARACTERS}
            accessibilityLabel={t('issue.chat.inputA11y')}
          />
          {draft.length >= SHOW_COUNT_FROM && (
            <Text style={styles.count}>
              {draft.length}/{MAX_MESSAGE_CHARACTERS}
            </Text>
          )}
        </View>
        <Pressable
          style={[styles.send, (!draft.trim() || isSending) && styles.sendDisabled]}
          onPress={() => submit(draft)}
          disabled={!draft.trim() || isSending}
          accessibilityRole="button"
          accessibilityLabel={t('issue.chat.send')}
          accessibilityState={{ disabled: !draft.trim() || isSending, busy: isSending }}
        >
          <Icon name="arrow-up" size={20} color={theme.colors['on-primary']} strokeWidth={2.4} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

type Styles = ReturnType<typeof createStyles>;

function MessageBubble({
  message,
  styles,
  onRetry,
}: {
  message: ChatMessage;
  styles: Styles;
  onRetry: (prompt: string) => void;
}) {
  const t = useT();
  if (message.role === 'user') {
    return (
      <Animated.View entering={enterFade} style={[styles.bubble, styles.userBubble]}>
        <Text style={styles.userText}>{message.text}</Text>
      </Animated.View>
    );
  }
  const isError = Boolean(message.failedPrompt);
  return (
    <Animated.View
      entering={enterFade}
      style={[styles.bubble, styles.assistantBubble, isError && styles.errorBubble]}
      accessibilityLiveRegion="polite"
    >
      {isError ? (
        <Text style={styles.errorText}>{message.text}</Text>
      ) : (
        parseReply(message.text).map((block, index) => (
          <ReplyLine key={index} block={block} styles={styles} />
        ))
      )}
      {message.failedPrompt && (
        <Pressable
          onPress={() => onRetry(message.failedPrompt as string)}
          accessibilityRole="button"
          style={styles.retry}
        >
          <Text style={styles.retryText}>{t('issue.chat.retry')}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

function ReplyLine({ block, styles }: { block: ReplyBlock; styles: Styles }) {
  const text = (
    <Text style={[styles.assistantText, block.kind === 'bullet' && styles.bulletText]}>
      {block.parts.map((part, index) => (
        <Text key={index} style={part.isCode ? styles.code : part.isBold ? styles.bold : undefined}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
  if (block.kind === 'paragraph') return <View style={styles.paragraph}>{text}</View>;
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletMark}>•</Text>
      {text}
    </View>
  );
}

function TypingIndicator({ styles }: { styles: Styles }) {
  const t = useT();
  return (
    <View
      style={[styles.bubble, styles.assistantBubble, styles.typing]}
      accessibilityLabel={t('issue.chat.typing')}
    >
      {Array.from({ length: TYPING_DOT_COUNT }, (_, index) => (
        <TypingDot key={index} delayMs={(index * TYPING_PULSE_MS) / TYPING_DOT_COUNT} styles={styles} />
      ))}
    </View>
  );
}

function TypingDot({ delayMs, styles }: { delayMs: number; styles: Styles }) {
  const isReducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    if (isReducedMotion) return;
    const timer = setTimeout(() => {
      opacity.set(withRepeat(withTiming(1, { duration: TYPING_PULSE_MS }), -1, true));
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, isReducedMotion, opacity]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.dot, pulse]} />;
}

function createStyles({ colors, space, radius, type, fonts }: Theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.canvas },
    context: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space[2],
      paddingHorizontal: space[4],
      paddingVertical: space[2],
      minHeight: 48,
      backgroundColor: colors['surface-tint'],
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    contextText: { ...type.label, flex: 1, color: colors['primary-strong'] },
    list: { paddingHorizontal: space[4], paddingVertical: space[3], gap: space[2] },
    bubble: {
      maxWidth: '86%',
      paddingHorizontal: space[4],
      paddingVertical: space[3],
      borderRadius: radius.lg,
      marginVertical: space[1],
    },
    userBubble: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: radius.xs },
    userText: { ...type.body, color: colors['on-primary'] },
    assistantBubble: {
      alignSelf: 'flex-start',
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      borderBottomLeftRadius: radius.xs,
    },
    assistantText: { ...type.body, color: colors.ink },
    errorBubble: { backgroundColor: colors['danger-soft'], borderColor: colors['danger-soft'] },
    errorText: { ...type.body, color: colors['danger-strong'] },
    retry: { marginTop: space[2], alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
    retryText: { ...type.label, color: colors['danger-strong'], textDecorationLine: 'underline' },
    paragraph: { marginVertical: space[0.5] },
    bulletRow: { flexDirection: 'row', gap: space[2], marginVertical: space[0.5] },
    bulletMark: { ...type.body, color: colors.primary },
    bulletText: { flex: 1 },
    bold: fonts.bold,
    // Inline code (an issue reference): a monospace span on a tint, without the backticks.
    code: {
      fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
      backgroundColor: colors['surface-alt'],
    },
    typing: { flexDirection: 'row', gap: space[1], paddingVertical: space[3] },
    dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors['ink-subtle'] },
    // A horizontal ScrollView otherwise grows to fill the column on web, stretching the chips.
    suggestionRow: { flexGrow: 0 },
    suggestions: { paddingHorizontal: space[4], paddingBottom: space[2], gap: space[2], alignItems: 'center' },
    chip: {
      minHeight: 40,
      justifyContent: 'center',
      paddingHorizontal: space[3],
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipText: { ...type.label, color: colors.primary },
    composer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: space[2],
      paddingHorizontal: space[4],
      paddingVertical: space[2],
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
    inputWrap: { flex: 1 },
    input: {
      ...type.body,
      minHeight: 48,
      maxHeight: 140,
      paddingHorizontal: space[4],
      paddingVertical: space[3],
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      color: colors.ink,
      backgroundColor: colors['surface-alt'],
    },
    count: { ...type.caption, color: colors['ink-subtle'], alignSelf: 'flex-end', marginTop: space[1] },
    send: {
      width: 48,
      height: 48,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    sendDisabled: { opacity: 0.4 },
  });
}
