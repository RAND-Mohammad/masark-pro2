import Svg, { Circle } from 'react-native-svg';
import { Text, View } from 'react-native';
import { colors, createAdaptiveStyles} from '../constants/design';

export function CoverageRing({ score, size = 104, contrast = false, label }: { score: number | null; size?: number; contrast?: boolean; label?: string }) {
  const radius = size * 0.4;
  const strokeWidth = size * 0.065;
  const length = 2 * Math.PI * radius;
  const center = size / 2;
  return <View style={[styles.ring, { width: size, height: size }]} accessible={false}>
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={center} cy={center} r={radius} fill="none" stroke={contrast ? 'rgba(255,255,255,0.18)' : colors.track} strokeWidth={strokeWidth} />
      <Circle cx={center} cy={center} r={radius} fill="none" stroke={contrast ? colors.contrastAccent : colors.primary} strokeWidth={strokeWidth} strokeDasharray={`${length} ${length}`} strokeDashoffset={length * (1 - (score ?? 0) / 100)} strokeLinecap="round" transform={`rotate(-90 ${center} ${center})`} />
    </Svg>
    <View style={styles.centerCopy}>
      <Text style={[styles.symbol, contrast && styles.contrastSymbol, { fontSize: size * 0.22 }]}>{score === null ? '—' : `${score}%`}</Text>
      {label ? <Text style={[styles.label, contrast && styles.contrastLabel]}>{label}</Text> : null}
    </View>
  </View>;
}
const styles = createAdaptiveStyles(() => ({ ring: { justifyContent: 'center', alignItems: 'center' }, centerCopy: { position: 'absolute', alignItems: 'center' }, symbol: { color: colors.primary, fontWeight: '700' }, contrastSymbol: { color: colors.contrastOnPanel }, label: { color: colors.muted, fontSize: 8, lineHeight: 11 }, contrastLabel: { color: colors.contrastOnPanel, opacity: 0.8 } }));
