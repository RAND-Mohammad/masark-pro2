import { academicPrograms } from '../constants/academic-programs';

// Profile details are typed or chosen in one language. Known values (majors,
// study status, Saudi universities and cities) are shown in the app language;
// anything else is shown as written.
type Pair = { ar: string; en: string };

const studyStatuses: Pair[] = [
  { ar: 'تخرج متوقع', en: 'Expected graduation' },
  { ar: 'أدرس حاليًا', en: 'Currently studying' },
  { ar: 'أدرس حاليا', en: 'Currently studying' },
  { ar: 'طالب', en: 'Student' },
  { ar: 'طالبة', en: 'Student' },
  { ar: 'متخرج', en: 'Graduated' },
  { ar: 'متخرجة', en: 'Graduated' },
  { ar: 'خريج', en: 'Graduate' },
  { ar: 'خريجة', en: 'Graduate' },
];

const universities: Pair[] = [
  { ar: 'جامعة القصيم', en: 'Qassim University' },
  { ar: 'جامعة الملك سعود', en: 'King Saud University' },
  { ar: 'جامعة الملك عبدالعزيز', en: 'King Abdulaziz University' },
  { ar: 'جامعة الإمام محمد بن سعود الإسلامية', en: 'Imam Mohammad Ibn Saud Islamic University' },
  { ar: 'جامعة الأميرة نورة بنت عبدالرحمن', en: 'Princess Nourah bint Abdulrahman University' },
  { ar: 'جامعة الملك فهد للبترول والمعادن', en: 'King Fahd University of Petroleum and Minerals' },
  { ar: 'جامعة أم القرى', en: 'Umm Al-Qura University' },
  { ar: 'جامعة الملك خالد', en: 'King Khalid University' },
  { ar: 'جامعة الملك فيصل', en: 'King Faisal University' },
  { ar: 'جامعة الإمام عبدالرحمن بن فيصل', en: 'Imam Abdulrahman Bin Faisal University' },
  { ar: 'جامعة طيبة', en: 'Taibah University' },
  { ar: 'جامعة الطائف', en: 'Taif University' },
  { ar: 'جامعة حائل', en: 'University of Hail' },
  { ar: 'جامعة جازان', en: 'Jazan University' },
  { ar: 'جامعة نجران', en: 'Najran University' },
  { ar: 'جامعة الباحة', en: 'Al-Baha University' },
  { ar: 'جامعة تبوك', en: 'University of Tabuk' },
  { ar: 'جامعة الجوف', en: 'Jouf University' },
  { ar: 'جامعة الحدود الشمالية', en: 'Northern Border University' },
  { ar: 'جامعة المجمعة', en: 'Majmaah University' },
  { ar: 'جامعة شقراء', en: 'Shaqra University' },
  { ar: 'جامعة الأمير سطام بن عبدالعزيز', en: 'Prince Sattam bin Abdulaziz University' },
  { ar: 'جامعة جدة', en: 'University of Jeddah' },
  { ar: 'جامعة بيشة', en: 'University of Bisha' },
  { ar: 'الجامعة الإسلامية بالمدينة المنورة', en: 'Islamic University of Madinah' },
  { ar: 'الجامعة السعودية الإلكترونية', en: 'Saudi Electronic University' },
  { ar: 'جامعة الأمير سلطان', en: 'Prince Sultan University' },
  { ar: 'جامعة الفيصل', en: 'Alfaisal University' },
  { ar: 'جامعة اليمامة', en: 'Al Yamamah University' },
  { ar: 'جامعة عفت', en: 'Effat University' },
  { ar: 'جامعة دار الحكمة', en: 'Dar Al-Hekma University' },
  { ar: 'جامعة الأمير محمد بن فهد', en: 'Prince Mohammad Bin Fahd University' },
];

const cities: Pair[] = [
  { ar: 'الرياض', en: 'Riyadh' }, { ar: 'جدة', en: 'Jeddah' }, { ar: 'مكة المكرمة', en: 'Makkah' }, { ar: 'مكة', en: 'Makkah' },
  { ar: 'المدينة المنورة', en: 'Madinah' }, { ar: 'المدينة', en: 'Madinah' }, { ar: 'الدمام', en: 'Dammam' }, { ar: 'الخبر', en: 'Khobar' },
  { ar: 'الظهران', en: 'Dhahran' }, { ar: 'القصيم', en: 'Qassim' }, { ar: 'بريدة', en: 'Buraydah' }, { ar: 'عنيزة', en: 'Unaizah' },
  { ar: 'أبها', en: 'Abha' }, { ar: 'خميس مشيط', en: 'Khamis Mushait' }, { ar: 'الطائف', en: 'Taif' }, { ar: 'تبوك', en: 'Tabuk' },
  { ar: 'حائل', en: 'Hail' }, { ar: 'جازان', en: 'Jazan' }, { ar: 'نجران', en: 'Najran' }, { ar: 'الباحة', en: 'Al Baha' },
  { ar: 'الجوف', en: 'Al Jouf' }, { ar: 'سكاكا', en: 'Sakaka' }, { ar: 'عرعر', en: 'Arar' }, { ar: 'الأحساء', en: 'Al Ahsa' },
  { ar: 'الهفوف', en: 'Hofuf' }, { ar: 'الجبيل', en: 'Jubail' }, { ar: 'ينبع', en: 'Yanbu' }, { ar: 'القطيف', en: 'Qatif' },
  { ar: 'الخرج', en: 'Al Kharj' }, { ar: 'المجمعة', en: 'Majmaah' },
];

const majors: Pair[] = academicPrograms.map(program => ({ ar: program.title, en: program.englishTitle }));

// Same name with or without hamza forms, ta marbuta, diacritics, hyphens or "Al".
const norm = (value: string) => value.trim().toLowerCase()
  .replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/\bal[- ]/g, '').replace(/[-–_.,]/g, ' ').replace(/\s+/g, '').replace(/^ال/, '');

function label(pairs: Pair[], value: string | null | undefined, en: boolean) {
  const text = value?.trim() ?? '';
  if (!text) return '';
  const key = norm(text);
  const pair = pairs.find(item => norm(item.ar) === key || norm(item.en) === key);
  return pair ? en ? pair.en : pair.ar : text;
}

export const majorLabel = (value: string | null | undefined, en: boolean) => label(majors, value, en);
export const studyStatusLabel = (value: string | null | undefined, en: boolean) => label(studyStatuses, value, en);
export const institutionLabel = (value: string | null | undefined, en: boolean) => label(universities, value, en);
export const cityLabel = (value: string | null | undefined, en: boolean) => label(cities, value, en);
