import { View } from 'react-native';
import { ThemedText } from './ThemedText';
import { home } from './home/homeTheme';
import { createStyles } from '@/theme';

/** The words of an inline link: deep bronze over a fine rule. The Pressable around it carries the role and touch area. */
export function LinkText({ children, alignEnd }: { children: string; alignEnd?: boolean }) {
  return (
    <View style={[styles.rule, alignEnd && styles.end]}>
      <ThemedText variant="label" color={home.bronzeText} style={styles.text}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = createStyles(() => ({
  rule: {
    alignSelf: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: home.border,
    paddingBottom: 2,
  },
  end: { alignSelf: 'flex-end' },
  text: { fontSize: 14, lineHeight: 20 },
}));
