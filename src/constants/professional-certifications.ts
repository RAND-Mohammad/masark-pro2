export type ProfessionalCertification = {
  id: string;
  careerId: string;
  title: string;
  provider: string;
  url: string;
  level: string;
  cost: string;
  note: string;
};

export const professionalCertifications: ProfessionalCertification[] = [
  {
    id: 'github-foundations', careerId: 'C01', title: 'GitHub Foundations', provider: 'GitHub',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/github-foundations/', level: 'تأسيسي',
    cost: 'اختبار مهني مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'مساندة لهندسة البرمجيات وإدارة المصدر، وليست شرطًا عامًا لكل وظيفة برمجية.',
  },
  {
    id: 'microsoft-pl-300', careerId: 'C02', title: 'Power BI Data Analyst Associate (PL-300)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'مرتبطة بتحضير البيانات ونمذجتها وتصويرها وتحليلها باستخدام Power BI.',
  },
  {
    id: 'databricks-ml-associate', careerId: 'C03', title: 'Machine Learning Associate', provider: 'Databricks',
    url: 'https://www.databricks.com/learn/certification/machine-learning-associate', level: 'مشارك',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'تقيس تنفيذ مهام تعلم آلة أساسية، ويُوصى بخبرة عملية قبل الاختبار. ليست شرطًا عامًا لوظائف علم البيانات.',
  },
  {
    id: 'aws-ml-engineer-associate', careerId: 'C04', title: 'Machine Learning Engineer – Associate (MLA-C02)', provider: 'AWS',
    url: 'https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/', level: 'مشارك',
    cost: 'الاختبار مدفوع؛ النسخة MLA-C02 كانت بسعر تجريبي وقت المراجعة، فتحقّق من السعر والحالة الحالية',
    note: 'تقيس تجهيز البيانات وبناء حلول AI/ML ونشرها وتشغيلها ومراقبتها على AWS، ويوصي المزود بخبرة عملية.',
  },
  {
    id: 'google-professional-ml-engineer', careerId: 'C04', title: 'Professional Machine Learning Engineer', provider: 'Google Cloud',
    url: 'https://cloud.google.com/learn/certification/machine-learning-engineer', level: 'احترافي متقدم',
    cost: '200 دولار أمريكي إضافة إلى الضرائب بحسب صفحة المزود؛ تحقّق قبل التسجيل',
    note: 'خيار متقدم لمن يستخدم Google Cloud، ويوصي المزود بخبرة عملية. يكفي للمسار الحصول على إحدى الشهادات المقترحة.',
  },
  {
    id: 'isc2-cc', careerId: 'C05', title: 'Certified in Cybersecurity (CC)', provider: 'ISC2',
    url: 'https://www.isc2.org/certifications/cc', level: 'تأسيسي',
    cost: 'قد تتوفر عروض تدريب أو اختبار؛ تحقّق من السعر ورسوم التجديد الحالية قبل التسجيل',
    note: 'مدخل تأسيسي للأمن السيبراني ولا يشترط خبرة عمل بحسب صفحة الجهة. ليست شرطًا عامًا للتوظيف.',
  },
  {
    id: 'comptia-security-plus', careerId: 'C05', title: 'CompTIA Security+', provider: 'CompTIA',
    url: 'https://www.comptia.org/en-us/certifications/security/', level: 'تأسيسي إلى متوسط',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي والخصومات الأكاديمية قبل الشراء',
    note: 'تغطي أساسيات التهديدات والعمارة الأمنية والعمليات والمخاطر، وتدعم المسار ولا تعوض المختبر العملي.',
  },
  {
    id: 'microsoft-sc-200', careerId: 'C05', title: 'Security Operations Analyst Associate (SC-200)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/security-operations-analyst/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'تركز على التحقيق في التهديدات والاستجابة للحوادث باستخدام أدوات Microsoft الأمنية.',
  },
  {
    id: 'comptia-network-plus', careerId: 'C06', title: 'CompTIA Network+', provider: 'CompTIA',
    url: 'https://www.comptia.org/en-us/certifications/network/', level: 'تأسيسي',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي والخصومات الأكاديمية قبل الشراء',
    note: 'خيار تأسيسي محايد للمزود في الشبكات. CCNA أكثر ارتباطًا ببيئة Cisco، ويكفي اختيار الأنسب لهدفك.',
  },
  {
    id: 'cisco-ccna', careerId: 'C06', title: 'Cisco Certified Network Associate (CCNA)', provider: 'Cisco',
    url: 'https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html', level: 'مشارك',
    cost: '300 دولار أمريكي بحسب صفحة Cisco، وقد تختلف الضرائب',
    note: 'تغطي أساسيات الشبكات والوصول وIP والأمن والأتمتة، ولا توجد متطلبات سابقة للاختبار.',
  },
  {
    id: 'microsoft-dp-700', careerId: 'C07', title: 'Fabric Data Engineer Associate (DP-700)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/fabric-data-engineer-associate/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد؛ صفحة المزود تعرض السعر قبل الحجز',
    note: 'مرتبطة بإدخال البيانات وتحويلها وتأمين حلول التحليلات ومراقبتها باستخدام Microsoft Fabric.',
  },
  {
    id: 'google-professional-data-engineer', careerId: 'C07', title: 'Professional Data Engineer', provider: 'Google Cloud',
    url: 'https://cloud.google.com/learn/certification/data-engineer', level: 'احترافي متقدم',
    cost: '200 دولار أمريكي إضافة إلى الضرائب بحسب صفحة المزود؛ تحقّق قبل التسجيل',
    note: 'خيار متقدم؛ Google توصي بخبرة عملية واسعة. يكفي للمسار الحصول على إحدى الشهادات المقترحة.',
  },
  {
    id: 'aws-cloud-practitioner', careerId: 'C08', title: 'AWS Certified Cloud Practitioner', provider: 'AWS',
    url: 'https://aws.amazon.com/certification/certified-cloud-practitioner/', level: 'تأسيسي',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'شهادة تأسيسية للسحابة. تدعم البداية لكنها لا تثبت وحدها مهارات DevOps العملية أو بناء خطوط CI/CD.',
  },
  {
    id: 'iiba-ecba', careerId: 'C09', title: 'Entry Certificate in Business Analysis (ECBA)', provider: 'IIBA',
    url: 'https://www.iiba.org/ecba/', level: 'تأسيسي',
    cost: 'مدفوعة؛ توجد أسعار وخصومات للطلاب حسب المنطقة، فتحقّق قبل الشراء',
    note: 'تثبت المعرفة التأسيسية في تحليل الأعمال ولا تتطلب خبرة محددة للتقدم وفق صفحة IIBA.',
  },
  {
    id: 'istqb-ctfl', careerId: 'C01', title: 'Certified Tester Foundation Level (CTFL)', provider: 'ISTQB',
    url: 'https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/', level: 'تأسيسي لمسار الاختبار',
    cost: 'الاختبار مدفوع ويختلف حسب الجهة المحلية المعتمدة',
    note: 'مقترحة لمساري QA Engineer وSoftware Test Engineer تحديدًا، وليست مطلوبة لبقية وظائف البرمجة.',
  },
  {
    id: 'comptia-a-plus', careerId: 'C08', title: 'CompTIA A+', provider: 'CompTIA',
    url: 'https://www.comptia.org/en-us/certifications/a/', level: 'تأسيسي للدعم الفني',
    cost: 'الاختباران مدفوعان؛ تحقّق من السعر والخصم الأكاديمي',
    note: 'مناسبة للدعم الفني والأجهزة وأنظمة التشغيل واستكشاف الأعطال، ولا تفيد كل مسارات تقنية المعلومات بالقدر نفسه.',
  },
  {
    id: 'microsoft-az-104', careerId: 'C08', title: 'Azure Administrator Associate (AZ-104)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'مرتبطة بإدارة Azure والهوية والتخزين والحوسبة والشبكات والمراقبة، ومناسبة لمسارات الإدارة والبنية السحابية.',
  },
  {
    id: 'aws-solutions-architect-associate', careerId: 'C08', title: 'AWS Solutions Architect – Associate', provider: 'AWS',
    url: 'https://aws.amazon.com/certification/certified-solutions-architect-associate/', level: 'مشارك',
    cost: '150 دولارًا أمريكيًا بحسب صفحة AWS وقت المراجعة؛ تحقّق قبل التسجيل',
    note: 'مناسبة بعد تدريب عملي على تصميم حلول AWS. AWS توصي بخبرة عملية قبل الاختبار، لذلك ليست خطوة أولى إلزامية للخريج.',
  },
  {
    id: 'aws-developer-associate', careerId: 'C01', title: 'AWS Certified Developer – Associate', provider: 'AWS',
    url: 'https://aws.amazon.com/certification/certified-developer-associate/', level: 'مشارك',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'تفيد مطوري الخدمات الخلفية والسحابية بعد بناء تطبيقات فعلية على AWS، ولا تعوض أساسيات البرمجة.',
  },
  {
    id: 'cisco-ccna-automation', careerId: 'C08', title: 'CCNA Automation', provider: 'Cisco',
    url: 'https://www.cisco.com/site/us/en/learn/training-certifications/certifications/automation/ccna-automation/index.html', level: 'مشارك',
    cost: '300 دولار أمريكي بحسب صفحة Cisco، وقد تختلف الضرائب',
    note: 'مرتبطة بالبرمجة وواجهات API وأتمتة البنية. مناسبة لـ DevOps وIoT أو أتمتة الشبكات بعد ممارسة عملية.',
  },
  {
    id: 'microsoft-dp-900', careerId: 'C07', title: 'Azure Data Fundamentals (DP-900)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-data-fundamentals/', level: 'تأسيسي',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'تأسيسية لمفاهيم البيانات العلائقية وغير العلائقية والتحليلات على Azure، ومناسبة كبداية لمسار قواعد البيانات.',
  },
  {
    id: 'offsec-oscp', careerId: 'C05', title: 'OffSec Certified Professional (OSCP)', provider: 'OffSec',
    url: 'https://www.offsec.com/courses/pen-200/', level: 'متقدم وعملي',
    cost: 'تدريب واختبار مدفوعان؛ راجع الباقات الحالية لدى OffSec',
    note: 'خيار متقدم لمسار Penetration Tester بعد تأسيس الشبكات والأنظمة ومختبرات قانونية كثيرة، وليس مطلوبًا كبداية.',
  },
  // Added for the career-path screens (see path-certifications.ts). careerId is empty so the
  // other screens, which list certifications by base career, keep their current lists.
  // Checked against each provider's page in December 2026; retired or retiring exams are left out
  // (AZ-500, AZ-204, AI-102, AI-900, DP-100, MB-920, AZ-800/801, and AZ-400 which retires in February 2027).
  {
    id: 'comptia-cysa-plus', careerId: '', title: 'CompTIA Cybersecurity Analyst (CySA+)', provider: 'CompTIA',
    url: 'https://www.comptia.org/en-us/certifications/cybersecurity-analyst/', level: 'متوسط',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي والخصومات الأكاديمية قبل الشراء',
    note: 'تركز على المراقبة واكتشاف التهديدات وإدارة الثغرات والاستجابة. الإصدار الحالي V4، وتوصي CompTIA بخبرة عملية قبلها، فالأنسب أن تأتي بعد Security+.',
  },
  {
    id: 'comptia-pentest-plus', careerId: '', title: 'CompTIA PenTest+', provider: 'CompTIA',
    url: 'https://www.comptia.org/en-us/certifications/pentest/', level: 'متوسط',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي والخصومات الأكاديمية قبل الشراء',
    note: 'تغطي تخطيط اختبار الاختراق والاستطلاع والثغرات والهجمات وكتابة التقرير. توصي CompTIA بخبرة في الأمن قبلها.',
  },
  {
    id: 'ine-ejpt', careerId: '', title: 'Junior Penetration Tester (eJPT)', provider: 'INE Security',
    url: 'https://ine.com/security/certifications/ejpt-certification', level: 'مبتدئ وعملي',
    cost: 'قسيمة الاختبار تُشترى مع اشتراك INE؛ تحقّق من الباقات الحالية',
    note: 'اختبار عملي كامل لمستوى مختبر اختراق مبتدئ، ومناسب كأول شهادة قبل PenTest+ أو OSCP.',
  },
  {
    id: 'eccouncil-ceh', careerId: '', title: 'Certified Ethical Hacker (CEH)', provider: 'EC-Council',
    url: 'https://www.eccouncil.org/train-certify/certified-ethical-hacker-ceh/', level: 'متوسط',
    cost: 'مدفوعة؛ التقديم يكون عبر تدريب رسمي أو طلب أهلية، فراجع الشروط والسعر قبل التسجيل',
    note: 'تُذكر كثيرًا في إعلانات الأمن السيبراني في السعودية والخليج. تفيد في المعرفة بالأدوات والمنهجية، لكنها ليست بديلًا عن المختبرات العملية.',
  },
  {
    id: 'splunk-core-user', careerId: '', title: 'Splunk Core Certified User', provider: 'Splunk',
    url: 'https://www.splunk.com/en_us/training/certification-track/splunk-core-certified-user.html', level: 'مبتدئ',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'بداية في Splunk: البحث والحقول والتنبيهات والتقارير. مفيدة لمحلل SOC لأن كثيرًا من الإعلانات تطلب خبرة في Splunk أو SIEM مشابه.',
  },
  {
    id: 'giac-gcih', careerId: '', title: 'GIAC Certified Incident Handler (GCIH)', provider: 'GIAC',
    url: 'https://www.giac.org/certifications/certified-incident-handler-gcih/', level: 'متقدم',
    cost: 'مرتفعة التكلفة، وغالبًا تُؤخذ مع دورة SANS SEC504؛ تحقّق من السعر الحالي',
    note: 'تثبت القدرة على اكتشاف الحوادث والاستجابة لها وفهم أساليب المهاجمين. خيار متقدم بعد خبرة عملية، وليست مطلوبة للمبتدئ.',
  },
  {
    id: 'giac-gcfe', careerId: '', title: 'GIAC Certified Forensic Examiner (GCFE)', provider: 'GIAC',
    url: 'https://www.giac.org/certification/gcfe', level: 'متوسط',
    cost: 'مرتفعة التكلفة، وغالبًا تُؤخذ مع دورة SANS FOR500؛ تحقّق من السعر الحالي',
    note: 'تركز على التحقيق الجنائي في أنظمة Windows: جمع الأدلة وآثار المتصفح ونشاط المستخدم وكتابة التقرير.',
  },
  {
    id: 'giac-gcfa', careerId: '', title: 'GIAC Certified Forensic Analyst (GCFA)', provider: 'GIAC',
    url: 'https://www.giac.org/certifications/certified-forensic-analyst-gcfa/', level: 'متقدم',
    cost: 'مرتفعة التكلفة، وغالبًا تُؤخذ مع دورة SANS FOR508؛ تحقّق من السعر الحالي',
    note: 'خيار متقدم: تحليل الذاكرة والجداول الزمنية والتحقيق في الاختراقات المتقدمة. تأتي بعد GCFE أو خبرة مشابهة.',
  },
  {
    id: 'microsoft-sc-500', careerId: '', title: 'Cloud and AI Security Engineer Associate (SC-500)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/cloud-and-ai-security-engineer-associate/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'البديل الحالي لـ AZ-500: تأمين الهوية والشبكات والتخزين والحوسبة وأحمال الذكاء الاصطناعي على Azure.',
  },
  {
    id: 'redhat-rhcsa', careerId: '', title: 'Red Hat Certified System Administrator (RHCSA)', provider: 'Red Hat',
    url: 'https://www.redhat.com/en/services/certification/rhcsa', level: 'متوسط وعملي',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'اختبار عملي على Red Hat Enterprise Linux (EX200): المستخدمون والصلاحيات والتخزين والخدمات والسكربتات. مطلوبة كثيرًا لإدارة الأنظمة وDevOps.',
  },
  {
    id: 'cncf-cka', careerId: '', title: 'Certified Kubernetes Administrator (CKA)', provider: 'Linux Foundation / CNCF',
    url: 'https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/', level: 'متقدم وعملي',
    cost: '445 دولارًا بحسب صفحة CNCF وقت المراجعة، وتشمل إعادة محاولة؛ تحقّق قبل الشراء',
    note: 'اختبار عملي لإدارة عناقيد Kubernetes. لا متطلبات سابقة رسميًا، لكنه يحتاج Linux وDocker أولًا.',
  },
  {
    id: 'hashicorp-terraform-associate', careerId: '', title: 'HashiCorp Certified: Terraform Associate (004)', provider: 'HashiCorp',
    url: 'https://developer.hashicorp.com/certifications/infrastructure-automation', level: 'متوسط',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'تثبت أساسيات البنية كرمز باستخدام Terraform (الإصدار 1.12 في النسخة 004)، وهي مهارة شائعة في إعلانات DevOps والسحابة.',
  },
  {
    id: 'github-actions', careerId: '', title: 'GitHub Actions (GH-200)', provider: 'GitHub',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/github-actions/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'تقيس بناء خطوط CI/CD وأتمتة سير العمل بـ GitHub Actions. يُحجز الاختبار عبر Microsoft Learn.',
  },
  {
    id: 'microsoft-az-900', careerId: '', title: 'Azure Fundamentals (AZ-900)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/', level: 'تأسيسي',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'مدخل لمفاهيم السحابة وخدمات Azure الأساسية والحوكمة. شهادات Fundamentals لا تحتاج تجديدًا.',
  },
  {
    id: 'microsoft-az-802', careerId: '', title: 'Windows Server Administrator Associate (AZ-802)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/windows-server-administrator-associate/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'الاختبار الحالي لإدارة Windows Server وActive Directory والبيئات الهجينة، وحلّ محل AZ-800 وAZ-801.',
  },
  {
    id: 'google-associate-cloud-engineer', careerId: '', title: 'Associate Cloud Engineer', provider: 'Google Cloud',
    url: 'https://cloud.google.com/learn/certification/cloud-engineer', level: 'مشارك',
    cost: '125 دولارًا إضافة إلى الضرائب بحسب صفحة Google وقت المراجعة؛ تحقّق قبل التسجيل',
    note: 'نشر التطبيقات وإدارة الموارد والصلاحيات على Google Cloud. يوصي المزود بستة أشهر من الممارسة.',
  },
  {
    id: 'peoplecert-itil4-foundation', careerId: '', title: 'ITIL 4 Foundation', provider: 'PeopleCert',
    url: 'https://www.peoplecert.org/certifications/itil-4-foundation', level: 'تأسيسي',
    cost: 'مدفوعة؛ تُباع غالبًا مع مواد التدريب في باقة واحدة، فقارن الخيارات قبل الشراء',
    note: 'أساسيات إدارة خدمات تقنية المعلومات (الحوادث والطلبات والتغيير)، وتُطلب كثيرًا في الدعم الفني والعمليات.',
  },
  {
    id: 'microsoft-dp-300', careerId: '', title: 'Azure Database Administrator Associate (DP-300)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-database-administrator-associate/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'إدارة SQL Server وAzure SQL: الأداء والنسخ الاحتياطي والأمان والتوفر العالي.',
  },
  {
    id: 'tableau-data-analyst', careerId: '', title: 'Tableau Certified Data Analyst', provider: 'Tableau (Salesforce)',
    url: 'https://www.tableau.com/learn/certification/certified-data-analyst', level: 'متوسط',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'تحضير البيانات وبناء التصورات ولوحات المعلومات ونشرها بـ Tableau. لا متطلبات سابقة للاختبار.',
  },
  {
    id: 'google-data-analytics', careerId: '', title: 'Google Data Analytics Professional Certificate', provider: 'Google (Coursera)',
    url: 'https://www.coursera.org/professional-certificates/google-data-analytics', level: 'مبتدئ',
    cost: 'عبر اشتراك Coursera؛ قد تتوفر مساعدة مالية',
    note: 'برنامج تدريبي ينتهي بشهادة من Google: جداول البيانات وSQL والتصور. مناسب للبداية ولا يحتاج خبرة سابقة.',
  },
  {
    id: 'google-it-support', careerId: '', title: 'Google IT Support Professional Certificate', provider: 'Google (Coursera)',
    url: 'https://www.coursera.org/professional-certificates/google-it-support', level: 'مبتدئ',
    cost: 'عبر اشتراك Coursera؛ قد تتوفر مساعدة مالية',
    note: 'بداية في الدعم الفني: الأجهزة وأنظمة التشغيل والشبكات والأمن الأساسي. لا يحتاج خبرة سابقة.',
  },
  {
    id: 'ibm-data-science', careerId: '', title: 'IBM Data Science Professional Certificate', provider: 'IBM (Coursera)',
    url: 'https://www.coursera.org/professional-certificates/ibm-data-science', level: 'مبتدئ',
    cost: 'عبر اشتراك Coursera؛ قد تتوفر مساعدة مالية',
    note: 'برنامج تأسيسي في Python وSQL وتحليل البيانات وتعلم الآلة، ولا يحتاج خبرة سابقة.',
  },
  {
    id: 'meta-front-end', careerId: '', title: 'Meta Front-End Developer Professional Certificate', provider: 'Meta (Coursera)',
    url: 'https://www.coursera.org/professional-certificates/meta-front-end-developer', level: 'مبتدئ',
    cost: 'عبر اشتراك Coursera؛ قد تتوفر مساعدة مالية',
    note: 'HTML وCSS وJavaScript وReact مع مشروع ختامي. البرنامج يساعد في البداية، ومعرض الأعمال يبقى الأهم عند التوظيف.',
  },
  {
    id: 'meta-back-end', careerId: '', title: 'Meta Back-End Developer Professional Certificate', provider: 'Meta (Coursera)',
    url: 'https://www.coursera.org/professional-certificates/meta-back-end-developer', level: 'مبتدئ',
    cost: 'عبر اشتراك Coursera؛ قد تتوفر مساعدة مالية',
    note: 'Python وDjango وواجهات API وقواعد البيانات مع مشروع ختامي.',
  },
  {
    id: 'meta-android', careerId: '', title: 'Meta Android Developer Professional Certificate', provider: 'Meta (Coursera)',
    url: 'https://www.coursera.org/professional-certificates/meta-android-developer', level: 'مبتدئ',
    cost: 'عبر اشتراك Coursera؛ قد تتوفر مساعدة مالية',
    note: 'Kotlin وتطوير تطبيقات Android وواجهاتها مع مشروع ختامي. لا يحتاج خبرة سابقة.',
  },
  {
    id: 'meta-ios', careerId: '', title: 'Meta iOS Developer Professional Certificate', provider: 'Meta (Coursera)',
    url: 'https://www.coursera.org/professional-certificates/meta-ios-developer', level: 'مبتدئ',
    cost: 'عبر اشتراك Coursera؛ قد تتوفر مساعدة مالية',
    note: 'Swift وتطوير تطبيقات iOS وواجهاتها مع مشروع ختامي. لا يحتاج خبرة سابقة.',
  },
  {
    id: 'aws-ai-practitioner', careerId: '', title: 'AWS Certified AI Practitioner', provider: 'AWS',
    url: 'https://aws.amazon.com/certification/certified-ai-practitioner/', level: 'تأسيسي',
    cost: '100 دولار بحسب صفحة AWS وقت المراجعة؛ تحقّق قبل التسجيل',
    note: 'مفاهيم الذكاء الاصطناعي وتعلم الآلة والذكاء التوليدي وخدمات AWS المرتبطة. لا تشترط بناء نماذج.',
  },
  {
    id: 'microsoft-ai-901', careerId: '', title: 'Azure AI Fundamentals (AI-901)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/', level: 'تأسيسي',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'الاختبار الحالي لهذه الشهادة بعد تقاعد AI-900: مفاهيم الذكاء الاصطناعي وبناء حلول بسيطة في Microsoft Foundry.',
  },
  {
    id: 'microsoft-ai-103', careerId: '', title: 'Azure AI Apps and Agents Developer Associate (AI-103)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'البديل الحالي لـ AI-102: بناء تطبيقات الذكاء التوليدي والوكلاء وRAG والرؤية والنصوص بـ Python وMicrosoft Foundry.',
  },
  {
    id: 'microsoft-ai-300', careerId: '', title: 'Machine Learning Operations Engineer Associate (AI-300)', provider: 'Microsoft',
    url: 'https://learn.microsoft.com/en-us/credentials/certifications/operationalizing-machine-learning-and-generative-ai-solutions/', level: 'متوسط',
    cost: 'الاختبار مدفوع ويختلف سعره حسب البلد',
    note: 'البديل الحالي لـ DP-100: نشر نماذج تعلم الآلة والذكاء التوليدي وتشغيلها ومراقبتها (MLOps) على Azure.',
  },
  {
    id: 'databricks-data-engineer-associate', careerId: '', title: 'Databricks Certified Data Engineer Associate', provider: 'Databricks',
    url: 'https://www.databricks.com/learn/certification/data-engineer-associate', level: 'مشارك',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'إدخال البيانات وتحويلها بـ PySpark وSQL وبناء خطوط البيانات وحوكمتها على Databricks. يوصي المزود بستة أشهر من الممارسة.',
  },
  {
    id: 'aws-data-engineer-associate', careerId: '', title: 'AWS Certified Data Engineer – Associate', provider: 'AWS',
    url: 'https://aws.amazon.com/certification/certified-data-engineer-associate/', level: 'مشارك',
    cost: 'الاختبار مدفوع؛ تحقّق من السعر الحالي قبل التسجيل',
    note: 'بناء خطوط البيانات ومراقبتها وتحسين تكلفتها وأدائها على AWS. هندسة البيانات ليست وظيفة مبتدئة، فالأنسب بعد مشاريع عملية.',
  },
  {
    id: 'istqb-ctal-tae', careerId: '', title: 'Certified Tester Advanced Level Test Automation Engineering (CTAL-TAE)', provider: 'ISTQB',
    url: 'https://istqb.org/certifications/test-automation-engineer', level: 'متقدم',
    cost: 'الاختبار مدفوع ويختلف حسب الجهة المحلية المعتمدة',
    note: 'تصميم حلول أتمتة الاختبار وصيانتها (الإصدار 2.0). تشترط الحصول على CTFL أولًا.',
  },
  {
    id: 'iiba-ccba', careerId: '', title: 'Certification of Capability in Business Analysis (CCBA)', provider: 'IIBA',
    url: 'https://www.iiba.org/business-analysis-certifications/ccba/', level: 'متقدم',
    cost: 'مدفوعة، ولأعضاء IIBA خصم؛ تحقّق من السعر قبل التقديم',
    note: 'المستوى التالي بعد ECBA، وتشترط 3,750 ساعة خبرة في تحليل الأعمال خلال آخر 7 سنوات.',
  },
  {
    id: 'pmi-capm', careerId: '', title: 'Certified Associate in Project Management (CAPM)', provider: 'PMI',
    url: 'https://www.pmi.org/certifications/certified-associate-capm', level: 'تأسيسي',
    cost: 'مدفوعة، ولأعضاء PMI سعر أقل؛ تحقّق قبل التسجيل',
    note: 'أساسيات إدارة المشاريع التقليدية والرشيقة وتحليل الأعمال. لا تحتاج خبرة، وتشترط 23 ساعة تعليم في إدارة المشاريع، والاختبار متاح بالعربية.',
  },
  {
    id: 'scrum-psm-1', careerId: '', title: 'Professional Scrum Master I (PSM I)', provider: 'Scrum.org',
    url: 'https://www.scrum.org/assessments/professional-scrum-master-i-certification', level: 'تأسيسي',
    cost: '200 دولار للمحاولة بحسب Scrum.org وقت المراجعة، ولا تحتاج تجديدًا',
    note: 'فهم إطار Scrum ودور Scrum Master. مفيدة لمن يعمل مع فرق التطوير الرشيقة. الاختبار بالإنجليزية.',
  },
  {
    id: 'sap-certified-associate', careerId: '', title: 'SAP Certified Associate (S/4HANA)', provider: 'SAP',
    url: 'https://learning.sap.com/certifications', level: 'مشارك',
    cost: 'تُؤخذ غالبًا عبر اشتراك SAP Learning Hub؛ تحقّق من الخيارات الحالية',
    note: 'اختر شهادة الوحدة المناسبة لعملك (المالية أو المشتريات أو المبيعات مثلًا). SAP منتشر في الشركات الكبرى بالسعودية.',
  },
  {
    id: 'sce-accreditation', careerId: '', title: 'الاعتماد المهني من الهيئة السعودية للمهندسين', provider: 'الهيئة السعودية للمهندسين',
    url: 'https://www.saudieng.sa/English/Eservices/Accreditation', level: 'اعتماد مهني',
    cost: 'رسوم تسجيل حسب الفئة المهنية؛ راجع صفحة الهيئة',
    note: 'نظام مزاولة المهن الهندسية يشترط الاعتماد المهني لممارسة العمل الهندسي في المملكة. خاص بخريجي الهندسة، وشروطه تختلف بين السعوديين وغيرهم.',
  },
];

export const professionalCertificationIds = new Set(professionalCertifications.map(item => item.id));

const englishCertificationDetails: Record<string, Pick<ProfessionalCertification, 'level' | 'cost' | 'note'>> = {
  'github-foundations': { level: 'Foundation', cost: 'Paid exam; check the current price before registering.', note: 'Supports software engineering and source control, but is not a general requirement for software roles.' },
  'microsoft-pl-300': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'Covers preparing, modeling, visualizing, and analyzing data with Power BI.' },
  'databricks-ml-associate': { level: 'Associate', cost: 'Paid exam; check the current price before registering.', note: 'Assesses foundational machine-learning tasks. Practical experience is recommended; it is not a general requirement for data-science roles.' },
  'aws-ml-engineer-associate': { level: 'Associate', cost: 'Paid exam. MLA-C02 had a promotional price when reviewed; verify the current price and status.', note: 'Covers preparing data, building AI/ML solutions, and deploying, operating, and monitoring them on AWS. The provider recommends practical experience.' },
  'google-professional-ml-engineer': { level: 'Advanced professional', cost: 'US$200 plus applicable tax according to the provider; verify before registering.', note: 'An advanced option for Google Cloud users. The provider recommends practical experience; one of the suggested certifications is enough for this path.' },
  'isc2-cc': { level: 'Foundation', cost: 'Training or exam offers may be available; check current exam and renewal fees.', note: 'An introductory cybersecurity certification. The provider says work experience is not required; it is not a general hiring requirement.' },
  'comptia-security-plus': { level: 'Foundation to intermediate', cost: 'Paid exam; check current pricing and academic discounts before purchasing.', note: 'Covers threats, security architecture, operations, and risk. It supports the path but does not replace hands-on labs.' },
  'microsoft-sc-200': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'Focuses on threat investigation and incident response with Microsoft security tools.' },
  'comptia-network-plus': { level: 'Foundation', cost: 'Paid exam; check current pricing and academic discounts before purchasing.', note: 'A vendor-neutral networking foundation. CCNA is more relevant to Cisco environments; choose the option that fits your goal.' },
  'cisco-ccna': { level: 'Associate', cost: 'US$300 according to Cisco; taxes may vary.', note: 'Covers networking, access, IP connectivity, security, and automation fundamentals. No prerequisites are required for the exam.' },
  'microsoft-dp-700': { level: 'Intermediate', cost: 'Paid exam; price varies by country. The provider shows the price before booking.', note: 'Covers ingesting and transforming data, securing analytics solutions, and monitoring them with Microsoft Fabric.' },
  'google-professional-data-engineer': { level: 'Advanced professional', cost: 'US$200 plus applicable tax according to the provider; verify before registering.', note: 'An advanced option; Google recommends substantial practical experience. One of the suggested certifications is enough for this path.' },
  'aws-cloud-practitioner': { level: 'Foundation', cost: 'Paid exam; check the current price before registering.', note: 'A cloud foundation certification. It can support an initial learning path but does not prove hands-on DevOps or CI/CD skills.' },
  'iiba-ecba': { level: 'Foundation', cost: 'Paid; student pricing and discounts vary by region, so verify before purchase.', note: 'Shows foundational business-analysis knowledge. According to IIBA, specific work experience is not required to apply.' },
  'istqb-ctfl': { level: 'Testing foundation', cost: 'Paid exam; price varies by accredited local provider.', note: 'Suggested specifically for QA Engineer and Software Test Engineer paths; it is not required for other software roles.' },
  'comptia-a-plus': { level: 'Technical-support foundation', cost: 'Both exams are paid; check current pricing and academic discounts.', note: 'Relevant to technical support, devices, operating systems, and troubleshooting. It is not equally useful across all IT paths.' },
  'microsoft-az-104': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'Covers Azure administration, identity, storage, compute, networking, and monitoring; it fits administration and cloud infrastructure paths.' },
  'aws-solutions-architect-associate': { level: 'Associate', cost: 'US$150 according to AWS when reviewed; verify the current price.', note: 'Best considered after hands-on AWS solution design practice. AWS recommends practical experience, so it is not a required first step for graduates.' },
  'aws-developer-associate': { level: 'Associate', cost: 'Paid exam; check the current price before registering.', note: 'Useful to backend and cloud developers after building real AWS applications; it does not replace programming fundamentals.' },
  'cisco-ccna-automation': { level: 'Associate', cost: 'US$300 according to Cisco; taxes may vary.', note: 'Covers programming, APIs, and infrastructure automation. It can support DevOps, IoT, or network-automation paths after practical work.' },
  'microsoft-dp-900': { level: 'Foundation', cost: 'Paid exam; price varies by country.', note: 'Introduces relational and non-relational data and analytics on Azure; it can be a starting point for database paths.' },
  'offsec-oscp': { level: 'Advanced and practical', cost: 'Training and exam are paid; check OffSec for current packages.', note: 'An advanced penetration-testing option after networking, systems, and extensive legal lab practice. It is not a beginner requirement.' },
  'comptia-cysa-plus': { level: 'Intermediate', cost: 'Paid exam; check current pricing and academic discounts before purchasing.', note: 'Covers monitoring, threat detection, vulnerability management and response. The current version is V4; CompTIA recommends hands-on experience, so it fits after Security+.' },
  'comptia-pentest-plus': { level: 'Intermediate', cost: 'Paid exam; check current pricing and academic discounts before purchasing.', note: 'Covers planning a penetration test, reconnaissance, vulnerabilities, attacks and reporting. CompTIA recommends prior security experience.' },
  'ine-ejpt': { level: 'Beginner, hands-on', cost: 'The exam voucher is bought with an INE subscription; check current packages.', note: 'A fully practical exam at junior penetration-tester level; a good first certification before PenTest+ or OSCP.' },
  'eccouncil-ceh': { level: 'Intermediate', cost: 'Paid; you qualify through official training or an eligibility application, so check the requirements and price first.', note: 'Often listed in Saudi and Gulf security job ads. It covers tools and methodology but does not replace hands-on labs.' },
  'splunk-core-user': { level: 'Beginner', cost: 'Paid exam; check the current price before registering.', note: 'A start in Splunk: searches, fields, alerts and reports. Useful for SOC roles, since many ads ask for Splunk or a similar SIEM.' },
  'giac-gcih': { level: 'Advanced', cost: 'Expensive and often taken with the SANS SEC504 course; check the current price.', note: 'Shows you can detect and handle incidents and understand attacker techniques. An advanced option after practical experience.' },
  'giac-gcfe': { level: 'Intermediate', cost: 'Expensive and often taken with the SANS FOR500 course; check the current price.', note: 'Focuses on Windows forensics: collecting evidence, browser artifacts, user activity and reporting.' },
  'giac-gcfa': { level: 'Advanced', cost: 'Expensive and often taken with the SANS FOR508 course; check the current price.', note: 'Advanced: memory forensics, timelines and investigating advanced intrusions. Fits after GCFE or similar experience.' },
  'microsoft-sc-500': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'The current replacement for AZ-500: securing identity, networks, storage, compute and AI workloads on Azure.' },
  'redhat-rhcsa': { level: 'Intermediate, hands-on', cost: 'Paid exam; check the current price before registering.', note: 'A practical exam (EX200) on Red Hat Enterprise Linux: users, permissions, storage, services and scripts. Often asked for in sysadmin and DevOps roles.' },
  'cncf-cka': { level: 'Advanced, hands-on', cost: 'US$445 according to CNCF when reviewed, including a retake; verify before purchasing.', note: 'A practical exam on administering Kubernetes clusters. No formal prerequisites, but you need Linux and Docker first.' },
  'hashicorp-terraform-associate': { level: 'Intermediate', cost: 'Paid exam; check the current price before registering.', note: 'Shows infrastructure-as-code basics with Terraform (version 1.12 in exam 004), a common skill in DevOps and cloud ads.' },
  'github-actions': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'Covers CI/CD pipelines and workflow automation with GitHub Actions. The exam is booked through Microsoft Learn.' },
  'microsoft-az-900': { level: 'Foundation', cost: 'Paid exam; price varies by country.', note: 'An introduction to cloud concepts, core Azure services and governance. Fundamentals certifications do not need renewal.' },
  'microsoft-az-802': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'The current exam for Windows Server, Active Directory and hybrid administration; it replaced AZ-800 and AZ-801.' },
  'google-associate-cloud-engineer': { level: 'Associate', cost: 'US$125 plus tax according to Google when reviewed; verify before registering.', note: 'Deploying apps and managing resources and access on Google Cloud. The provider recommends six months of practice.' },
  'peoplecert-itil4-foundation': { level: 'Foundation', cost: 'Paid; often sold as a bundle with training material, so compare options first.', note: 'IT service management basics (incidents, requests, change), often asked for in support and operations roles.' },
  'microsoft-dp-300': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'Administering SQL Server and Azure SQL: performance, backup, security and high availability.' },
  'tableau-data-analyst': { level: 'Intermediate', cost: 'Paid exam; check the current price before registering.', note: 'Preparing data and building and publishing visualizations and dashboards in Tableau. No exam prerequisites.' },
  'google-data-analytics': { level: 'Beginner', cost: 'Through a Coursera subscription; financial aid may be available.', note: 'A training program ending in a Google certificate: spreadsheets, SQL and visualization. No prior experience needed.' },
  'google-it-support': { level: 'Beginner', cost: 'Through a Coursera subscription; financial aid may be available.', note: 'A start in IT support: hardware, operating systems, networking and basic security. No prior experience needed.' },
  'ibm-data-science': { level: 'Beginner', cost: 'Through a Coursera subscription; financial aid may be available.', note: 'A beginner program in Python, SQL, data analysis and machine learning. No prior experience needed.' },
  'meta-front-end': { level: 'Beginner', cost: 'Through a Coursera subscription; financial aid may be available.', note: 'HTML, CSS, JavaScript and React with a capstone. It helps you start; a portfolio still matters most when hiring.' },
  'meta-back-end': { level: 'Beginner', cost: 'Through a Coursera subscription; financial aid may be available.', note: 'Python, Django, APIs and databases with a capstone project.' },
  'meta-android': { level: 'Beginner', cost: 'Through a Coursera subscription; financial aid may be available.', note: 'Kotlin and Android app and UI development with a capstone. No prior experience needed.' },
  'meta-ios': { level: 'Beginner', cost: 'Through a Coursera subscription; financial aid may be available.', note: 'Swift and iOS app and UI development with a capstone. No prior experience needed.' },
  'aws-ai-practitioner': { level: 'Foundation', cost: 'US$100 according to AWS when reviewed; verify before registering.', note: 'AI, machine learning and generative AI concepts and related AWS services. It does not require building models.' },
  'microsoft-ai-901': { level: 'Foundation', cost: 'Paid exam; price varies by country.', note: 'The current exam for this certification after AI-900 retired: AI concepts and simple solutions in Microsoft Foundry.' },
  'microsoft-ai-103': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'The current replacement for AI-102: building generative AI apps, agents, RAG, vision and text solutions with Python and Microsoft Foundry.' },
  'microsoft-ai-300': { level: 'Intermediate', cost: 'Paid exam; price varies by country.', note: 'The current replacement for DP-100: deploying, operating and monitoring ML and generative AI solutions (MLOps) on Azure.' },
  'databricks-data-engineer-associate': { level: 'Associate', cost: 'Paid exam; check the current price before registering.', note: 'Ingesting and transforming data with PySpark and SQL, building pipelines and governance on Databricks. The provider recommends six months of practice.' },
  'aws-data-engineer-associate': { level: 'Associate', cost: 'Paid exam; check the current price before registering.', note: 'Building, monitoring and optimizing data pipelines on AWS. Data engineering is not an entry-level role, so it fits after real projects.' },
  'istqb-ctal-tae': { level: 'Advanced', cost: 'Paid exam; price varies by accredited local provider.', note: 'Designing and maintaining test automation solutions (version 2.0). CTFL is required first.' },
  'iiba-ccba': { level: 'Advanced', cost: 'Paid, with a discount for IIBA members; check the price before applying.', note: 'The next level after ECBA. It requires 3,750 hours of business analysis work in the last 7 years.' },
  'pmi-capm': { level: 'Foundation', cost: 'Paid, with a lower price for PMI members; verify before registering.', note: 'Predictive and agile project management and business analysis basics. No experience needed, 23 hours of project management education are required, and the exam is available in Arabic.' },
  'scrum-psm-1': { level: 'Foundation', cost: 'US$200 per attempt according to Scrum.org when reviewed; no renewal needed.', note: 'Understanding Scrum and the Scrum Master role. Useful when working with agile teams. The exam is in English.' },
  'sap-certified-associate': { level: 'Associate', cost: 'Usually taken through an SAP Learning Hub subscription; check current options.', note: 'Pick the module that fits your work (for example finance, procurement or sales). SAP is common in large Saudi companies.' },
  'sce-accreditation': { level: 'Professional accreditation', cost: 'Registration fees depend on the professional grade; see the council page.', note: 'The Engineering Professions Practice Law requires professional accreditation to practise engineering in Saudi Arabia. For engineering graduates; conditions differ for Saudis and non-Saudis.' },
};

const englishTitles: Record<string, Pick<ProfessionalCertification, 'title' | 'provider'>> = {
  'sce-accreditation': { title: 'Saudi Council of Engineers professional accreditation', provider: 'Saudi Council of Engineers' },
};

export function professionalCertificationCopy(item: ProfessionalCertification, english: boolean): ProfessionalCertification {
  return english ? { ...item, ...englishCertificationDetails[item.id], ...englishTitles[item.id] } : item;
}

export function certificationsForCareer(careerId: string) {
  return professionalCertifications.filter(item => item.careerId === careerId);
}

export function certificationsByIds(ids: string[]) {
  const wanted = new Set(ids);
  return professionalCertifications.filter(item => wanted.has(item.id));
}
