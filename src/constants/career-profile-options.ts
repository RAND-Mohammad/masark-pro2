import { jobPathById, jobPaths, type JobPath } from './job-paths';

// The careers tab shows 11 path families: the nine base careers, with testing
// and computer engineering titles split out of software development.
const separateRoleFamilies: Record<string, string> = {
  'QA Engineer': 'software-testing',
  'Software Test Engineer': 'software-testing',
  'Computer Engineer': 'computer-engineering',
  'Hardware Engineer': 'computer-engineering',
  'Embedded Systems Engineer': 'computer-engineering',
  'IoT Engineer': 'computer-engineering',
  'Firmware Engineer': 'computer-engineering',
};
export function familyIdForPath(path: Pick<JobPath, 'title' | 'baseCareerId'>) {
  return separateRoleFamilies[path.title] ?? path.baseCareerId;
}
export function familyIdForCareerId(careerId: string | null | undefined) {
  const path = jobPathById(careerId);
  return path ? familyIdForPath(path) : careerId ?? null;
}
// Majors from every title in the family, so a related major is recognized even
// when the opened title lists only one of them.
export function familyMajors(careerId: string) {
  const familyId = familyIdForCareerId(careerId);
  return [...new Set(jobPaths.filter(path => familyIdForPath(path) === familyId).flatMap(path => path.majors))];
}

// Ready-made choices, stored by id so they match paths reliably in both languages.
export type ProfileOption = { id: string; ar: string; en: string; families: string[] };
export const interestOptions: ProfileOption[] = [
  { id: 'interest:apps', ar: 'بناء التطبيقات والمواقع', en: 'Building apps and websites', families: ['C01', 'software-testing'] },
  { id: 'interest:ux', ar: 'التصميم وتجربة المستخدم', en: 'Design and user experience', families: ['C01', 'C09'] },
  { id: 'interest:quality', ar: 'جودة البرامج واكتشاف الأخطاء', en: 'Software quality and finding bugs', families: ['software-testing', 'C05'] },
  { id: 'interest:business', ar: 'تحسين إجراءات الأعمال', en: 'Improving business processes', families: ['C09', 'C02'] },
  { id: 'interest:data', ar: 'تحليل البيانات والأرقام', en: 'Analyzing data and numbers', families: ['C02', 'C03', 'C07'] },
  { id: 'interest:ai', ar: 'الذكاء الاصطناعي', en: 'Artificial intelligence', families: ['C04', 'C03'] },
  { id: 'interest:security', ar: 'حماية الأنظمة والأمن السيبراني', en: 'Protecting systems and cybersecurity', families: ['C05', 'C06'] },
  { id: 'interest:networks', ar: 'الشبكات والاتصالات', en: 'Networks and communications', families: ['C06', 'C08'] },
  { id: 'interest:cloud', ar: 'السحابة وتشغيل الأنظمة', en: 'Cloud and running systems', families: ['C08', 'C07'] },
  { id: 'interest:hardware', ar: 'الأجهزة والإلكترونيات', en: 'Hardware and electronics', families: ['computer-engineering'] },
];
export const traitOptions: ProfileOption[] = [
  { id: 'trait:problem-solving', ar: 'حل المشكلات', en: 'Problem solving', families: ['C01', 'software-testing', 'C06', 'C08', 'computer-engineering', 'C04'] },
  { id: 'trait:analytical', ar: 'التفكير التحليلي', en: 'Analytical thinking', families: ['C02', 'C03', 'C04', 'C09', 'C05'] },
  { id: 'trait:detail', ar: 'الدقة والانتباه للتفاصيل', en: 'Attention to detail', families: ['software-testing', 'C05', 'C07', 'C06', 'computer-engineering'] },
  { id: 'trait:creative', ar: 'الإبداع', en: 'Creativity', families: ['C01', 'C04', 'C09'] },
  { id: 'trait:people', ar: 'التواصل والعمل مع الناس', en: 'Communication and teamwork', families: ['C09', 'C08', 'C02'] },
  { id: 'trait:curious', ar: 'الفضول وحب التعلّم', en: 'Curiosity and love of learning', families: ['C04', 'C03', 'C05'] },
  { id: 'trait:focus', ar: 'الصبر والتركيز الطويل', en: 'Patience and long focus', families: ['computer-engineering', 'software-testing', 'C07'] },
];
const allOptions = [...interestOptions, ...traitOptions];
export const optionById = (id: string) => allOptions.find(option => option.id === id) ?? null;
// Older free-text entries are shown as written.
export const profileValueLabel = (value: string, en: boolean) => { const option = optionById(value); return option ? en ? option.en : option.ar : value; };
