import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, createAdaptiveStyles } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';

type Step = 1 | 2 | 3;

export function CareerPathSteps({ active, careerId }: { active: Step; careerId?: string }) {
  const router = useRouter();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const labels = ['المسارات', 'تفاصيل المسار', 'فجوة المهارات'];
  const englishLabels = ['Career paths', 'Path details', 'Skill gap'];
  const paths = ['/careers', careerId ? `/career?id=${encodeURIComponent(careerId)}` : '/careers', careerId ? `/readiness?id=${encodeURIComponent(careerId)}` : '/careers'];

  return <View accessibilityLabel={en ? `Step ${active} of 3` : `خطوة ${active} من 3`} style={styles.container}>
    <View style={styles.track}>
      <View style={[styles.trackFill, { width: `${((active - 1) / 2) * 100}%`, alignSelf: en ? 'flex-start' : 'flex-end' }]} />
    </View>
    <View style={[styles.steps, en && styles.stepsLtr]}>
      {labels.map((label, index) => {
        const number = (index + 1) as Step;
        const selected = number === active;
        const done = number < active;
        return <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }} disabled={!careerId && number > 1} onPress={() => router.push(paths[index] as never)} style={[styles.step, en && styles.stepLtr]}>
          <View style={[styles.number, (selected || done) && styles.numberActive, selected && styles.numberCurrent]}><Text style={[styles.numberText, (selected || done) && styles.numberTextActive, selected && styles.numberTextCurrent]}>{number}</Text></View>
          <Text style={[styles.label, selected && styles.labelActive, en && styles.labelLtr]}>{en ? englishLabels[index] : label}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  container: { gap: 9, paddingVertical: 6 },
  track: { height: 4, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  steps: { flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 7 },
  stepsLtr: { flexDirection: 'row' },
  step: { flex: 1, minHeight: 48, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 2 },
  stepLtr: { flexDirection: 'row' },
  number: { width: 30, height: 30, flexShrink: 0, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  numberActive: { borderColor: colors.primary, backgroundColor: colors.mint },
  numberText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  numberTextActive: { color: colors.primary },
  numberCurrent: { borderWidth: 2 },
  numberTextCurrent: { color: colors.navy, fontSize: 13, fontWeight: '900' },
  label: { flexShrink: 1, color: colors.muted, fontSize: 10, lineHeight: 14, textAlign: 'right' },
  labelLtr: { textAlign: 'left', writingDirection: 'ltr' },
  labelActive: { color: colors.primary, fontWeight: '700' },
}));
