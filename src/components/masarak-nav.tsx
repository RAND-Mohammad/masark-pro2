import { usePathname, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, ui, createAdaptiveStyles} from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { MasarakIcon, type IconName } from './masarak-icon';

const tabs = [
  { route: '/home', title: 'الرئيسية', icon: 'home' },
  { route: '/upload-cv', title: 'السيرة', icon: 'upload' },
  { route: '/careers', title: 'المسارات', icon: 'careers' },
  { route: '/learning-plan', title: 'خطتي', icon: 'plan' },
  { route: '/career-chat', title: 'المساعد', icon: 'chat' },
  { route: '/profile', title: 'ملفي', icon: 'profile' },
] as const;
export function MasarakNav() {
  const path = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useAppPreferences();
  const en = language === 'en';
  if (path === '/' || ['/onboarding', '/account', '/reset-password', '/auth-callback'].some(route => path === route || path.startsWith(`${route}/`)) || path.startsWith('/admin')) return null;
  const activeRoute = path === '/learning-plan' ? '/learning-plan'
    : ['/home', '/market'].some(route => path === route || path.startsWith(`${route}/`)) ? '/home'
    : ['/upload-cv', '/resume-preview', '/create-profile'].some(route => path === route || path.startsWith(`${route}/`)) ? '/upload-cv'
      : ['/careers', '/career', '/readiness', '/roadmap', '/learning-plan', '/course-details', '/progress', '/jobs', '/market'].some(route => path === route || path.startsWith(`${route}/`)) ? '/careers'
        : ['/career-chat', '/interview', '/interview-history'].some(route => path === route || path.startsWith(`${route}/`)) ? '/career-chat'
          : ['/profile', '/settings', '/privacy', '/delete-account'].some(route => path === route || path.startsWith(`${route}/`)) ? '/profile' : null;
  return <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
    <View style={[styles.tabs, en && styles.tabsLtr]}>{tabs.map(tab => {
      const active = activeRoute === tab.route;
      const title = en ? ({ '/home': 'Home', '/upload-cv': 'CV', '/careers': 'Paths', '/learning-plan': 'Plan', '/career-chat': 'Assistant', '/profile': 'Profile' } as const)[tab.route] : tab.title;
      return <Pressable key={tab.route} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={title} onPress={() => { if (!active) router.replace(tab.route as never); }} style={({ pressed }) => [styles.tab, pressed && ui.pressed]}>
        <View style={[styles.icon, active && styles.active]}><MasarakIcon name={tab.icon as IconName} color={active ? colors.primary : colors.muted} size={21} /></View>
        <Text style={[styles.label, active && styles.activeLabel]}>{title}</Text>
      </Pressable>;
    })}</View>
  </View>;
}
const styles = createAdaptiveStyles(() => ({ container: { backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border, paddingTop: 6 }, tabs: { width: '100%', maxWidth: 520, alignSelf: 'center', flexDirection: 'row-reverse' }, tabsLtr: { flexDirection: 'row' }, tab: { flex: 1, minWidth: 0, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 2 }, icon: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 }, active: { backgroundColor: colors.mint }, label: { color: colors.muted, fontSize: 10, lineHeight: 14, textAlign: 'center' }, activeLabel: { color: colors.primary, fontWeight: '700' } }));
