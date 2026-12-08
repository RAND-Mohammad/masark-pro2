import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { colors, createAdaptiveStyles } from '../../constants/design';
import { addCvReviewItem, CV_SECTIONS, duplicateSkillGroups, mergeDuplicateSkills, moveCvReviewItem, removeCvReviewItem, updateCvReviewItem } from '../../utils/cv-review';
import { experienceDuration } from '../../utils/cv-duration.mjs';
import type { CvAnalysis } from '../../utils/skill-profile';
import type { CvReview } from '../../utils/saved-cv.types';
import type { ReviewSection } from '../../utils/cv-review';
import { MasarakIcon, type IconName } from '../masarak-icon';
import { useAppPreferences } from '../../contexts/app-preferences-context';

type Field = { key: string; label: string; multiline?: boolean; hint?: string };
type Props = {
  review: CvReview;
  onChange: (review: CvReview) => void;
  busy: boolean;
};

const sectionLabels: Record<ReviewSection, string> = {
  skills: 'المهارات',
  projects: 'المشاريع',
  courses: 'الدورات',
  certificates: 'الشهادات',
  education: 'التعليم',
  experiences: 'الخبرات',
  activities: 'الأنشطة والتطوع',
  unclassified: 'معلومات تحتاج إلى تصنيف',
};

const sectionLabelsEn: Record<ReviewSection, string> = {
  skills: 'Skills', projects: 'Projects', courses: 'Courses', certificates: 'Certificates',
  education: 'Education', experiences: 'Experience', activities: 'Activities & volunteering',
  unclassified: 'Needs classification',
};
const sectionIcons: Record<ReviewSection, IconName> = {
  skills: 'skills', projects: 'projects', courses: 'course', certificates: 'certificate',
  education: 'education', experiences: 'experience', activities: 'activity', unclassified: 'profile',
};

const sectionFields: Record<ReviewSection, Field[]> = {
  skills: [{ key: 'name', label: 'المهارة' }],
  projects: [
    { key: 'name', label: 'اسم المشروع' },
    { key: 'organization', label: 'الجهة أو المؤسسة' },
    { key: 'dates', label: 'تاريخ أو فترة المشروع' },
    { key: 'duration', label: 'مدة المشروع', hint: 'مثال: 3 أشهر أو فصل دراسي' },
    { key: 'description', label: 'وصف المشروع', multiline: true },
    { key: 'technologies', label: 'التقنيات المستخدمة', hint: 'مثال: Python، Flask، SQL' },
  ],
  courses: [
    { key: 'name', label: 'اسم الدورة' },
    { key: 'issuer', label: 'الجهة أو المنصة' },
    { key: 'date', label: 'تاريخ الدورة' },
    { key: 'duration', label: 'مدة الدورة', hint: 'مثال: 6 أسابيع أو 20 ساعة' },
  ],
  certificates: [
    { key: 'name', label: 'اسم الشهادة' },
    { key: 'issuer', label: 'الجهة المانحة' },
    { key: 'date', label: 'تاريخ الشهادة' },
  ],
  education: [
    { key: 'name', label: 'المؤهل أو الدرجة' },
    { key: 'organization', label: 'الجامعة أو المؤسسة' },
    { key: 'college', label: 'الكلية' },
    { key: 'major', label: 'التخصص' },
    { key: 'dates', label: 'تواريخ الدراسة' },
    { key: 'study_status', label: 'حالة الدراسة', hint: 'مثال: ما زلت أدرس أو متخرج' },
    { key: 'gpa', label: 'المعدل التراكمي GPA', hint: 'مثال: 4.5 من 5 أو 3.8/4' },
  ],
  experiences: [
    { key: 'role', label: 'المسمى الوظيفي أو التدريبي' },
    { key: 'organization', label: 'جهة العمل أو التدريب' },
    { key: 'dates', label: 'تواريخ الخبرة' },
    { key: 'description', label: 'المهام والمسؤوليات', multiline: true },
  ],
  activities: [
    { key: 'name', label: 'النشاط أو الدور' },
    { key: 'organization', label: 'الجهة أو النادي' },
    { key: 'dates', label: 'الفترة' },
    { key: 'description', label: 'وصف المشاركة', multiline: true },
  ],
  unclassified: [
    { key: 'name', label: 'اسم المعلومة' },
    { key: 'organization', label: 'الجهة' },
    { key: 'dates', label: 'التاريخ أو الفترة' },
    { key: 'description', label: 'تفاصيل المعلومة', multiline: true },
  ],
};

const sectionFieldsEn: Record<ReviewSection, Record<string, Field>> = {
  skills: { name: { key: 'name', label: 'Skill' } },
  projects: {
    name: { key: 'name', label: 'Project name' }, organization: { key: 'organization', label: 'Organization' },
    dates: { key: 'dates', label: 'Project dates' }, duration: { key: 'duration', label: 'Project duration', hint: 'For example, 3 months or one semester' },
    description: { key: 'description', label: 'Project description', multiline: true }, technologies: { key: 'technologies', label: 'Technologies used', hint: 'For example: Python, Flask, SQL' },
  },
  courses: {
    name: { key: 'name', label: 'Course name' }, issuer: { key: 'issuer', label: 'Provider or platform' },
    date: { key: 'date', label: 'Course date' }, duration: { key: 'duration', label: 'Course duration', hint: 'For example, 6 weeks or 20 hours' },
  },
  certificates: { name: { key: 'name', label: 'Certificate name' }, issuer: { key: 'issuer', label: 'Issuing organization' }, date: { key: 'date', label: 'Certificate date' } },
  education: {
    name: { key: 'name', label: 'Qualification or degree' }, organization: { key: 'organization', label: 'University or institution' },
    college: { key: 'college', label: 'College' }, major: { key: 'major', label: 'Major' }, dates: { key: 'dates', label: 'Study dates' },
    study_status: { key: 'study_status', label: 'Study status', hint: 'For example, currently studying or graduated' },
    gpa: { key: 'gpa', label: 'GPA', hint: 'For example, 4.5 out of 5 or 3.8/4' },
  },
  experiences: {
    role: { key: 'role', label: 'Job or training title' }, organization: { key: 'organization', label: 'Employer or training provider' },
    dates: { key: 'dates', label: 'Experience dates' }, description: { key: 'description', label: 'Responsibilities', multiline: true },
  },
  activities: {
    name: { key: 'name', label: 'Activity or role' }, organization: { key: 'organization', label: 'Organization or club' },
    dates: { key: 'dates', label: 'Dates' }, description: { key: 'description', label: 'Activity details', multiline: true },
  },
  unclassified: {
    name: { key: 'name', label: 'Information name' }, organization: { key: 'organization', label: 'Organization' },
    dates: { key: 'dates', label: 'Date or period' }, description: { key: 'description', label: 'Details', multiline: true },
  },
};

const fieldValue = (value: unknown) => Array.isArray(value) ? value.join('، ') : typeof value === 'string' ? value : '';

function sectionStatusText(status?: string, empty = false, en = false) {
  if (status === 'not_found') return en ? 'No information found in the CV.' : 'لا توجد بيانات في السيرة.';
  if (status === 'uncertain') return en ? 'Needs review.' : 'تحتاج مراجعة.';
  if (status === 'legacy' || !status) return en ? 'Analyze again to refresh these results.' : 'إعادة التحليل تحدّث هذه النتائج.';
  if (empty) return en ? 'No items.' : 'لا توجد عناصر.';
  return en ? 'Review the information before approving it.' : 'تحتاج مراجعة قبل الاعتماد.';
}

function formatDuration(dates: string, analyzedAt?: string, en = false) {
  const duration = experienceDuration(dates, analyzedAt);
  if (!duration) return '';
  const years = duration.years > 0 ? `${duration.years} ${en ? duration.years === 1 ? 'year' : 'years' : duration.years === 1 ? 'سنة' : 'سنوات'}` : '';
  const months = duration.remainderMonths > 0 ? `${duration.remainderMonths} ${en ? duration.remainderMonths === 1 ? 'month' : 'months' : duration.remainderMonths === 1 ? 'شهر' : 'أشهر'}` : '';
  const value = [years, months].filter(Boolean).join(en ? ' and ' : ' و') || (en ? 'Less than a month' : 'أقل من شهر');
  return `${en ? 'Duration: ' : 'المدة: '}${value}${duration.approximate ? en ? ' approximately' : ' تقريبًا' : ''}${duration.ongoing ? en ? ' · ongoing' : ' · مستمرة' : ''}`;
}

export default function CvReviewSections({ review, onChange, busy }: Props) {
  const { language } = useAppPreferences();
  const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const [openMove, setOpenMove] = useState<string | null>(null);
  const [openEntries, setOpenEntries] = useState<Record<string, boolean>>({});
  // The last deletion, so it can be undone. Any other change clears it.
  const [undo, setUndo] = useState<{ review: CvReview; name: string } | null>(null);

  const optionalSections: ReviewSection[] = [];
  if (review.analysis.activities !== undefined || (review.activities?.length ?? 0) > 0) optionalSections.push('activities');
  if ((review.analysis.unclassified ?? []).length) optionalSections.push('unclassified');
  const tabs: ReviewSection[] = [...CV_SECTIONS, ...optionalSections];
  const rowsOf = (section: ReviewSection) => review.analysis[section] ?? [];
  const [active, setActive] = useState<ReviewSection>(() =>
    (review.analysis.unclassified ?? []).length ? 'unclassified' : (review.analysis.skills ?? []).length ? 'skills' : CV_SECTIONS.find(section => (review.analysis[section] ?? []).length > 0) ?? 'skills');
  const [visited, setVisited] = useState<ReviewSection[]>(() => [active]);
  const shown = tabs.includes(active) ? active : 'skills';

  function change(next: CvReview) { setUndo(null); onChange(next); }
  function open(section: ReviewSection) {
    setActive(section); setUndo(null); setOpenMove(null);
    setVisited(previous => previous.includes(section) ? previous : [...previous, section]);
  }
  function remove(section: ReviewSection, index: number, name: string) {
    const before = review;
    onChange(removeCvReviewItem(review, section, index));
    setOpenEntries({}); setOpenMove(null);
    setUndo({ review: before, name: name || t('العنصر', 'the item') });
  }
  function add(section: ReviewSection) {
    const added = addCvReviewItem(review, section);
    const nextIndex = (added[section] ?? []).at(-1);
    if (nextIndex !== undefined) {
      const rows = added.analysis[section] ?? [];
      const markedRows = rows.map((item, index) => index === nextIndex ? { ...item, source: 'user_supplied' } : item);
      added.analysis = { ...added.analysis, [section]: markedRows } as CvAnalysis;
      open(section);
      if (section !== 'skills') setOpenEntries(previous => ({ ...previous, [`${section}-${nextIndex}`]: true }));
    }
    change(added);
  }
  function toggle(section: ReviewSection, index: number) {
    const selected = review[section] ?? [];
    change({ ...review, [section]: selected.includes(index) ? selected.filter(item => item !== index) : [...selected, index] });
  }

  const label = (section: ReviewSection) => en ? sectionLabelsEn[section] : sectionLabels[section];

  function renderTabs() {
    return <View accessibilityRole="tablist" style={[styles.tabs, en && styles.tabsLtr]}>
      {tabs.map(section => {
        const selected = section === shown;
        const total = rowsOf(section).length;
        return <Pressable
          key={section}
          accessibilityRole="tab"
          accessibilityLabel={en ? `${label(section)}, ${total} items` : `${label(section)}، ${total} عناصر`}
          accessibilityState={{ selected, expanded: selected }}
          onPress={() => open(section)}
          style={({ pressed }) => [styles.tab, selected && styles.tabActive, section === 'unclassified' && !selected && styles.tabWarning, en && styles.rowLtr, pressed && styles.pressed]}
        >
          <Text style={[styles.tabText, selected && styles.tabTextActive]}>{label(section)}</Text>
          <Text style={[styles.tabCount, selected && styles.tabCountActive]}>{total}</Text>
        </Pressable>;
      })}
    </View>;
  }

  function renderUndo() {
    if (!undo) return null;
    return <View accessibilityLiveRegion="polite" style={[styles.undo, en && styles.rowLtr]}>
      <Text style={[styles.undoText, en && styles.ltr]} numberOfLines={1}>{t(`انحذفت: ${undo.name}`, `Deleted: ${undo.name}`)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t(`تراجع عن حذف ${undo.name}`, `Undo deleting ${undo.name}`)} disabled={busy} onPress={() => { onChange(undo.review); setUndo(null); }} style={styles.undoButton}>
        <Text style={styles.undoAction}>{t('تراجع', 'Undo')}</Text>
      </Pressable>
    </View>;
  }

  function deleteButton(name: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" accessibilityLabel={t(`حذف ${name}`, `Delete ${name}`)} disabled={busy} onPress={onPress} hitSlop={4} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
      <MasarakIcon name="trash" color={colors.muted} size={19} />
    </Pressable>;
  }

  function approveToggle(section: ReviewSection, index: number, name: string, approved: boolean) {
    return <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${approved ? t('استبعاد', 'Remove') : t('اعتماد', 'Approve')} ${name}`}
      accessibilityState={{ checked: approved, disabled: busy }}
      hitSlop={10}
      disabled={busy}
      onPress={() => toggle(section, index)}
      style={styles.checkTarget}
    >
      <View style={[styles.checkBox, approved ? styles.checkBoxOn : styles.checkBoxOff]}>
        {approved ? <MasarakIcon name="check" color={colors.onPrimary} size={14} /> : null}
      </View>
    </Pressable>;
  }

  function renderSkills() {
    const rows = rowsOf('skills');
    const selected = review.skills ?? [];
    const duplicates = duplicateSkillGroups(review);
    return <>
      {duplicates.length ? <View style={[styles.duplicate, en && styles.rowLtr]}>
        <Text style={[styles.duplicateText, en && styles.ltr]}>
          <Text style={styles.duplicateStrong}>{t('تكرار: ', 'Duplicates: ')}</Text>
          {duplicates.map(group => group.map(index => fieldValue((rows[index] as unknown as Record<string, unknown>).name)).join(' · ')).join(t('، ', ', '))}
          {t(' نفس المهارة.', ' are the same skill.')}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('دمج المهارات المكررة', 'Merge duplicate skills')} disabled={busy} onPress={() => change(mergeDuplicateSkills(review))} style={styles.darkButton}>
          <Text style={styles.darkButtonText}>{t('دمجها', 'Merge')}</Text>
        </Pressable>
      </View> : null}
      <View style={styles.list}>
        {rows.map((row, index) => {
          const entry = row as unknown as Record<string, unknown>;
          const name = fieldValue(entry.name);
          const approved = selected.includes(index);
          const evidence = fieldValue(entry.evidence).trim();
          const origin = entry.source === 'user_supplied' ? t('مضافة يدويًا', 'Added manually')
            : evidence ? t(`من سيرتك: «${evidence}»`, `From your CV: “${evidence}”`) : '';
          return <View key={`skills-${index}`} style={[styles.skillRow, en && styles.rowLtr]}>
            {approveToggle('skills', index, name, approved)}
            <View style={styles.skillCopy}>
              <TextInput
                accessibilityLabel={en ? 'Skill' : 'المهارة'}
                placeholder={en ? 'Skill name' : 'اسم المهارة'}
                placeholderTextColor={colors.muted}
                editable={!busy}
                value={name}
                onChangeText={value => change(updateCvReviewItem(review, 'skills', index, 'name', value))}
                style={[styles.skillName, en && styles.ltr, !approved && styles.excludedName]}
              />
              {origin ? <Text style={[styles.skillOrigin, en && styles.ltr]} numberOfLines={1}>{origin}</Text> : null}
            </View>
            {deleteButton(name, () => remove('skills', index, name))}
          </View>;
        })}
      </View>
    </>;
  }

  function renderEntries(section: ReviewSection) {
    const rows = rowsOf(section);
    const selected = review[section] ?? [];
    const fields = sectionFields[section].map(field => en ? sectionFieldsEn[section][field.key] ?? field : field);
    return rows.map((row, index) => {
      const entry = row as unknown as Record<string, unknown>;
      const rowKey = `${section}-${index}`;
      const approved = selected.includes(index);
      const needsReview = Array.isArray(entry.needs_review) && sectionFields[section].some(field =>
        (entry.needs_review as string[]).includes(field.key) && !fieldValue(entry[field.key]).trim());
      const displayName = fieldValue(section === 'experiences' ? entry.role : entry.name);
      const shownName = displayName || (en ? `Item ${index + 1}` : `معلومة ${index + 1}`);
      const duration = section === 'experiences' && typeof entry.dates === 'string' ? formatDuration(entry.dates, review.analysis.analyzed_at, en) : '';
      const organization = fieldValue(section === 'courses' || section === 'certificates' ? entry.issuer : entry.organization);
      const date = fieldValue(section === 'courses' || section === 'certificates' ? entry.date : entry.dates);
      const explicitDuration = fieldValue(entry.duration);
      const dateRangeDuration = (section === 'projects' || section === 'courses') && date
        ? formatDuration(date, review.analysis.analyzed_at, en).replace(en ? /^Duration:\s*/u : /^المدة:\s*/u, '') : '';
      const shownDuration = explicitDuration || dateRangeDuration;
      const description = fieldValue(entry.description);
      const technologies = Array.isArray(entry.technologies) ? entry.technologies.map(fieldValue).filter(Boolean) : [];
      const meta = section === 'education'
        ? [fieldValue(entry.major) && `${t('التخصص', 'Major')}: ${fieldValue(entry.major)}`, date && `${t('الدراسة', 'Study dates')}: ${date}`, `${t('الحالة', 'Status')}: ${fieldValue(entry.study_status) || t('غير محددة', 'Not specified')}`, fieldValue(entry.gpa) && `GPA: ${fieldValue(entry.gpa)}`]
        : section === 'projects' || section === 'courses' ? [date && `${t('التاريخ', 'Date')}: ${date}`, shownDuration && `${t('المدة', 'Duration')}: ${shownDuration}`]
          : section === 'experiences' ? [date && `${t('الفترة', 'Period')}: ${date}`, duration]
            : section === 'certificates' ? [date && `${t('التاريخ', 'Date')}: ${date}`]
              : [date, description];
      const entryExpanded = Boolean(openEntries[rowKey]);
      const toggleDetails = () => setOpenEntries(previous => ({ ...previous, [rowKey]: !previous[rowKey] }));
      const missingDescription = section === 'projects' && !description;
      return <View key={rowKey} style={[styles.entry, !approved && section !== 'unclassified' && styles.excludedEntry]}>
        <View style={[styles.entryTop, en && styles.rowLtr]}>
          {section !== 'unclassified' ? approveToggle(section, index, displayName, approved) : null}
          <View style={styles.entryCopy}>
            <Text style={[styles.entryName, en && styles.ltr, !approved && section !== 'unclassified' && styles.excludedName]}>{shownName}</Text>
            {organization ? <Text style={[styles.entryOrganization, en && styles.ltr]} numberOfLines={1}>{organization}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={en ? `${entryExpanded ? 'Hide' : 'Show'} details and edit: ${displayName}` : `${entryExpanded ? 'إخفاء' : 'عرض'} التفاصيل والتعديل: ${displayName}`}
            accessibilityState={{ expanded: entryExpanded }}
            disabled={busy}
            onPress={toggleDetails}
            style={({ pressed }) => [styles.iconButton, entryExpanded && styles.iconButtonOn, pressed && styles.pressed]}
          ><MasarakIcon name="edit" color={colors.primary} size={19} /></Pressable>
          {deleteButton(shownName, () => remove(section, index, shownName))}
        </View>
        {entry.source === 'user_supplied' ? <Text style={[styles.manualNotice, en && styles.ltr]}>{en ? 'Added manually · not extracted from the CV' : 'مضافة يدويًا · ليست مستخرجة من السيرة'}</Text> : null}
        {section === 'unclassified' ? <Text style={[styles.toggleText, en && styles.ltr]}>{t('بانتظار التصنيف · افتح التعديل واختر القسم', 'Waiting to classify · open edit and choose a section')}</Text> : null}
        {description && (section === 'projects' || section === 'experiences') ? <Text style={[styles.previewDescription, en && styles.ltr]} numberOfLines={section === 'projects' ? 3 : 2}>{description}</Text> : null}
        {meta.some(Boolean) ? <Text style={[styles.entrySummary, en && styles.ltr]}>{meta.filter(Boolean).join(' · ')}</Text> : null}
        {technologies.length ? <View style={[styles.technologyList, en && styles.technologyListLtr]}>{technologies.map((technology, technologyIndex) => <View key={`${rowKey}-technology-${technologyIndex}`} style={styles.technologyChip}><Text style={[styles.technologyText, en && styles.ltr]}>{technology}</Text></View>)}</View> : null}
        {missingDescription && !entryExpanded ? <View style={[styles.hint, en && styles.rowLtr]}>
          <Text style={[styles.hintText, en && styles.ltr]}>{technologies.length ? t('ما فيه وصف. سطر واحد يوضح وش انعمل في المشروع يقوّيه.', 'No description. One line on what was built makes it stronger.') : t('ما فيه وصف ولا تقنيات. إضافتها تقوّي المشروع.', 'No description or technologies. Adding them makes it stronger.')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t(`إضافة وصف ${shownName}`, `Add a description to ${shownName}`)} disabled={busy} onPress={toggleDetails} style={styles.darkButton}>
            <Text style={styles.darkButtonText}>{t('أضف وصف', 'Add')}</Text>
          </Pressable>
        </View> : null}
        {entryExpanded ? <View style={styles.details}>
          {needsReview ? <Text style={[styles.reviewHint, en && styles.ltr]}>{en ? 'Needs review' : 'تحتاج مراجعة'}</Text> : null}
          {fields.map(field => {
            const evidenceMap = entry.field_evidence && typeof entry.field_evidence === 'object' ? entry.field_evidence as Record<string, unknown> : null;
            const quote = evidenceMap?.[field.key];
            return <View key={field.key} style={styles.fieldBlock}>
              <Text style={[styles.fieldLabel, en && styles.ltr]}>{field.label}</Text>
              {typeof quote === 'string' && quote.trim() ? <Text selectable style={[styles.sourceEvidence, en && styles.ltr]}>
                {en ? 'Original source for this field:' : 'المصدر الأصلي لهذا الحقل:'} {quote}
              </Text> : null}
              <TextInput
                accessibilityLabel={field.label}
                placeholder={field.hint ?? field.label}
                placeholderTextColor={colors.muted}
                style={[styles.input, en && styles.ltr, field.multiline && styles.multiline]}
                multiline={field.multiline}
                editable={!busy}
                value={fieldValue(entry[field.key])}
                onChangeText={value => change(updateCvReviewItem(review, section, index, field.key, value))}
                textAlignVertical={field.multiline ? 'top' : 'center'}
              />
              {section === 'experiences' && field.key === 'dates' && duration ? <Text style={[styles.durationText, en && styles.ltr]}>{duration}</Text> : null}
            </View>;
          })}
          <View style={styles.moveBlock}>
            {section !== 'unclassified' ? <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: openMove === rowKey }}
              accessibilityLabel={en ? `Change section for ${displayName}` : `تغيير قسم ${displayName}`}
              disabled={busy}
              onPress={() => setOpenMove(current => current === rowKey ? null : rowKey)}
              style={styles.changeSectionButton}
            ><Text style={styles.changeSectionText}>{openMove === rowKey ? en ? 'Hide sections' : 'إخفاء الأقسام' : en ? 'Change section' : 'تغيير القسم'}</Text></Pressable> : <Text style={[styles.moveHeading, en && styles.ltr]}>{en ? 'Choose the right section' : 'اختيار القسم المناسب'}</Text>}
            {(section === 'unclassified' || openMove === rowKey) ? <View style={[styles.moveOptions, en && styles.moveOptionsLtr]}>
              {CV_SECTIONS.filter(target => target !== section).map(target => <Pressable
                key={target}
                accessibilityRole="button"
                accessibilityLabel={en ? `Move ${displayName} to ${sectionLabelsEn[target]}` : `نقل ${displayName} إلى ${sectionLabels[target]}`}
                disabled={busy}
                onPress={() => { change(moveCvReviewItem(review, section, index, target)); setOpenMove(null); setOpenEntries({}); }}
                style={styles.moveButton}
              ><Text style={[styles.moveButtonText, en && styles.ltr]}>{en ? sectionLabelsEn[target] : sectionLabels[target]}</Text></Pressable>)}
            </View> : null}
          </View>
        </View> : null}
      </View>;
    });
  }

  const rows = rowsOf(shown);
  const selected = review[shown] ?? [];
  const status = review.analysis.section_status?.[shown];
  const emptyMessage = shown === 'unclassified'
    ? en ? 'There is no information waiting for classification.' : 'لا توجد معلومات تنتظر التصنيف حاليًا.'
    : sectionStatusText(status, rows.length === 0, en);
  const countText = shown === 'unclassified'
    ? t(`${rows.length} بانتظار التصنيف`, `${rows.length} waiting to classify`)
    : rows.length ? t(`${rows.length} عناصر · ${selected.length} معتمدة`, `${rows.length} items · ${selected.length} approved`) : emptyMessage;
  const nextSection = tabs[tabs.indexOf(shown) + 1];
  const reviewedCount = tabs.filter(section => visited.includes(section)).length;

  return <View style={styles.container}>
    {renderTabs()}
    <View style={[styles.panel, shown === 'unclassified' && styles.unclassifiedPanel]}>
      <View style={[styles.panelHead, en && styles.rowLtr]}>
        <View style={styles.sectionIcon}><MasarakIcon name={sectionIcons[shown]} size={21} /></View>
        <View style={styles.sectionHeadingCopy}>
          <Text style={[styles.sectionTitle, en && styles.ltr]}>{label(shown)}</Text>
          <Text style={[styles.sectionSubtitle, en && styles.ltr]} numberOfLines={2}>{countText}</Text>
        </View>
        {shown !== 'unclassified' ? <Pressable accessibilityRole="button" accessibilityLabel={en ? `Add to ${label(shown)}` : `إضافة إلى ${label(shown)}`} disabled={busy} onPress={() => add(shown)} style={({ pressed }) => [styles.addButton, en && styles.rowLtr, pressed && styles.pressed]}>
          <MasarakIcon name="plus" color={colors.primary} size={15} />
          <Text style={styles.addButtonText}>{t('إضافة', 'Add')}</Text>
        </Pressable> : null}
      </View>
      {rows.length === 0 ? <View style={styles.emptyState}><Text style={[styles.emptyText, en && styles.ltr]}>{emptyMessage}</Text></View> : null}
      {shown === 'skills' ? renderSkills() : <View style={styles.entries}>{renderEntries(shown)}</View>}
      {renderUndo()}
    </View>
    <View style={[styles.nextRow, en && styles.rowLtr]}>
      <Text style={[styles.progressText, en && styles.ltr]}>{t(`راجعت ${reviewedCount} من ${tabs.length} أقسام`, `${reviewedCount} of ${tabs.length} sections reviewed`)}</Text>
      {nextSection ? <Pressable accessibilityRole="button" accessibilityLabel={t(`التالي: ${label(nextSection)}`, `Next: ${label(nextSection)}`)} onPress={() => open(nextSection)} style={({ pressed }) => [styles.nextButton, pressed && styles.pressed]}>
        <Text style={styles.nextText}>{t(`التالي: ${label(nextSection)}`, `Next: ${label(nextSection)}`)}</Text>
      </Pressable> : null}
    </View>
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  rowLtr: { flexDirection: 'row' },
  container: { gap: 12 },
  tabs: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
  tabsLtr: { flexDirection: 'row' },
  tab: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  tabActive: { backgroundColor: colors.contrastPanel, borderColor: colors.contrastPanel },
  tabWarning: { borderColor: colors.warningBorder, backgroundColor: colors.warningSurface },
  tabText: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  tabTextActive: { color: colors.contrastOnPanel, fontWeight: '700' },
  tabCount: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  tabCountActive: { color: colors.contrastAccent },
  panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, overflow: 'hidden' },
  unclassifiedPanel: { borderColor: colors.warningBorder },
  panelHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, padding: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  sectionIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  sectionHeadingCopy: { flex: 1, gap: 2 },
  sectionTitle: { color: colors.navy, fontSize: 17, fontWeight: '800', textAlign: 'right' },
  sectionSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  addButton: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  addButtonText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  emptyState: { margin: 13, padding: 12, backgroundColor: colors.soft, borderRadius: 11 },
  emptyText: { color: colors.muted, fontSize: 13, lineHeight: 21, textAlign: 'right' },
  duplicate: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, margin: 13, marginBottom: 0, padding: 12, borderRadius: 14, backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder },
  duplicateText: { flex: 1, color: colors.ink, fontSize: 12, lineHeight: 19, textAlign: 'right' },
  duplicateStrong: { fontWeight: '800' },
  darkButton: { minHeight: 38, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  darkButtonText: { color: colors.background, fontSize: 12, fontWeight: '700' },
  list: { paddingTop: 4 },
  skillRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 58, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: colors.soft },
  skillCopy: { flex: 1, minWidth: 0, gap: 1, paddingVertical: 6 },
  skillName: { color: colors.ink, fontSize: 15, fontWeight: '700', textAlign: 'right', padding: 0, minHeight: 26 },
  excludedName: { color: colors.muted, textDecorationLine: 'line-through' },
  skillOrigin: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  checkTarget: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  checkBox: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  checkBoxOn: { backgroundColor: colors.primary },
  checkBoxOff: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.muted, backgroundColor: colors.surface },
  iconButton: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  iconButtonOn: { backgroundColor: colors.mint },
  undo: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, margin: 12, paddingVertical: 4, paddingRight: 14, paddingLeft: 4, borderRadius: 14, backgroundColor: colors.contrastPanel },
  undoText: { flex: 1, color: colors.contrastOnPanel, fontSize: 13, textAlign: 'right' },
  undoButton: { minHeight: 40, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  undoAction: { color: colors.contrastAccent, fontSize: 13, fontWeight: '800' },
  entries: { padding: 12, gap: 10 },
  entry: { padding: 12, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 8 },
  excludedEntry: { backgroundColor: colors.soft },
  entryTop: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  entryCopy: { flex: 1, gap: 2 },
  entryName: { color: colors.navy, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  entryOrganization: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  entrySummary: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: 'right' },
  previewDescription: { color: colors.ink, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  manualNotice: { color: colors.gold, fontSize: 11, lineHeight: 17, fontWeight: '700', textAlign: 'right' },
  technologyList: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  technologyListLtr: { flexDirection: 'row' },
  technologyChip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, backgroundColor: colors.soft },
  technologyText: { color: colors.ink, fontSize: 12 },
  hint: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder },
  hintText: { flex: 1, color: colors.ink, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  toggleText: { color: colors.gold, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  details: { gap: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  durationText: { color: colors.primary, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  fieldBlock: { gap: 5 },
  fieldLabel: { color: colors.muted, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  sourceEvidence: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right', backgroundColor: colors.soft, borderRadius: 8, padding: 8 },
  input: { minHeight: 44, color: colors.ink, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, fontSize: 14, lineHeight: 21, textAlign: 'right', backgroundColor: colors.surface },
  multiline: { minHeight: 76, paddingTop: 10 },
  reviewHint: { color: colors.gold, fontSize: 11, fontWeight: '700', textAlign: 'right' },
  moveBlock: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, gap: 8 },
  moveHeading: { color: colors.muted, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  changeSectionButton: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingHorizontal: 2 },
  changeSectionText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  moveOptions: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  moveOptionsLtr: { flexDirection: 'row' },
  moveButton: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 9, minHeight: 36, justifyContent: 'center', paddingHorizontal: 10 },
  moveButtonText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  nextRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  progressText: { flex: 1, color: colors.muted, fontSize: 12, textAlign: 'right' },
  nextButton: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  nextText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.68 },
}));
