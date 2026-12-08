import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

const palettes = {
  light: {
    background: '#F8F9F5', surface: '#FFFFFF', ink: '#193C3B', navy: '#172D49', contrastPanel: '#10294B', contrastOnPanel: '#FFFFFF', contrastAccent: '#5AD8C2',
    primary: '#12635E', mint: '#E6F0EB', soft: '#F0F4F0', muted: '#617570',
    border: '#DDE6E0', gold: '#B49B5D', error: '#A33535', onPrimary: '#FFFFFF',
    warningSurface: '#FAF4E8', warningBorder: '#E9D8B9', errorSurface: '#FFF0ED', errorBorder: '#F0D8CF', track: '#E2E8E3', successSurface: '#E5F3EE',
  },
  dark: {
    background: '#101817', surface: '#192321', ink: '#E5F0EB', navy: '#D5E2EF', contrastPanel: '#13233A', contrastOnPanel: '#F4F8FF', contrastAccent: '#69E0CB',
    primary: '#70C5B9', mint: '#243A35', soft: '#202D29', muted: '#A7B8B1',
    border: '#354640', gold: '#D8BE7E', error: '#F09188', onPrimary: '#102522',
    warningSurface: '#3B3220', warningBorder: '#655735', errorSurface: '#3A2523', errorBorder: '#67403B', track: '#33423D', successSurface: '#203B34',
  },
} as const;

export type DesignScheme = keyof typeof palettes;
type Palette = typeof palettes.light;
let activeScheme: DesignScheme = 'light';

export function setDesignScheme(scheme: DesignScheme) { activeScheme = scheme; }

// Screens are written right-to-left for Arabic. In English the same styles are mirrored:
// right-aligned text becomes left-aligned and reversed rows run left to right.
export type DesignDirection = 'rtl' | 'ltr';
let activeDirection: DesignDirection = 'rtl';
export function setDesignDirection(direction: DesignDirection) { activeDirection = direction; }
export function getDesignDirection() { return activeDirection; }
// Styles named for one language (…En, …Ltr, …Rtl, …English) are already written for it and stay as they are.
const languageSpecific = /(En|Ltr|Rtl|English|Arabic)$|^(ltr|rtl)$/;
export function mirrorForLtr<T>(styles: T): T {
  const mirrored: Record<string, object> = {};
  for (const [key, style] of Object.entries(styles as Record<string, object>)) {
    if (languageSpecific.test(key)) { mirrored[key] = style; continue; }
    const next: Record<string, unknown> = { ...style };
    if (next.textAlign === 'right') next.textAlign = 'left';
    if (next.writingDirection === 'rtl') next.writingDirection = 'ltr';
    if (next.flexDirection === 'row-reverse') next.flexDirection = 'row';
    mirrored[key] = next;
  }
  return mirrored as T;
}
export function getDesignScheme() { return activeScheme; }

export const colors = new Proxy({} as Palette, {
  get: (_target, key: string | symbol) => typeof key === 'string' && key in palettes[activeScheme]
    ? palettes[activeScheme][key as keyof Palette]
    : undefined,
});

type AdaptiveStyleMap<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };
export function createAdaptiveStyles<T extends AdaptiveStyleMap<T>>(factory: () => T): T {
  const cache: Partial<Record<`${DesignScheme}-${DesignDirection}`, T>> = {};
  return new Proxy({} as T, {
    get: (_target, key: string | symbol) => {
      const variant = `${activeScheme}-${activeDirection}` as const;
      const styles = cache[variant] ?? (cache[variant] = StyleSheet.create(activeDirection === 'ltr' ? mirrorForLtr(factory()) : factory()) as T);
      return Reflect.get(styles, key);
    },
  });
}

export const ui = createAdaptiveStyles(() => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 14, paddingBottom: 36, gap: 14 },
  card: { backgroundColor: colors.surface, borderRadius: 19, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 11 },
  title: { color: colors.ink, fontSize: 26, lineHeight: 34, fontWeight: '700', textAlign: 'right' as const },
  heading: { color: colors.ink, fontSize: 18, lineHeight: 26, fontWeight: '700', textAlign: 'right' as const },
  text: { color: colors.muted, fontSize: 14, lineHeight: 22, textAlign: 'right' as const },
  note: { color: colors.muted, fontSize: 12, lineHeight: 21, textAlign: 'right' as const },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '600', textAlign: 'right' as const },
  button: { backgroundColor: colors.primary, borderRadius: 14, minHeight: 50, paddingHorizontal: 15, paddingVertical: 13, alignItems: 'center' as const, justifyContent: 'center' as const },
  buttonText: { color: colors.onPrimary, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'center' as const },
  outline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, borderRadius: 15, minHeight: 52, padding: 16, alignItems: 'center' as const, justifyContent: 'center' as const },
  outlineText: { color: colors.primary, fontSize: 16, fontWeight: '600', textAlign: 'center' as const },
  link: { color: colors.primary, fontSize: 15, lineHeight: 24, paddingVertical: 10, textAlign: 'right' as const },
  input: { color: colors.ink, backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 14, minHeight: 52, fontSize: 16, textAlign: 'right' as const },
  row: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 12 },
  pressed: { opacity: 0.72 },
}));
