import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PersonalProfileForm } from '../components/personal-profile-form';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';

export default function ProfileInterestsScreen() {
  const en = useAppPreferences().language === 'en';
  const text = (ar: string, english: string) => en ? english : ar;
  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={[ui.title, en && styles.ltr]}>{text('أضيفي اهتماماتك وسماتك', 'Add your interests and traits')}</Text>
      <Text style={[ui.text, en && styles.ltr]}>{text('تساعد هذه المعلومات على تخصيص ترتيب المسارات. يمكنك ترك أي حقل لا ترغبين بمشاركته.', 'These details help personalize path recommendations. Leave any field blank if you prefer.')}</Text>
      <PersonalProfileForm startEditing />
    </ScrollView>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: 18, paddingBottom: 42, gap: 13 },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
}));
