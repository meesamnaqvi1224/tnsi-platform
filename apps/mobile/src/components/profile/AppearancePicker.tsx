import { Pressable, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/ThemedText';
import { home } from '@/components/home/homeTheme';
import {
  createStyles,
  palettes,
  setSnowEnabled,
  setThemeId,
  spacing,
  useSnowEnabled,
  useThemeId,
  type ThemeId,
} from '@/theme';

const OPTIONS: { id: ThemeId; name: string; description: string }[] = [
  { id: 'evergreen', name: 'Evergreen', description: 'Light, with evergreen and berry accents' },
  { id: 'midnight', name: 'Midnight', description: 'Dark, with winter night and gold accents' },
];

/**
 * Profile → Appearance: the member picks one of the two seasonal themes and whether snow falls on
 * the Home photo. Both are saved on this device.
 */
export function AppearancePicker() {
  const current = useThemeId();
  const snow = useSnowEnabled();

  return (
    <View style={styles.wrap}>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
        {OPTIONS.map((option) => {
          const selected = option.id === current;
          const p = palettes[option.id];
          return (
            <Pressable
              key={option.id}
              onPress={() => setThemeId(option.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${option.name} theme`}
              accessibilityHint={option.description}
              style={[styles.option, selected && styles.optionSelected]}
            >
              {/* A small picture of the theme: its page, a card and the accent line. */}
              <View style={[styles.preview, { backgroundColor: p.cream, borderColor: p.border }]}>
                <View style={[styles.previewBar, { backgroundColor: p.bronze }]} />
                <View
                  style={[styles.previewCard, { backgroundColor: p.white, borderColor: p.border }]}
                >
                  <View style={[styles.previewLine, { backgroundColor: p.navy }]} />
                  <View style={[styles.previewLineShort, { backgroundColor: p.charcoal }]} />
                </View>
                <View style={[styles.previewBerry, { backgroundColor: p.seasonal }]} />
              </View>
              <View style={styles.label}>
                <Ionicons
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={selected ? home.bronze : home.ink}
                />
                <ThemedText variant="label" color={home.navy}>
                  {option.name}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.snowRow}>
        <View style={styles.snowText}>
          <ThemedText variant="label" color={home.navy}>
            Falling snow
          </ThemedText>
          <ThemedText variant="caption" color={home.ink}>
            Gentle snow on the Home photo. Off when your phone's Reduce Motion is on.
          </ThemedText>
        </View>
        <Switch
          value={snow}
          onValueChange={setSnowEnabled}
          accessibilityLabel="Falling snow"
          trackColor={{ false: home.border, true: home.bronze }}
          thumbColor="#FFFFFF"
        />
      </View>
    </View>
  );
}

const styles = createStyles(() => ({
  wrap: { gap: spacing.lg },
  snowRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  snowText: { flex: 1, gap: 2 },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  option: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: home.border,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  optionSelected: {
    borderColor: home.bronze,
  },
  preview: {
    height: 84,
    borderRadius: 8,
    borderWidth: 1,
    padding: 8,
    gap: 6,
    overflow: 'hidden',
  },
  previewBar: { width: 22, height: 3, borderRadius: 2 },
  previewCard: { flex: 1, borderRadius: 6, borderWidth: 1, padding: 6, gap: 5 },
  previewLine: { height: 5, width: '70%', borderRadius: 3 },
  previewLineShort: { height: 4, width: '45%', borderRadius: 2, opacity: 0.7 },
  previewBerry: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4 },
  label: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
}));
