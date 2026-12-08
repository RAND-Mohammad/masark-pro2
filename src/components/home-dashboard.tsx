import { Pressable, Text, View } from 'react-native';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { CoverageRing } from './coverage-ring';
import { MasarakIcon, type IconName } from './masarak-icon';

// The parts under the green card on the home screen: readiness, this week, tools and a market tip.

export type PathStep = { key: string; label: string; state: 'done' | 'current' | 'next' };

export function ReadinessCard({ english, title, caption, score, unknown = false, note, chip, skills, skillsTitle, steps, stepsTitle, planLabel, legend, onPlan, onPress }: {
  english: boolean; title: string; caption: string; score: number | null; unknown?: boolean; note?: string; chip?: string;
  skills?: string[]; skillsTitle?: string; steps?: PathStep[]; stepsTitle?: string; planLabel?: string; legend?: [string, string, string];
  onPlan?: () => void; onPress: () => void;
}) {
  return <View style={styles.card}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}، ${score === null ? '—' : `${score}%`}`} onPress={onPress} style={({ pressed }) => [styles.cardTop, pressed && ui.pressed]}>
      <View style={[styles.head, english && styles.rowLtr]}>
        <Text style={[styles.cardTitle, english && styles.ltr]}>{title}</Text>
        <Text style={[styles.caption, english && styles.ltr]}>{caption}</Text>
      </View>
      <View style={[styles.scoreRow, english && styles.rowLtr]}>
        {unknown ? <View style={styles.unknownRing}><Text style={styles.unknownMark}>؟</Text><Text style={styles.ringLabel}>{english ? 'READINESS' : 'الجاهزية'}</Text></View>
          : <CoverageRing score={score} size={92} contrast label={english ? 'READINESS' : 'الجاهزية'} />}
        <View style={styles.scoreCopy}>
          {chip ? <Text style={[styles.chip, english ? styles.selfStart : styles.selfEnd]}>{chip}</Text> : null}
          {note ? <Text style={[styles.note, english && styles.ltr]}>{note}</Text> : null}
        </View>
      </View>
    </Pressable>
    {skills?.length ? <View style={styles.section}>
      {skillsTitle ? <Text style={[styles.caption, english && styles.ltr]}>{skillsTitle}</Text> : null}
      <View style={[styles.chips, english && styles.rowLtr]}>{skills.map(skill => <Text key={skill} style={styles.skillChip}>{skill}</Text>)}</View>
    </View> : null}
    {steps?.length ? <View style={[styles.section, styles.divider]}>
      <View style={[styles.head, english && styles.rowLtr]}>
        <Text style={[styles.stepsTitle, english && styles.ltr]}>{stepsTitle}</Text>
        {onPlan && planLabel ? <Pressable accessibilityRole="link" onPress={onPlan}><Text style={styles.planLink}>{planLabel}</Text></Pressable> : null}
      </View>
      <View style={[styles.steps, english && styles.rowLtr]}>
        <View style={styles.stepLine} />
        {steps.map(step => <View key={step.key} style={styles.step}>
          <View style={[styles.stepDot, step.state === 'done' ? styles.stepDone : step.state === 'current' ? styles.stepCurrent : styles.stepNext]}>
            {step.state === 'done' ? <MasarakIcon name="check" size={14} color={colors.contrastPanel} /> : step.state === 'current' ? <View style={styles.stepInner} /> : null}
          </View>
          <Text numberOfLines={2} style={[styles.stepLabel, step.state === 'current' && styles.stepLabelCurrent]}>{step.label}</Text>
        </View>)}
      </View>
      {legend ? <Text style={[styles.legend, english && styles.ltr]}>{`● ${legend[0]}   ◉ ${legend[1]}   ○ ${legend[2]}`}</Text> : null}
    </View> : null}
  </View>;
}

export type WeekMark = 'done' | 'today' | 'todayDone' | 'rest' | 'missed' | 'future';

export function WeekCard({ english, title, chip, chipTone = 'mint', days, legend }: {
  english: boolean; title: string; chip?: string; chipTone?: 'mint' | 'warm'; days: { key: string; label: string; mark: WeekMark }[]; legend: string;
}) {
  return <View style={styles.weekCard}>
    <View style={[styles.head, english && styles.rowLtr]}>
      <Text style={[styles.weekTitle, english && styles.ltr]}>{title}</Text>
      {chip ? <Text style={[styles.weekChip, chipTone === 'warm' && styles.weekChipWarm]}>{chip}</Text> : null}
    </View>
    <View style={[styles.days, english && styles.rowLtr]}>
      {days.map(day => <View key={day.key} accessibilityLabel={day.label} style={[styles.day,
        day.mark === 'done' || day.mark === 'todayDone' ? styles.dayDone : day.mark === 'missed' ? styles.dayMissed : day.mark === 'rest' ? styles.dayRest : styles.dayFuture,
        (day.mark === 'today' || day.mark === 'todayDone') && styles.dayToday]}>
        {day.mark === 'done' || day.mark === 'todayDone' ? <MasarakIcon name="check" size={16} color={colors.onPrimary} />
          : <Text style={[styles.dayText, day.mark === 'missed' && styles.dayMissedText, day.mark === 'today' && styles.dayTodayText]}>{day.mark === 'missed' ? '–' : day.label}</Text>}
      </View>)}
    </View>
    <Text style={[styles.legendDark, english && styles.ltr]}>{legend}</Text>
  </View>;
}

export type HomeTool = { key: string; icon: IconName; title: string; detail: string; onPress: () => void };

export function ToolTiles({ english, title, tools }: { english: boolean; title: string; tools: HomeTool[] }) {
  return <View style={styles.toolsBlock}>
    <Text style={[styles.toolsTitle, english && styles.ltr]}>{title}</Text>
    <View style={[styles.tools, english && styles.rowLtr]}>
      {tools.map(tool => <Pressable key={tool.key} accessibilityRole="button" accessibilityLabel={`${tool.title}، ${tool.detail}`} onPress={tool.onPress} style={({ pressed }) => [styles.tool, pressed && ui.pressed]}>
        <View style={styles.toolIcon}><MasarakIcon name={tool.icon} size={19} /></View>
        <Text style={styles.toolTitle}>{tool.title}</Text>
        <Text style={styles.toolDetail}>{tool.detail}</Text>
      </Pressable>)}
    </View>
  </View>;
}

export function MarketTip({ english, label, text, onPress }: { english: boolean; label: string; text: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${text}`} onPress={onPress} style={({ pressed }) => [styles.tip, english && styles.rowLtr, pressed && ui.pressed]}>
    <View style={styles.tipIcon}><MasarakIcon name="activity" size={19} /></View>
    <View style={styles.flex}>
      <Text style={[styles.tipLabel, english && styles.ltr]}>{label}</Text>
      <Text style={[styles.tipText, english && styles.ltr]}>{text}</Text>
    </View>
  </Pressable>;
}

const styles = createAdaptiveStyles(() => ({
  flex: { flex: 1 },
  rowLtr: { flexDirection: 'row' as const },
  ltr: { textAlign: 'left' as const, writingDirection: 'ltr' as const },
  selfEnd: { alignSelf: 'flex-end' as const },
  selfStart: { alignSelf: 'flex-start' as const },
  card: { backgroundColor: colors.contrastPanel, borderRadius: 22, padding: 18, gap: 14 },
  cardTop: { gap: 12 },
  head: { flexDirection: 'row-reverse' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 10 },
  cardTitle: { flexShrink: 1, color: colors.contrastOnPanel, fontSize: 16, fontWeight: '700' as const, textAlign: 'right' as const },
  caption: { color: colors.contrastOnPanel, opacity: 0.7, fontSize: 11, textAlign: 'right' as const },
  scoreRow: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 14 },
  scoreCopy: { flex: 1, gap: 8 },
  chip: { color: colors.contrastPanel, backgroundColor: colors.contrastAccent, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, fontSize: 11, fontWeight: '700' as const, overflow: 'hidden' as const },
  note: { color: colors.contrastOnPanel, fontSize: 13, lineHeight: 21, textAlign: 'right' as const },
  unknownRing: { width: 92, height: 92, borderRadius: 46, borderWidth: 6, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center' as const, justifyContent: 'center' as const },
  unknownMark: { color: colors.contrastOnPanel, fontSize: 26, fontWeight: '700' as const },
  ringLabel: { color: colors.contrastOnPanel, opacity: 0.7, fontSize: 10 },
  section: { gap: 10 },
  divider: { borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.12)', paddingTop: 14 },
  chips: { flexDirection: 'row-reverse' as const, flexWrap: 'wrap' as const, gap: 6 },
  skillChip: { color: colors.contrastOnPanel, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, fontSize: 12 },
  stepsTitle: { color: colors.contrastOnPanel, fontSize: 14, fontWeight: '700' as const, textAlign: 'right' as const },
  planLink: { color: colors.contrastAccent, fontSize: 13, textDecorationLine: 'underline' as const },
  steps: { flexDirection: 'row-reverse' as const, justifyContent: 'space-between' as const, alignItems: 'flex-start' as const },
  stepLine: { position: 'absolute' as const, top: 13, left: 24, right: 24, height: 2, backgroundColor: 'rgba(255,255,255,0.2)' },
  step: { flex: 1, alignItems: 'center' as const, gap: 6 },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: colors.contrastPanel },
  stepDone: { backgroundColor: colors.contrastAccent },
  stepCurrent: { borderWidth: 2, borderColor: colors.contrastOnPanel },
  stepNext: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  stepInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.contrastOnPanel },
  stepLabel: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 11, textAlign: 'center' as const },
  stepLabelCurrent: { opacity: 1, fontWeight: '700' as const },
  legend: { color: colors.contrastOnPanel, opacity: 0.7, fontSize: 11, textAlign: 'right' as const },
  weekCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 16, gap: 12 },
  weekTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' as const, textAlign: 'right' as const },
  weekChip: { color: colors.primary, backgroundColor: colors.mint, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, fontSize: 12, fontWeight: '700' as const, overflow: 'hidden' as const },
  weekChipWarm: { color: colors.gold, backgroundColor: colors.warningSurface },
  days: { flexDirection: 'row-reverse' as const, justifyContent: 'space-between' as const },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center' as const, justifyContent: 'center' as const },
  dayDone: { backgroundColor: colors.primary },
  dayToday: { borderWidth: 2.5, borderColor: colors.primary },
  dayFuture: { backgroundColor: colors.soft },
  dayRest: { borderWidth: 1.5, borderStyle: 'dashed' as const, borderColor: colors.muted },
  dayMissed: { backgroundColor: colors.warningSurface },
  dayText: { color: colors.muted, fontSize: 13, fontWeight: '600' as const },
  dayTodayText: { color: colors.primary, fontWeight: '700' as const },
  dayMissedText: { color: colors.gold, fontWeight: '700' as const },
  legendDark: { color: colors.muted, fontSize: 11, textAlign: 'right' as const },
  toolsBlock: { gap: 10 },
  toolsTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' as const, textAlign: 'right' as const },
  tools: { flexDirection: 'row-reverse' as const, gap: 8 },
  tool: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center' as const, gap: 6 },
  toolIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center' as const, justifyContent: 'center' as const },
  toolTitle: { color: colors.ink, fontSize: 13, fontWeight: '600' as const, textAlign: 'center' as const },
  toolDetail: { color: colors.muted, fontSize: 11, textAlign: 'center' as const },
  tip: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 12, backgroundColor: colors.mint, borderRadius: 18, padding: 14 },
  tipIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center' as const, justifyContent: 'center' as const },
  tipLabel: { color: colors.muted, fontSize: 12, textAlign: 'right' as const },
  tipText: { color: colors.ink, fontSize: 14, lineHeight: 21, fontWeight: '700' as const, textAlign: 'right' as const },
}));
