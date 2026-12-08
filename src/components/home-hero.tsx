import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors, createAdaptiveStyles, getDesignScheme, ui } from '../constants/design';
import { MasarakIcon, type IconName } from './masarak-icon';

// The green card at the top of the home screen. Options sit side by side as outlined tiles,
// and the most important one is white. No numbered steps.

const palette = () => getDesignScheme?.() === 'dark'
  ? { card: '#1E4D43', text: '#F4FAF7', soft: 'rgba(244,250,247,0.8)', line: 'rgba(244,250,247,0.4)', fill: 'rgba(244,250,247,0.12)', solid: '#E5F0EB', solidText: '#173F36', accent: '#A8E6CB' }
  : { card: '#1D5A49', text: '#FFFFFF', soft: 'rgba(255,255,255,0.82)', line: 'rgba(255,255,255,0.4)', fill: 'rgba(255,255,255,0.1)', solid: '#FFFFFF', solidText: '#1D5A49', accent: '#A8E6CB' };

export function GreenHero({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'white' }) {
  return <View style={tone === 'white' ? styles.whiteCard : styles.card}>{children}</View>;
}

export function HeroHead({ english, label, chip, tone = 'green' }: { english: boolean; label: string; chip?: string; tone?: 'green' | 'white' }) {
  return <View style={[styles.head, english && styles.rowLtr]}>
    <Text style={[tone === 'white' ? styles.whiteSoft : styles.soft, styles.headLabel, english && styles.ltr]}>{label}</Text>
    {chip ? <Text style={[styles.chip, tone === 'white' && styles.whiteChip]}>{chip}</Text> : null}
  </View>;
}

export function HeroHeading({ english, title, body, tone = 'green' }: { english: boolean; title: string; body?: string; tone?: 'green' | 'white' }) {
  return <View style={styles.heading}>
    <Text style={[tone === 'white' ? styles.whiteTitle : styles.title, english && styles.ltr]}>{title}</Text>
    {body ? <Text style={[tone === 'white' ? styles.whiteSoft : styles.soft, styles.body, english && styles.ltr]}>{body}</Text> : null}
  </View>;
}

export function HeroTiles({ english, children }: { english: boolean; children: ReactNode }) {
  return <View style={[styles.tiles, english && styles.rowLtr]}>{children}</View>;
}

export function HeroTile({ english, icon, title, detail, onPress, primary = false, tone = 'green', disabled = false }: {
  english: boolean; icon: IconName; title: string; detail?: string; onPress: () => void; primary?: boolean; tone?: 'green' | 'white'; disabled?: boolean;
}) {
  const white = tone === 'white';
  return <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${title}، ${detail}` : title} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.tile, white ? styles.tileOnWhite : primary ? styles.tilePrimary : styles.tileOutline, disabled && styles.disabled, pressed && ui.pressed]}>
    <View style={[styles.tileIcon, white || primary ? styles.tileIconSolid : styles.tileIconOutline, english ? styles.selfStart : styles.selfEnd]}>
      <MasarakIcon name={icon} size={19} color={white || primary ? colors.primary : palette().text} />
    </View>
    <Text style={[styles.tileTitle, white ? styles.inkText : primary ? styles.primaryText : null, english && styles.ltr]}>{title}</Text>
    {detail ? <Text style={[styles.tileDetail, white || primary ? styles.mutedText : null, english && styles.ltr]}>{detail}</Text> : null}
  </Pressable>;
}

export function HeroRow({ english, icon, label, side, onPress, disabled = false }: { english: boolean; icon: IconName; label: string; side?: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={side ? `${label}، ${side}` : label} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.row, english && styles.rowLtr, disabled && styles.disabled, pressed && ui.pressed]}>
    <MasarakIcon name={icon} size={19} color={palette().text} />
    <Text style={[styles.rowLabel, english && styles.ltr]}>{label}</Text>
    {side ? <Text style={styles.rowSide}>{side}</Text> : null}
  </Pressable>;
}

export function HeroButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, disabled && styles.disabled, pressed && ui.pressed]}>
    <Text style={styles.buttonText}>{label}</Text>
  </Pressable>;
}

// Small numbers in a row (what was found in a CV).
export function HeroStats({ english, items }: { english: boolean; items: { value: string; label: string }[] }) {
  return <View style={[styles.tiles, english && styles.rowLtr]}>
    {items.map(item => <View key={item.label} style={styles.stat}><Text style={styles.statValue}>{item.value}</Text><Text style={styles.statLabel}>{item.label}</Text></View>)}
  </View>;
}

export function HeroNote({ text }: { text: string }) {
  return <Text style={styles.note}>{text}</Text>;
}

// One suggested path with its match, for the CV-without-path state.
export function HeroPathRow({ english, title, score, top, topLabel, onPress }: { english: boolean; title: string; score: number | null; top: boolean; topLabel: string; onPress: () => void }) {
  const value = score ?? 0;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}${score === null ? '' : `، ${english ? `${score}% match` : `تطابق ${score}٪`}`}`} onPress={onPress} style={({ pressed }) => [styles.pathRow, top && styles.pathTop, pressed && ui.pressed]}>
    <View style={[styles.head, english && styles.rowLtr]}>
      <View style={[styles.pathName, english && styles.rowLtr]}>
        <Text style={[styles.pathTitle, english && styles.ltr]}>{title}</Text>
        {top ? <Text style={styles.topBadge}>{topLabel}</Text> : null}
      </View>
      {score === null ? null : <Text style={[styles.soft, styles.pathScore]}>{english ? `${score}% match` : `تطابق ${score}٪`}</Text>}
    </View>
    <View style={[styles.track, english && styles.rowLtr]}><View style={[styles.trackFill, { width: `${Math.max(0, Math.min(100, value))}%` }]} /></View>
  </Pressable>;
}

// Choice cards in a row (hours per week). The chosen one is white.
export function HeroChoices({ english, options }: { english: boolean; options: { key: string; label: string; detail?: string; selected: boolean; onPress: () => void }[] }) {
  return <View accessibilityRole="radiogroup" style={[styles.tiles, english && styles.rowLtr]}>
    {options.map(option => <Pressable key={option.key} accessibilityRole="radio" accessibilityState={{ checked: option.selected }} accessibilityLabel={option.detail ? `${option.label}، ${option.detail}` : option.label} onPress={option.onPress}
      style={({ pressed }) => [styles.choice, option.selected ? styles.tilePrimary : styles.tileOutline, pressed && ui.pressed]}>
      <Text style={[styles.choiceLabel, option.selected && styles.primaryText]}>{option.label}</Text>
      {option.detail ? <Text style={[styles.choiceDetail, option.selected && styles.mutedText]}>{option.detail}</Text> : null}
    </Pressable>)}
  </View>;
}

const styles = createAdaptiveStyles(() => {
  const p = palette();
  return {
    card: { backgroundColor: p.card, borderRadius: 22, padding: 18, gap: 12 },
    whiteCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 22, padding: 18, gap: 12 },
    head: { flexDirection: 'row-reverse' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 10 },
    rowLtr: { flexDirection: 'row' as const },
    ltr: { textAlign: 'left' as const, writingDirection: 'ltr' as const },
    headLabel: { flexShrink: 1, fontSize: 13 },
    soft: { color: p.soft, textAlign: 'right' as const },
    whiteSoft: { color: colors.muted, textAlign: 'right' as const },
    chip: { color: p.text, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, fontSize: 12, overflow: 'hidden' as const },
    whiteChip: { color: colors.primary, backgroundColor: colors.mint },
    heading: { gap: 4 },
    title: { color: p.text, fontSize: 19, lineHeight: 28, fontWeight: '700' as const, textAlign: 'right' as const },
    whiteTitle: { color: colors.ink, fontSize: 18, lineHeight: 27, fontWeight: '700' as const, textAlign: 'right' as const },
    body: { fontSize: 13, lineHeight: 20 },
    tiles: { flexDirection: 'row-reverse' as const, gap: 10, alignItems: 'stretch' as const },
    tile: { flex: 1, minHeight: 118, borderRadius: 16, paddingVertical: 13, paddingHorizontal: 12, gap: 7 },
    tileOutline: { borderWidth: 1.5, borderColor: p.line },
    tilePrimary: { backgroundColor: p.solid, borderWidth: 1.5, borderColor: p.solid },
    tileOnWhite: { borderWidth: 1.5, borderColor: colors.border },
    tileIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center' as const, justifyContent: 'center' as const },
    tileIconOutline: { backgroundColor: 'rgba(255,255,255,0.16)' },
    tileIconSolid: { backgroundColor: colors.mint },
    selfEnd: { alignSelf: 'flex-end' as const },
    selfStart: { alignSelf: 'flex-start' as const },
    tileTitle: { color: p.text, fontSize: 15, lineHeight: 22, fontWeight: '700' as const, textAlign: 'right' as const },
    tileDetail: { color: p.soft, fontSize: 12, lineHeight: 18, textAlign: 'right' as const },
    primaryText: { color: p.solidText },
    inkText: { color: colors.ink },
    mutedText: { color: colors.muted },
    disabled: { opacity: 0.5 },
    row: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 10, minHeight: 48, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: p.fill, paddingHorizontal: 14, paddingVertical: 10 },
    rowLabel: { flex: 1, color: p.text, fontSize: 13, lineHeight: 20, textAlign: 'right' as const },
    rowSide: { color: p.soft, fontSize: 12 },
    button: { minHeight: 52, borderRadius: 16, backgroundColor: p.solid, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 14 },
    buttonText: { color: p.solidText, fontSize: 16, fontWeight: '700' as const, textAlign: 'center' as const },
    note: { color: p.soft, fontSize: 12, lineHeight: 18, textAlign: 'center' as const },
    pathRow: { borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 12, paddingVertical: 11, gap: 8 },
    pathTop: { borderWidth: 2, borderColor: p.text },
    pathName: { flexShrink: 1, flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 6 },
    pathTitle: { color: p.text, fontSize: 14, fontWeight: '700' as const, textAlign: 'right' as const, flexShrink: 1 },
    pathScore: { fontSize: 12 },
    topBadge: { color: p.solidText, backgroundColor: p.accent, fontSize: 11, fontWeight: '700' as const, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' as const },
    track: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' as const, flexDirection: 'row-reverse' as const },
    trackFill: { height: 5, borderRadius: 3, backgroundColor: p.accent },
    stat: { flex: 1, borderRadius: 14, backgroundColor: p.fill, paddingVertical: 10, alignItems: 'center' as const, gap: 2 },
    statValue: { color: p.text, fontSize: 20, fontWeight: '700' as const },
    statLabel: { color: p.soft, fontSize: 11 },
    choice: { flex: 1, minHeight: 62, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 2, paddingHorizontal: 4 },
    choiceLabel: { color: p.text, fontSize: 15, fontWeight: '700' as const, textAlign: 'center' as const },
    choiceDetail: { color: p.soft, fontSize: 11, textAlign: 'center' as const },
  };
});
