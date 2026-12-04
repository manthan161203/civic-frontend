import { StyleSheet } from 'react-native';

/** The white card each part of the issue screen sits in, and its heading. */
export const detailStyles = StyleSheet.create({
  section: { backgroundColor: '#fff', marginTop: 12, padding: 16 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
});
