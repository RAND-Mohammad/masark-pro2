import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { MasarakIcon, type IconName } from './masarak-icon';
import { CoverageRing } from './coverage-ring';

// Building blocks for the home screen states. Each state shows one main action.

export function HeroCard({ english, eyebrow, title, body, meta, progress, primaryLabel, onPrimary, secondaryLabel, onSecondary, center = false, children }: {
  english: boolean; eyebrow: string; title: string; body?: string; meta?: string; progress?: number;
  primaryLabel?: string; onPrimary?: () => void; secondaryLabel?: string; onSecondary?: () => void; center?: boolean; children?: ReactNode;
}) {
  const align = center ? styles.center : english ? styles.ltr : null;
  return <View style={[styles.hero, center && styles.heroCenter]}>
    <Text style={[styles.heroEyebrow, align]}>{eyebrow}</Text>
    <Text style={[styles.heroTitle, align]}>{title}</Text>
    {body ? <Text style={[styles.heroBody, align]}>{body}</Text> : null}
    {meta ? <Text style={[styles.heroBody, align]}>{meta}</Text> : null}
    {progress !== undefined ? <View style={[styles.heroTrack, english && styles.trackLtr]}><View style={[styles.heroFill, { width: `${Math.max(0, Math.min(100, progress))}%` }]} /></View> : null}
    {children}
    {primaryLabel && onPrimary ? <Pressable accessibilityRole="button" onPress={onPrimary} style={({ pressed }) => [styles.heroButton, pressed && ui.pressed]}><Text style={styles.heroButtonText}>{primaryLabel}</Text></Pressable> : null}
    {secondaryLabel && onSecondary ? <Pressable accessibilityRole="button" onPress={onSecondary} style={({ pressed }) => [styles.heroSecondary, pressed && ui.pressed]}><Text style={styles.heroSecondaryText}>{secondaryLabel}</Text></Pressable> : null}
  </View>;
}

export function HeroOption({ english, title, meta, action, onPress }: { english: boolean; title: string; meta: string; action: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.heroOption, english && styles.rowLtr, pressed && ui.pressed]}>
    <View style={styles.flex}><Text style={[styles.heroOptionTitle, english && styles.ltr]}>{title}</Text><Text style={[styles.heroOptionMeta, english && styles.ltr]}>{meta}</Text></View>
    <Text style={styles.heroOptionAction}>{action}</Text>
  </Pressable>;
}

export function StatPair({ items }: { items: { value: string; label: string }[] }) {
  return <View style={styles.statRow}>{items.map(item => <View key={item.label} style={styles.stat}><Text style={styles.statValue}>{item.value}</Text><Text style={styles.statLabel}>{item.label}</Text></View>)}</View>;
}

export type WeekDayMark = 'done' | 'today' | 'todayDone' | 'todayRest' | 'next' | 'study' | 'off';
export function WeekStrip({ english, days, summary, note }: { english: boolean; days: { key: string; label: string; mark: WeekDayMark }[]; summary: string; note?: string }) {
  return <View style={styles.card}>
    <View style={[styles.rowBetween, english && styles.rowLtr]}>
      <Text style={[styles.cardTitle, english && styles.ltr]}>{english ? 'Your week' : 'أسبوعك'}</Text>
      <Text style={[styles.muted, english && styles.ltr]}>{summary}</Text>
    </View>
    <View style={[styles.weekRow, english && styles.rowLtr]}>
      {days.map(day => {
        const isToday = day.mark === 'today' || day.mark === 'todayDone' || day.mark === 'todayRest';
        return <View key={day.key} style={styles.weekDay} accessibilityLabel={`${day.label}: ${markLabel(day.mark, english)}`}>
          <Text style={[styles.weekLabel, isToday && styles.weekLabelToday]}>{isToday ? english ? 'Today' : 'اليوم' : day.label}</Text>
          <View style={[styles.dot, (day.mark === 'done' || day.mark === 'todayDone') && styles.dotDone, day.mark === 'today' && styles.dotToday, day.mark === 'next' && styles.dotNext, day.mark === 'study' && styles.dotStudy, day.mark === 'todayRest' && styles.dotRest]}>
            {day.mark === 'done' || day.mark === 'todayDone' ? <MasarakIcon name="check" size={14} color={colors.onPrimary} /> : null}
            {day.mark === 'todayRest' ? <Text style={styles.restText}>{english ? 'Rest' : 'راحة'}</Text> : null}
          </View>
        </View>;
      })}
    </View>
    {note ? <Text style={[styles.muted, english && styles.ltr]}>{note}</Text> : null}
  </View>;
}
function markLabel(mark: WeekDayMark, english: boolean) {
  const labels: Record<WeekDayMark, [string, string]> = {
    done: ['تمت جلسة', 'session done'], today: ['اليوم', 'today'], todayDone: ['تمت جلسة اليوم', 'done today'], todayRest: ['يوم راحة', 'rest day'],
    next: ['الجلسة الجاية', 'next session'], study: ['يوم تعلّم', 'study day'], off: ['بدون جلسة', 'no session'],
  };
  return labels[mark][english ? 1 : 0];
}

export function ReadinessPanel({ english, score, title, subtitle, parts, nextStep, onPress }: {
  english: boolean; score: number | null; title: string; subtitle?: string;
  parts?: { label: string; value: string }[]; nextStep?: { text: string; points: number } | null; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, pressed && ui.pressed]}>
    <View style={[styles.readinessTop, english && styles.rowLtr]}>
      <CoverageRing score={score} size={70} label={english ? 'READINESS' : 'الجاهزية'} />
      <View style={styles.flex}>
        <Text style={[styles.cardTitle, english && styles.ltr]}>{title}</Text>
        {subtitle ? <Text style={[styles.muted, english && styles.ltr]}>{subtitle}</Text> : null}
      </View>
    </View>
    {parts?.length ? <View style={[styles.partsGrid, english && styles.rowLtr]}>{parts.map(part => <View key={part.label} style={styles.part}>
      <Text style={[styles.partLabel, english && styles.ltr]}>{part.label}</Text>
      <Text style={[styles.partValue, english && styles.ltr]}>{part.value}</Text>
    </View>)}</View> : null}
    {nextStep ? <View style={[styles.nextStep, english && styles.rowLtr]}>
      <Text style={[styles.nextStepText, english && styles.ltr]}>{english ? `Biggest boost: ${nextStep.text}` : `أكثر خطوة ترفعها: ${nextStep.text}`}</Text>
      <Text style={styles.nextStepPoints}>+{Math.round(nextStep.points)}</Text>
    </View> : null}
  </Pressable>;
}

export function ListRow({ english, label, action, onPress, icon, tone = 'plain' }: { english: boolean; label: string; action: string; onPress: () => void; icon?: IconName; tone?: 'plain' | 'mint' | 'warning' }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.listRow, tone === 'mint' && styles.listRowMint, tone === 'warning' && styles.listRowWarning, english && styles.rowLtr, pressed && ui.pressed]}>
    <View style={[styles.listLabelRow, english && styles.rowLtr]}>
      {icon ? <MasarakIcon name={icon} size={18} color={colors.primary} /> : null}
      <Text style={[styles.listLabel, english && styles.ltr]}>{label}</Text>
    </View>
    <Text style={styles.listAction}>{action}</Text>
  </Pressable>;
}

export type Tool = { icon: IconName; title: string; detail: string; onPress: () => void };
// Tools that have no tab in the bottom bar.
export function ToolsRow({ english, tools }: { english: boolean; tools: Tool[] }) {
  return <View style={styles.toolsBlock}>
    <Text style={[styles.toolsHeading, english && styles.ltr]}>{english ? 'Masarak tools' : 'أدوات مسارك'}</Text>
    <View style={[styles.toolsRow, english && styles.rowLtr]}>{tools.map(tool => <Pressable key={tool.title} accessibilityRole="button" accessibilityLabel={`${tool.title}، ${tool.detail}`} onPress={tool.onPress} style={({ pressed }) => [styles.tool, pressed && ui.pressed]}>
      <View style={styles.toolIcon}><MasarakIcon name={tool.icon} size={21} color={colors.primary} /></View>
      <Text style={styles.toolTitle} numberOfLines={2}>{tool.title}</Text>
      <Text style={styles.toolDetail} numberOfLines={1}>{tool.detail}</Text>
    </Pressable>)}</View>
  </View>;
}
export function ToolsGrid({ english, title, tools }: { english: boolean; title: string; tools: Tool[] }) {
  return <View style={styles.toolsBlock}>
    <Text style={[styles.cardTitle, english && styles.ltr]}>{title}</Text>
    <View style={[styles.toolsGrid, english && styles.rowLtr]}>{tools.map(tool => <Pressable key={tool.title} accessibilityRole="button" onPress={tool.onPress} style={({ pressed }) => [styles.toolCard, pressed && ui.pressed]}>
      <View style={styles.toolIcon}><MasarakIcon name={tool.icon} size={21} color={colors.primary} /></View>
      <Text style={[styles.toolCardTitle, english && styles.ltr]}>{tool.title}</Text>
      <Text style={[styles.toolCardDetail, english && styles.ltr]}>{tool.detail}</Text>
    </Pressable>)}</View>
  </View>;
}

export function JourneySteps({ english, steps, active }: { english: boolean; steps: { title: string; detail: string }[]; active: number }) {
  return <View style={styles.card}>
    <Text style={[styles.cardTitle, english && styles.ltr]}>{english ? 'Your journey in Masarak' : 'رحلتك في مسارك'}</Text>
    {steps.map((step, index) => <View key={step.title} style={[styles.stepRow, english && styles.rowLtr]}>
      <View style={[styles.stepCircle, index < active && styles.stepDone, index === active && styles.stepActive]}>
        {index < active ? <MasarakIcon name="check" size={14} color={colors.onPrimary} /> : <Text style={[styles.stepNumber, index === active && styles.stepNumberActive]}>{index + 1}</Text>}
      </View>
      <View style={styles.flex}><Text style={[styles.stepTitle, english && styles.ltr]}>{step.title}</Text><Text style={[styles.muted, english && styles.ltr]}>{step.detail}</Text></View>
    </View>)}
  </View>;
}

export function Checklist({ english, title, items, percent }: { english: boolean; title: string; percent: number; items: { label: string; done: boolean; action?: string; onPress?: () => void }[] }) {
  return <View style={styles.card}>
    <View style={[styles.rowBetween, english && styles.rowLtr]}>
      <Text style={[styles.cardTitle, english && styles.ltr]}>{title}</Text>
      <Text style={styles.muted}>{items.filter(item => item.done).length} / {items.length}</Text>
    </View>
    <View style={[styles.track, english && styles.trackLtr]}><View style={[styles.fill, { width: `${percent}%` }]} /></View>
    {items.map(item => item.done
      ? <View key={item.label} style={[styles.checkRow, english && styles.rowLtr]}><MasarakIcon name="check" size={16} color={colors.primary} /><Text style={[styles.listLabel, english && styles.ltr]}>{item.label}</Text></View>
      : <ListRow key={item.label} english={english} tone="warning" label={item.label} action={item.action ?? (english ? 'Add' : 'إضافة')} onPress={item.onPress ?? (() => undefined)} />)}
  </View>;
}

export function ChoiceChips({ english, options }: { english: boolean; options: { key: string; label: string; selected: boolean; onPress: () => void }[] }) {
  return <View style={[styles.chips, english && styles.rowLtr]}>{options.map(option => <Pressable key={option.key} accessibilityRole="checkbox" accessibilityState={{ checked: option.selected }} onPress={option.onPress} style={({ pressed }) => [styles.chip, option.selected && styles.chipOn, pressed && ui.pressed]}>
    <Text style={[styles.chipText, option.selected && styles.chipTextOn]}>{option.selected ? '✓ ' : ''}{option.label}</Text>
  </Pressable>)}</View>;
}

export function InfoBox({ english, text, tone = 'mint' }: { english: boolean; text: string; tone?: 'mint' | 'soft' }) {
  return <View style={[styles.info, tone === 'soft' && styles.infoSoft]}><Text style={[styles.infoText, english && styles.ltr]}>{text}</Text></View>;
}

export function PlainCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

const styles = createAdaptiveStyles(() => ({
  flex: { flex: 1 },
  hero: { backgroundColor: colors.contrastPanel, borderRadius: 22, padding: 18, gap: 11 },
  heroCenter: { alignItems: 'center' as const },
  heroEyebrow: { color: colors.contrastAccent, fontSize: 12, fontWeight: '600', textAlign: 'right' as const },
  heroTitle: { color: colors.contrastOnPanel, fontSize: 19, lineHeight: 28, fontWeight: '700', textAlign: 'right' as const },
  heroBody: { color: '#B9C6D8', fontSize: 13, lineHeight: 21, textAlign: 'right' as const },
  heroTrack: { height: 6, borderRadius: 3, backgroundColor: '#24406A', overflow: 'hidden' as const, flexDirection: 'row-reverse' as const },
  heroFill: { height: '100%', borderRadius: 3, backgroundColor: colors.contrastAccent },
  heroButton: { alignSelf: 'stretch' as const, minHeight: 48, borderRadius: 14, backgroundColor: colors.contrastAccent, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 14 },
  heroButtonText: { color: colors.contrastPanel, fontSize: 15, fontWeight: '700', textAlign: 'center' as const },
  heroSecondary: { alignSelf: 'stretch' as const, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: '#3B5683', alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 14 },
  heroSecondaryText: { color: '#E4EAF3', fontSize: 14, textAlign: 'center' as const },
  heroOption: { minHeight: 56, borderRadius: 14, backgroundColor: '#24406A', paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 10 },
  heroOptionTitle: { color: colors.contrastOnPanel, fontSize: 14, fontWeight: '600', textAlign: 'right' as const },
  heroOptionMeta: { color: '#B9C6D8', fontSize: 11, textAlign: 'right' as const },
  heroOptionAction: { color: colors.contrastAccent, fontSize: 13, fontWeight: '700' },
  statRow: { flexDirection: 'row' as const, gap: 8, alignSelf: 'stretch' as const },
  stat: { flex: 1, backgroundColor: '#24406A', borderRadius: 12, padding: 10, alignItems: 'center' as const },
  statValue: { color: colors.contrastAccent, fontSize: 18, fontWeight: '700' },
  statLabel: { color: '#B9C6D8', fontSize: 11 },
  card: { backgroundColor: colors.surface, borderRadius: 19, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 12 },
  cardTitle: { color: colors.ink, fontSize: 16, lineHeight: 24, fontWeight: '700', textAlign: 'right' as const },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: 'right' as const },
  rowBetween: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 10 },
  weekRow: { flexDirection: 'row-reverse' as const, justifyContent: 'space-between' as const },
  weekDay: { alignItems: 'center' as const, gap: 6, flex: 1 },
  weekLabel: { color: colors.muted, fontSize: 11 },
  weekLabelToday: { color: colors.primary, fontWeight: '700' },
  dot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, alignItems: 'center' as const, justifyContent: 'center' as const },
  dotDone: { backgroundColor: colors.primary },
  dotToday: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.mint },
  dotNext: { borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed' as const, backgroundColor: colors.surface },
  dotStudy: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dotRest: { borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  restText: { color: colors.muted, fontSize: 10 },
  readinessTop: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 14 },
  partsGrid: { flexDirection: 'row-reverse' as const, flexWrap: 'wrap' as const, gap: 8 },
  part: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.soft, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10 },
  partLabel: { color: colors.muted, fontSize: 11, textAlign: 'right' as const },
  partValue: { color: colors.ink, fontSize: 14, fontWeight: '700', textAlign: 'right' as const },
  nextStep: { minHeight: 44, borderRadius: 12, backgroundColor: colors.successSurface, paddingHorizontal: 12, flexDirection: 'row-reverse' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 8 },
  nextStepText: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '600', textAlign: 'right' as const },
  nextStepPoints: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  listRow: { minHeight: 48, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row-reverse' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 10 },
  listRowMint: { backgroundColor: colors.mint, borderColor: colors.mint },
  listRowWarning: { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder },
  listLabelRow: { flex: 1, flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 8 },
  listLabel: { flexShrink: 1, color: colors.ink, fontSize: 13, lineHeight: 20, textAlign: 'right' as const },
  listAction: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  toolsBlock: { gap: 10 },
  toolsHeading: { color: colors.ink, fontSize: 14, fontWeight: '700', textAlign: 'right' as const },
  toolsRow: { flexDirection: 'row-reverse' as const, gap: 6 },
  tool: { flex: 1, alignItems: 'center' as const, gap: 5, minHeight: 44 },
  toolIcon: { width: 50, height: 50, borderRadius: 16, backgroundColor: colors.mint, alignItems: 'center' as const, justifyContent: 'center' as const },
  toolTitle: { color: colors.ink, fontSize: 12, lineHeight: 16, fontWeight: '600', textAlign: 'center' as const },
  toolDetail: { color: colors.primary, fontSize: 11, lineHeight: 14, textAlign: 'center' as const },
  toolsGrid: { flexDirection: 'row-reverse' as const, flexWrap: 'wrap' as const, gap: 10 },
  toolCard: { flexBasis: '47%', flexGrow: 1, minHeight: 120, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 14, gap: 7 },
  toolCardTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', textAlign: 'right' as const },
  toolCardDetail: { color: colors.primary, fontSize: 12, lineHeight: 17, textAlign: 'right' as const },
  stepRow: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 10 },
  stepCircle: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.soft, alignItems: 'center' as const, justifyContent: 'center' as const },
  stepDone: { backgroundColor: colors.primary },
  stepActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.mint },
  stepNumber: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  stepNumberActive: { color: colors.primary },
  stepTitle: { color: colors.ink, fontSize: 14, fontWeight: '600', textAlign: 'right' as const },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden' as const, flexDirection: 'row-reverse' as const },
  trackLtr: { flexDirection: 'row' as const },
  fill: { height: '100%', borderRadius: 3, backgroundColor: colors.primary },
  checkRow: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 8 },
  chips: { flexDirection: 'row-reverse' as const, flexWrap: 'wrap' as const, gap: 8 },
  chip: { minHeight: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, justifyContent: 'center' as const },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.ink, fontSize: 13 },
  chipTextOn: { color: colors.onPrimary, fontWeight: '600' },
  info: { backgroundColor: colors.successSurface, borderRadius: 12, padding: 11 },
  infoSoft: { backgroundColor: colors.soft },
  infoText: { color: colors.ink, fontSize: 13, lineHeight: 20, textAlign: 'right' as const },
  center: { textAlign: 'center' as const },
  rowLtr: { flexDirection: 'row' as const },
  ltr: { textAlign: 'left' as const, writingDirection: 'ltr' as const },
}));
