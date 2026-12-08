import { certificationsByIds, type ProfessionalCertification } from './professional-certifications';
import { marketTemplateFor } from './path-market-skills';

// Used by the career-path screens only. Professional certifications per job title,
// ordered from where to start to what comes after experience. Based on Saudi job ads
// for each title and on each provider's official page, checked in December 2026.
// Retired or retiring exams are not suggested (see professional-certifications.ts).
export type CertificationTier = 'start' | 'next' | 'advanced';
export type PathCertification = { certification: ProfessionalCertification; tier: CertificationTier };

type Entry = [id: string, tier: CertificationTier];
type PathCertificationTemplate = { items: Entry[]; note?: { ar: string; en: string } };

const codeFirst = {
  ar: 'الشهادات هنا ثانوية: أصحاب العمل في البرمجة يحكمون غالبًا من المشاريع وحساب GitHub والمقابلة التقنية.',
  en: 'Certificates are secondary here: software employers mostly judge by projects, GitHub and the technical interview.',
};
const engineering = {
  ar: 'لا توجد شهادة تقنية واحدة يطلبها السوق لهذا المسار؛ المشاريع العملية (لوحات، دوائر، برمجيات مدمجة) أهم.',
  en: 'No single technical certificate is expected for this path; hands-on projects (boards, circuits, firmware) matter more.',
};

const templates: Record<string, PathCertificationTemplate> = {
  software: { items: [['github-foundations', 'start'], ['aws-developer-associate', 'next']], note: codeFirst },
  web: { items: [['meta-front-end', 'start'], ['meta-back-end', 'start'], ['github-foundations', 'start'], ['aws-developer-associate', 'next']], note: codeFirst },
  frontend: { items: [['meta-front-end', 'start'], ['github-foundations', 'start']], note: codeFirst },
  backend: { items: [['meta-back-end', 'start'], ['github-actions', 'next'], ['aws-developer-associate', 'next']], note: codeFirst },
  mobile: { items: [['meta-android', 'start'], ['meta-ios', 'start'], ['github-foundations', 'start']], note: codeFirst },
  qa: { items: [['istqb-ctfl', 'start'], ['istqb-ctal-tae', 'advanced']] },
  business: { items: [['iiba-ecba', 'start'], ['pmi-capm', 'start'], ['scrum-psm-1', 'next'], ['iiba-ccba', 'advanced']] },
  systems: { items: [['iiba-ecba', 'start'], ['microsoft-dp-900', 'start'], ['iiba-ccba', 'advanced']] },
  erp: { items: [['iiba-ecba', 'start'], ['sap-certified-associate', 'next']] },
  database: { items: [['microsoft-dp-900', 'start'], ['microsoft-dp-300', 'next']] },
  bi: { items: [['google-data-analytics', 'start'], ['microsoft-pl-300', 'next'], ['tableau-data-analyst', 'next']] },
  support: { items: [['google-it-support', 'start'], ['comptia-a-plus', 'start'], ['peoplecert-itil4-foundation', 'start'], ['comptia-network-plus', 'next']] },
  sysadmin: { items: [['comptia-network-plus', 'start'], ['redhat-rhcsa', 'next'], ['microsoft-az-802', 'next'], ['microsoft-az-104', 'next']] },
  network: { items: [['comptia-network-plus', 'start'], ['cisco-ccna', 'next'], ['cisco-ccna-automation', 'advanced']] },
  cloud: { items: [['aws-cloud-practitioner', 'start'], ['microsoft-az-900', 'start'], ['microsoft-az-104', 'next'], ['aws-solutions-architect-associate', 'next'], ['google-associate-cloud-engineer', 'next']] },
  devops: { items: [['redhat-rhcsa', 'next'], ['github-actions', 'next'], ['hashicorp-terraform-associate', 'next'], ['cncf-cka', 'advanced']] },
  hardware: { items: [['sce-accreditation', 'start']], note: engineering },
  embedded: { items: [['sce-accreditation', 'start']], note: engineering },
  iot: { items: [['sce-accreditation', 'start'], ['comptia-network-plus', 'start'], ['aws-cloud-practitioner', 'start']], note: engineering },
  cyber: { items: [['isc2-cc', 'start'], ['comptia-security-plus', 'start'], ['comptia-cysa-plus', 'next'], ['microsoft-sc-200', 'next']] },
  soc: { items: [['comptia-security-plus', 'start'], ['splunk-core-user', 'start'], ['comptia-cysa-plus', 'next'], ['microsoft-sc-200', 'next'], ['giac-gcih', 'advanced']] },
  securityEngineering: { items: [['comptia-security-plus', 'start'], ['comptia-cysa-plus', 'next'], ['microsoft-sc-500', 'next']] },
  pentest: { items: [['ine-ejpt', 'start'], ['comptia-pentest-plus', 'next'], ['eccouncil-ceh', 'next'], ['offsec-oscp', 'advanced']] },
  incident: { items: [['comptia-security-plus', 'start'], ['comptia-cysa-plus', 'next'], ['microsoft-sc-200', 'next'], ['giac-gcih', 'advanced']] },
  forensics: { items: [['comptia-security-plus', 'start'], ['giac-gcfe', 'next'], ['giac-gcfa', 'advanced']] },
  ai: { items: [['aws-ai-practitioner', 'start'], ['microsoft-ai-901', 'start'], ['aws-ml-engineer-associate', 'next'], ['microsoft-ai-103', 'next'], ['microsoft-ai-300', 'next'], ['google-professional-ml-engineer', 'advanced']] },
  nlp: { items: [['aws-ai-practitioner', 'start'], ['microsoft-ai-103', 'next'], ['aws-ml-engineer-associate', 'next'], ['google-professional-ml-engineer', 'advanced']] },
  vision: { items: [['aws-ai-practitioner', 'start'], ['microsoft-ai-103', 'next'], ['aws-ml-engineer-associate', 'next'], ['google-professional-ml-engineer', 'advanced']] },
  research: { items: [], note: {
    ar: 'لا توجد شهادة مهنية يطلبها السوق لمساعد البحث؛ الأوراق المنشورة والمشاريع البحثية وحساب GitHub أهم.',
    en: 'Research assistant roles do not expect a professional certificate; published papers, research projects and GitHub matter more.',
  } },
  dataAnalyst: { items: [['google-data-analytics', 'start'], ['microsoft-pl-300', 'next'], ['tableau-data-analyst', 'next']] },
  dataScience: { items: [['ibm-data-science', 'start'], ['databricks-ml-associate', 'next'], ['aws-ml-engineer-associate', 'next'], ['google-professional-ml-engineer', 'advanced']] },
  dataEngineering: { items: [['microsoft-dp-900', 'start'], ['microsoft-dp-700', 'next'], ['databricks-data-engineer-associate', 'next'], ['aws-data-engineer-associate', 'next'], ['google-professional-data-engineer', 'advanced']] },
  dataviz: { items: [['google-data-analytics', 'start'], ['microsoft-pl-300', 'next'], ['tableau-data-analyst', 'next']] },
};

export const certificationTierOrder: CertificationTier[] = ['start', 'next', 'advanced'];
export const certificationTierLabel = (tier: CertificationTier, en: boolean) => ({
  start: en ? 'Start here' : 'ابدأ بها',
  next: en ? 'After the basics' : 'بعد الأساسيات',
  advanced: en ? 'After experience' : 'بعد الخبرة',
})[tier];

// Certification ids the path screens suggest, checked by the tests.
export function pathCertificationProblems() {
  const known = new Set(certificationsByIds(Object.values(templates).flatMap(template => template.items.map(([id]) => id))).map(item => item.id));
  return Object.entries(templates).flatMap(([name, template]) => template.items.filter(([id]) => !known.has(id)).map(([id]) => `Unknown certification ${id} in ${name}`));
}
export const pathCertificationIds = () => [...new Set(Object.values(templates).flatMap(template => template.items.map(([id]) => id)))];
export const pathCertificationTemplateNames = () => Object.keys(templates);

// Suggested certifications of a job title (or of a base career id saved by older versions), in tier order.
export function pathCertificationsFor(careerId: string | null | undefined): { items: PathCertification[]; note: { ar: string; en: string } | null } {
  const name = marketTemplateFor(careerId)?.name;
  const template = name ? templates[name] : undefined;
  if (!template) return { items: [], note: null };
  const byId = new Map(certificationsByIds(template.items.map(([id]) => id)).map(item => [item.id, item]));
  const items = template.items.flatMap(([id, tier]) => { const certification = byId.get(id); return certification ? [{ certification, tier }] : []; });
  return { items: certificationTierOrder.flatMap(tier => items.filter(item => item.tier === tier)), note: template.note ?? null };
}
