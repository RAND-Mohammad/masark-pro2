import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, createAdaptiveStyles } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';

type Step = 1 | 2 | 3;

export function CareerPathSteps({ active, careerId }: { active: Step; careerId?: string }) {
  const router = useRouter();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const labels = ['اختاري المسار', 'تعرّفي عليه', 'ابدئي خطتك'];
  const englishLabels = ['Choose a path', 'Explore the path', 'Start your plan'];
  const paths = ['/careers', careerId ? `/career?id=${encodeURIComponent(careerId)}` : '/careers', careerId ? `/readiness?id=${encodeURIComponent(careerId)}` : '/careers'];
  const visualStages = en ? [0, 1, 2] : [2, 1, 0];

  return <View accessibilityLabel={en ? `Step ${active} of 3` : `الخطوة ${active} من 3`} style={styles.container}>
    <View style={[styles.tracks, en && styles.stepsLtr]}>
      {visualStages.map(index => <View key={`track-${labels[index]}`} style={styles.track}><View style={[styles.trackFill, index + 1 <= active && styles.trackFillActive]} /></View>)}
    </View>
    <View style={[styles.steps, en && styles.stepsLtr]}>
      {visualStages.map(index => {
        const label = labels[index];
        const number = (index + 1) as Step;
        const selected = number === active;
        return <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${number}. ${en ? englishLabels[index] : label}`} accessibilityState={{ selected }} disabled={!careerId && number > 1} onPress={() => router.push(paths[index] as never)} style={[styles.step, en && styles.stepLtr]}>
          <Text style={[styles.label, selected && styles.labelActive, en && styles.labelLtr]}>{number} {en ? englishLabels[index] : label}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  container: { gap: 7, paddingVertical: 4 },
  tracks: { flexDirection: 'row-reverse', gap: 5 },
  track: { flex: 1, height: 4, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' },
  trackFill: { width: 0, height: '100%', backgroundColor: colors.track, borderRadius: 4 },
  trackFillActive: { width: '100%', backgroundColor: colors.primary },
  steps: { flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 7 },
  stepsLtr: { flexDirection: 'row' },
  step: { flex: 1, minHeight: 26, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 1 },
  stepLtr: { alignItems: 'flex-start' },
  label: { flexShrink: 1, color: colors.muted, fontSize: 10, lineHeight: 14, textAlign: 'right', fontWeight: '500' },
  labelLtr: { textAlign: 'left', writingDirection: 'ltr' },
  labelActive: { color: colors.primary, fontWeight: '700' },
}));
