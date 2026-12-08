import dataset from '../masarak_dataset.json';
import { jobPathById } from './job-paths';

// Used by the career-path screens only. Each job title asks for concrete skills
// that appear in job ads (languages, tools, platforms), instead of the general
// competency names of the skills framework. Based on Saudi job ads (Riyadh,
// Jeddah, Dammam, Khobar) on Workable, GulfTalent, Bayt and Sabbar, checked in
// December 2026, and on the Stack Overflow Developer Survey 2025.
// "Alternatives" in a label (Java or C#) mean one of them is enough.

export type MarketResourceAccess = 'free' | 'paid' | 'freemium';
export type MarketResource = { title: string; provider: string; url: string; access: MarketResourceAccess };
export type MarketSkill = {
  id: string;
  ar: string;
  en: string;
  // Names that count as this skill when they appear in an approved CV (skills or project technologies).
  aliases: string[];
  // Estimated learning hours from basics to job-ready use.
  hours: number;
  // Skills-framework competency used by "My plan" and learning progress.
  plan: string;
  // A general competency (not a tool), so the matching framework skill also counts.
  concept?: boolean;
  resources: MarketResource[];
};

const free = (title: string, provider: string, url: string): MarketResource => ({ title, provider, url, access: 'free' });
const paid = (title: string, provider: string, url: string): MarketResource => ({ title, provider, url, access: 'paid' });
const freemium = (title: string, provider: string, url: string): MarketResource => ({ title, provider, url, access: 'freemium' });

const R = {
  py4e: free('Python for Everybody', 'py4e.com', 'https://www.py4e.com/'),
  py4eCoursera: freemium('Python for Everybody Specialization', 'University of Michigan · Coursera', 'https://www.coursera.org/specializations/python'),
  pythonDocs: free('The Python Tutorial', 'Python.org', 'https://docs.python.org/3/tutorial/'),
  devJava: free('Learn Java', 'dev.java (Oracle)', 'https://dev.java/learn/'),
  csharp: free('C# documentation and tutorials', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/dotnet/csharp/'),
  oop: free('Object-oriented programming in C#', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/tutorials/oop'),
  designArch: freemium('Software Design and Architecture', 'University of Alberta · Coursera', 'https://www.coursera.org/specializations/software-design-architecture'),
  algorithms: freemium('Algorithms, Part I', 'Princeton University · Coursera', 'https://www.coursera.org/learn/algorithms-part1'),
  jsInfo: free('The Modern JavaScript Tutorial', 'javascript.info', 'https://javascript.info/'),
  metaFront: freemium('Meta Front-End Developer Professional Certificate', 'Meta · Coursera', 'https://www.coursera.org/professional-certificates/meta-front-end-developer'),
  metaBack: freemium('Meta Back-End Developer Professional Certificate', 'Meta · Coursera', 'https://www.coursera.org/professional-certificates/meta-back-end-developer'),
  tsHandbook: free('The TypeScript Handbook', 'typescriptlang.org', 'https://www.typescriptlang.org/docs/handbook/intro.html'),
  mdn: free('Learn web development (HTML and CSS)', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Learn_web_development'),
  react: free('Learn React', 'react.dev', 'https://react.dev/learn'),
  responsive: free('Learn Responsive Design', 'web.dev (Google)', 'https://web.dev/learn/design'),
  accessibility: free('Learn Accessibility', 'web.dev (Google)', 'https://web.dev/learn/accessibility'),
  figma: free('Figma Help Center', 'Figma', 'https://help.figma.com/'),
  spring: free('Building an Application with Spring Boot', 'spring.io', 'https://spring.io/guides/gs/spring-boot'),
  aspnet: free('Create a web API with ASP.NET Core', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/aspnet/core/tutorials/first-web-api'),
  apiDesign: free('Web API design best practices', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design'),
  postman: free('Get started in Postman', 'Postman', 'https://learning.postman.com/docs/introduction/overview/'),
  gitBook: free('Pro Git (book)', 'git-scm.com', 'https://git-scm.com/book/en/v2'),
  githubSkills: free('Introduction to GitHub', 'GitHub Skills', 'https://github.com/skills/introduction-to-github'),
  pytest: free('Get started with pytest', 'pytest', 'https://docs.pytest.org/en/stable/getting-started.html'),
  junit: free('JUnit User Guide', 'JUnit', 'https://junit.org/junit5/docs/current/user-guide/'),
  testingCoursera: freemium('Introduction to Software Testing', 'University of Minnesota · Coursera', 'https://www.coursera.org/learn/introduction-software-testing'),
  sqlbolt: free('SQLBolt interactive lessons', 'SQLBolt', 'https://sqlbolt.com/'),
  pgTutorial: free('PostgreSQL Tutorial', 'PostgreSQL', 'https://www.postgresql.org/docs/current/tutorial.html'),
  pgAdmin: free('PostgreSQL Server Administration', 'PostgreSQL', 'https://www.postgresql.org/docs/current/admin.html'),
  pgBackup: free('Backup and Restore', 'PostgreSQL', 'https://www.postgresql.org/docs/current/backup.html'),
  indexLuke: free('Use The Index, Luke (SQL performance)', 'use-the-index-luke.com', 'https://use-the-index-luke.com/'),
  mongo: free('MongoDB University', 'MongoDB', 'https://learn.mongodb.com/'),
  docker: free('Docker: Get started', 'Docker Docs', 'https://docs.docker.com/get-started/'),
  k8s: free('Learn Kubernetes Basics', 'kubernetes.io', 'https://kubernetes.io/docs/tutorials/kubernetes-basics/'),
  ghActions: free('GitHub Actions documentation', 'GitHub Docs', 'https://docs.github.com/en/actions'),
  devopsMs: free('DevOps foundations: core principles and practices', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/paths/devops-foundations-core-principles-practices/'),
  terraform: free('Terraform tutorials', 'HashiCorp Developer', 'https://developer.hashicorp.com/terraform/tutorials'),
  lfs101: free('Introduction to Linux (LFS101)', 'Linux Foundation', 'https://training.linuxfoundation.org/training/introduction-to-linux/'),
  ps101: free('PowerShell 101', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/powershell/scripting/learn/ps101/00-introduction'),
  awsSkillBuilder: free('AWS Skill Builder', 'Amazon Web Services', 'https://skillbuilder.aws/'),
  awsCcp: paid('AWS Certified Cloud Practitioner', 'Amazon Web Services', 'https://aws.amazon.com/certification/certified-cloud-practitioner/'),
  az900: freemium('Azure Fundamentals (AZ-900)', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/'),
  prometheus: free('Prometheus: Getting started', 'Prometheus', 'https://prometheus.io/docs/prometheus/latest/getting_started/'),
  grafana: free('Grafana tutorials', 'Grafana Labs', 'https://grafana.com/tutorials/'),
  ciscoBasics: free('Networking Basics', 'Cisco Networking Academy', 'https://www.netacad.com/courses/networking-basics'),
  packetTracer: free('Cisco Packet Tracer', 'Cisco Networking Academy', 'https://www.netacad.com/cisco-packet-tracer'),
  ccna: paid('CCNA certification', 'Cisco', 'https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html'),
  networkPlus: paid('CompTIA Network+', 'CompTIA', 'https://www.comptia.org/certifications/network'),
  fortinet: free('Fortinet Training Institute (NSE)', 'Fortinet', 'https://training.fortinet.com/'),
  adds: free('Active Directory Domain Services', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/paths/active-directory-domain-services/'),
  hyperv: free('Hyper-V virtualization in Windows Server', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/overview'),
  azureBackup: free('What is Azure Backup?', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/azure/backup/backup-overview'),
  ms900: freemium('Microsoft 365 Fundamentals (MS-900)', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/credentials/certifications/microsoft-365-fundamentals/'),
  googleIt: freemium('Google IT Support Professional Certificate', 'Google · Coursera', 'https://www.coursera.org/professional-certificates/google-it-support'),
  aPlus: paid('CompTIA A+', 'CompTIA', 'https://www.comptia.org/certifications/a'),
  ciscoCyber: free('Introduction to Cybersecurity', 'Cisco Networking Academy', 'https://www.netacad.com/courses/introduction-to-cybersecurity'),
  googleCyber: freemium('Google Cybersecurity Professional Certificate', 'Google · Coursera', 'https://www.coursera.org/professional-certificates/google-cybersecurity'),
  secPlus: paid('CompTIA Security+', 'CompTIA', 'https://www.comptia.org/certifications/security'),
  splunk: free('Splunk free training courses', 'Splunk', 'https://www.splunk.com/en_us/training/free-courses/overview.html'),
  msSecOps: free('Security Operations Analyst learning path', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/career-paths/security-operations-analyst'),
  thmSoc: paid('SOC Level 1 path', 'TryHackMe', 'https://tryhackme.com/path/outline/soclevel1'),
  mitre: free('MITRE ATT&CK resources', 'MITRE', 'https://attack.mitre.org/resources/'),
  wireshark: free("Wireshark User's Guide", 'Wireshark', 'https://www.wireshark.org/docs/wsug_html_chunked/'),
  defender: free('Microsoft Defender for Endpoint documentation', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/defender-endpoint/'),
  nist61: free('NIST SP 800-61 Rev. 3: Incident Response', 'NIST', 'https://csrc.nist.gov/pubs/sp/800/61/r3/final'),
  nist86: free('NIST SP 800-86: Forensics in Incident Response', 'NIST', 'https://csrc.nist.gov/pubs/sp/800/86/final'),
  nessus: free('Nessus Essentials (free scanner)', 'Tenable', 'https://www.tenable.com/products/nessus/nessus-essentials'),
  sc900: freemium('Security, Compliance, and Identity Fundamentals (SC-900)', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/credentials/certifications/security-compliance-and-identity-fundamentals/'),
  nmap: free('Nmap Network Scanning (book)', 'nmap.org', 'https://nmap.org/book/'),
  msfu: free('Metasploit Unleashed', 'OffSec', 'https://www.offsec.com/metasploit-unleashed/'),
  oscp: paid('PEN-200 (OSCP+)', 'OffSec', 'https://www.offsec.com/courses/pen-200/'),
  portswigger: free('Web Security Academy', 'PortSwigger', 'https://portswigger.net/web-security/learning-paths'),
  owasp: free('OWASP Top 10', 'OWASP', 'https://owasp.org/www-project-top-ten/'),
  autopsy: free('Autopsy training', 'Autopsy (Basis Technology)', 'https://www.autopsy.com/support/training/'),
  for500: paid('FOR500: Windows Forensic Analysis', 'SANS Institute', 'https://www.sans.org/cyber-security-courses/windows-forensic-analysis/'),
  volatility: free('Volatility 3 documentation', 'Volatility Foundation', 'https://volatility3.readthedocs.io/'),
  for610: paid('FOR610: Reverse-Engineering Malware', 'SANS Institute', 'https://www.sans.org/cyber-security-courses/reverse-engineering-malware-malware-analysis-tools-techniques/'),
  excel: free('Excel help and learning', 'Microsoft Support', 'https://support.microsoft.com/en-us/excel'),
  powerBi: free('Prepare data for analysis with Power BI', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/paths/prepare-data-power-bi/'),
  pl300: paid('Power BI Data Analyst Associate (PL-300)', 'Microsoft', 'https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/'),
  tableau: free('Tableau free training videos', 'Tableau', 'https://www.tableau.com/learn/training'),
  googleData: freemium('Google Data Analytics Professional Certificate', 'Google · Coursera', 'https://www.coursera.org/professional-certificates/google-data-analytics'),
  kagglePandas: free('Pandas', 'Kaggle Learn', 'https://www.kaggle.com/learn/pandas'),
  kaggleViz: free('Data Visualization', 'Kaggle Learn', 'https://www.kaggle.com/learn/data-visualization'),
  kaggleMl: free('Intro to Machine Learning', 'Kaggle Learn', 'https://www.kaggle.com/learn/intro-to-machine-learning'),
  khanStats: free('Statistics and probability', 'Khan Academy', 'https://www.khanacademy.org/math/statistics-probability'),
  khanLinear: free('Linear algebra', 'Khan Academy', 'https://www.khanacademy.org/math/linear-algebra'),
  msDataEng: free('Get started with data engineering on Azure', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/paths/get-started-data-engineering/'),
  fabricWarehouse: free('Implement a data warehouse with Microsoft Fabric', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/paths/work-with-data-warehouses-using-microsoft-fabric/'),
  msAnalytics: free('Get started with Microsoft data analytics', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/paths/data-analytics-microsoft/'),
  dbt: free('dbt Learn', 'dbt Labs', 'https://learn.getdbt.com/'),
  spark: free('Spark Quick Start', 'Apache Spark', 'https://spark.apache.org/docs/latest/quick-start.html'),
  airflow: free('Airflow tutorial: Fundamentals', 'Apache Airflow', 'https://airflow.apache.org/docs/apache-airflow/stable/tutorial/fundamentals.html'),
  mlCrash: free('Machine Learning Crash Course', 'Google for Developers', 'https://developers.google.com/machine-learning/crash-course'),
  mlSpec: freemium('Machine Learning Specialization', 'DeepLearning.AI and Stanford · Coursera', 'https://www.coursera.org/specializations/machine-learning-introduction'),
  pytorch: free('Learn the Basics', 'PyTorch', 'https://pytorch.org/tutorials/beginner/basics/intro.html'),
  dlSpec: freemium('Deep Learning Specialization', 'DeepLearning.AI · Coursera', 'https://www.coursera.org/specializations/deep-learning'),
  madeWithMl: free('Made With ML (MLOps)', 'Anyscale', 'https://madewithml.com/'),
  hfCourse: free('LLM Course', 'Hugging Face', 'https://huggingface.co/learn/llm-course'),
  dlaiShort: free('Short courses on LLMs and RAG', 'DeepLearning.AI', 'https://www.deeplearning.ai/short-courses/'),
  nlpSpec: freemium('Natural Language Processing Specialization', 'DeepLearning.AI · Coursera', 'https://www.coursera.org/specializations/natural-language-processing'),
  opencv: free('OpenCV tutorials', 'OpenCV', 'https://docs.opencv.org/4.x/d9/df8/tutorial_root.html'),
  yolo: free('Ultralytics YOLO docs', 'Ultralytics', 'https://docs.ultralytics.com/'),
  mathMl: freemium('Mathematics for Machine Learning', 'Imperial College London · Coursera', 'https://www.coursera.org/specializations/mathematics-machine-learning'),
  overleaf: free('Learn LaTeX', 'Overleaf', 'https://www.overleaf.com/learn'),
  rulesMl: free('Rules of Machine Learning', 'Google for Developers', 'https://developers.google.com/machine-learning/guides/rules-of-ml'),
  userStories: free('User stories with examples', 'Atlassian', 'https://www.atlassian.com/agile/project-management/user-stories'),
  baCoursera: freemium('Business Analysis: Process Modeling & Requirements Gathering', 'SkillUp · Coursera', 'https://www.coursera.org/learn/business-analysis-process-modeling-requirements-gathering'),
  ecba: paid('ECBA certification', 'IIBA', 'https://www.iiba.org/business-analysis-certifications/ecba/'),
  bpmn: free('BPMN: Business Process Model and Notation', 'Camunda', 'https://camunda.com/bpmn/'),
  jira: free('Get started with Jira', 'Atlassian', 'https://www.atlassian.com/software/jira/guides'),
  scrumGuide: free('The Scrum Guide', 'scrumguides.org', 'https://scrumguides.org/scrum-guide.html'),
  psm: paid('Professional Scrum Master I', 'Scrum.org', 'https://www.scrum.org/assessments/professional-scrum-master-i-certification'),
  sapLearning: free('SAP Learning', 'SAP', 'https://learning.sap.com/'),
  mb920: freemium('Dynamics 365 Fundamentals (ERP)', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/credentials/certifications/d365-fundamentals-finance-and-operations-apps-erp/'),
  istqb: paid('ISTQB Certified Tester Foundation Level (CTFL)', 'ISTQB', 'https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/'),
  playwright: free('Playwright: Getting started', 'Playwright', 'https://playwright.dev/docs/intro'),
  selenium: free('Selenium documentation', 'Selenium', 'https://www.selenium.dev/documentation/'),
  k6: free('Grafana k6 documentation', 'Grafana Labs', 'https://grafana.com/docs/k6/latest/'),
  flutter: free('Get started with Flutter', 'Flutter', 'https://docs.flutter.dev/get-started'),
  flutterState: free('State management in Flutter', 'Flutter', 'https://docs.flutter.dev/data-and-backend/state-mgmt/intro'),
  androidCompose: free('Android Basics with Compose', 'Android Developers', 'https://developer.android.com/courses/android-basics-compose/course'),
  androidArch: free('Guide to app architecture', 'Android Developers', 'https://developer.android.com/topic/architecture'),
  swiftui: free('SwiftUI tutorials', 'Apple Developer', 'https://developer.apple.com/tutorials/swiftui'),
  playConsole: free('Play Console Help', 'Google Play', 'https://support.google.com/googleplay/android-developer/'),
  firebase: free('Firebase documentation', 'Firebase', 'https://firebase.google.com/docs'),
  learnC: free('Learn C', 'learn-c.org', 'https://www.learn-c.org/'),
  learnCpp: free('Learn C++', 'learncpp.com', 'https://www.learncpp.com/'),
  embeddedCoursera: freemium('Introduction to Embedded Systems Software and Development Environments', 'University of Colorado Boulder · Coursera', 'https://www.coursera.org/learn/introduction-embedded-systems'),
  arduino: free('Arduino documentation', 'Arduino', 'https://docs.arduino.cc/learn/'),
  espIdf: free('ESP-IDF Get Started (ESP32)', 'Espressif', 'https://docs.espressif.com/projects/esp-idf/en/stable/esp32/get-started/index.html'),
  raspberry: free('Raspberry Pi documentation', 'Raspberry Pi', 'https://www.raspberrypi.com/documentation/'),
  freertos: free('FreeRTOS', 'FreeRTOS', 'https://www.freertos.org/'),
  gdb: free('GDB documentation', 'GNU Project', 'https://sourceware.org/gdb/documentation/'),
  hdlbits: free('HDLBits (Verilog practice)', 'HDLBits', 'https://hdlbits.01xz.net/wiki/Main_Page'),
  nand2tetris: free('Nand to Tetris', 'nand2tetris.org', 'https://www.nand2tetris.org/'),
  kicad: free('KiCad documentation', 'KiCad', 'https://docs.kicad.org/'),
  circuitsText: free('Electronics textbook', 'All About Circuits', 'https://www.allaboutcircuits.com/textbook/'),
  matlab: free('MATLAB Onramp', 'MathWorks', 'https://matlabacademy.mathworks.com/details/matlab-onramp/gettingstarted'),
  mqtt: free('MQTT: Getting started', 'mqtt.org', 'https://mqtt.org/getting-started/'),
  awsIot: free('What is AWS IoT?', 'AWS Documentation', 'https://docs.aws.amazon.com/iot/latest/developerguide/what-is-aws-iot.html'),
  owaspIot: free('OWASP Internet of Things Project', 'OWASP', 'https://owasp.org/www-project-internet-of-things/'),
};

const skills: MarketSkill[] = [
  // Programming
  { id: 'm-lang', ar: 'لغة برمجة (Java أو Python أو C#)', en: 'A programming language (Java, Python or C#)', aliases: ['java', 'python', 'python3', 'c#', 'csharp', 'c++', 'cpp', 'go', 'golang', 'kotlin', 'typescript', 'javascript', 'php', 'ruby'], hours: 45, plan: 'Programming', resources: [R.py4e, R.devJava, R.py4eCoursera] },
  { id: 'm-python', ar: 'Python', en: 'Python', aliases: ['python', 'python3'], hours: 40, plan: 'Programming', resources: [R.py4e, R.pythonDocs, R.py4eCoursera] },
  { id: 'm-javascript', ar: 'JavaScript', en: 'JavaScript', aliases: ['javascript', 'js', 'es6', 'ecmascript'], hours: 40, plan: 'Front-end technologies', resources: [R.jsInfo, R.metaFront] },
  { id: 'm-typescript', ar: 'TypeScript', en: 'TypeScript', aliases: ['typescript', 'ts'], hours: 15, plan: 'Front-end technologies', resources: [R.tsHandbook] },
  { id: 'm-html-css', ar: 'HTML وCSS', en: 'HTML and CSS', aliases: ['html', 'html5', 'css', 'css3', 'sass', 'scss', 'tailwind', 'tailwind css', 'bootstrap'], hours: 25, plan: 'Markup language usage', resources: [R.mdn, R.metaFront] },
  { id: 'm-oop', ar: 'البرمجة الكائنية (OOP)', en: 'Object-oriented programming (OOP)', aliases: ['oop', 'object oriented programming', 'object-oriented programming', 'design patterns', 'solid'], hours: 15, plan: 'Software design', concept: true, resources: [R.oop, R.designArch] },
  { id: 'm-dsa', ar: 'هياكل البيانات والخوارزميات', en: 'Data structures and algorithms', aliases: ['data structures', 'algorithms', 'data structures and algorithms', 'dsa', 'problem solving'], hours: 30, plan: 'Programming', resources: [R.algorithms] },
  { id: 'm-unit-testing', ar: 'اختبار الوحدات (JUnit أو pytest)', en: 'Unit testing (JUnit or pytest)', aliases: ['unit testing', 'unit tests', 'junit', 'pytest', 'jest', 'nunit', 'xunit', 'mocha', 'testng', 'tdd'], hours: 12, plan: 'Software testing', resources: [R.pytest, R.junit, R.testingCoursera] },
  { id: 'm-git', ar: 'Git وGitHub', en: 'Git and GitHub', aliases: ['git', 'github', 'gitlab', 'bitbucket', 'version control'], hours: 8, plan: 'Version control/source code management tools usage', resources: [R.githubSkills, R.gitBook] },
  { id: 'm-rest', ar: 'REST APIs', en: 'REST APIs', aliases: ['rest', 'rest api', 'rest apis', 'restful', 'restful api', 'restful apis', 'web api', 'apis', 'api', 'json'], hours: 12, plan: 'Developing APIs', resources: [R.apiDesign, R.postman] },
  { id: 'm-frontend-fw', ar: 'React أو Angular', en: 'React or Angular', aliases: ['react', 'react.js', 'reactjs', 'next.js', 'nextjs', 'angular', 'angularjs', 'vue', 'vue.js', 'vuejs'], hours: 35, plan: 'Front-end technologies', resources: [R.react, R.metaFront] },
  { id: 'm-backend-fw', ar: 'Spring Boot أو ASP.NET Core أو Node.js', en: 'Spring Boot, ASP.NET Core or Node.js', aliases: ['spring', 'spring boot', 'springboot', 'asp.net', 'asp.net core', '.net core', 'node.js', 'nodejs', 'express', 'express.js', 'nestjs', 'django', 'flask', 'fastapi', 'laravel'], hours: 40, plan: 'Backend design', resources: [R.spring, R.aspnet, R.metaBack] },
  { id: 'm-responsive', ar: 'التصميم المتجاوب وإمكانية الوصول', en: 'Responsive design and accessibility', aliases: ['responsive design', 'responsive web design', 'accessibility', 'a11y', 'wcag', 'flexbox', 'css grid'], hours: 10, plan: 'Quality assurance for websites', resources: [R.responsive, R.accessibility] },
  { id: 'm-figma', ar: 'قراءة التصاميم (Figma)', en: 'Working from designs (Figma)', aliases: ['figma', 'adobe xd', 'sketch', 'ui/ux', 'ui design'], hours: 6, plan: 'User interface assets design', resources: [R.figma] },
  // Mobile
  { id: 'm-mobile-fw', ar: 'Flutter أو Kotlin أو Swift', en: 'Flutter, Kotlin or Swift', aliases: ['flutter', 'dart', 'kotlin', 'android', 'jetpack compose', 'swift', 'swiftui', 'ios', 'react native', 'react-native', 'xamarin'], hours: 45, plan: 'Mobile application development', resources: [R.flutter, R.androidCompose, R.swiftui] },
  { id: 'm-mobile-arch', ar: 'إدارة الحالة وهيكلة التطبيق (MVVM)', en: 'State management and app architecture (MVVM)', aliases: ['mvvm', 'mvc', 'bloc', 'riverpod', 'provider', 'redux', 'clean architecture', 'state management'], hours: 12, plan: 'Mobile-based solution architecture', resources: [R.flutterState, R.androidArch] },
  { id: 'm-app-publish', ar: 'النشر على App Store وGoogle Play', en: 'Publishing to the App Store and Google Play', aliases: ['app store', 'google play', 'play console', 'testflight', 'app store connect'], hours: 6, plan: 'Mobile application development', resources: [R.playConsole] },
  { id: 'm-firebase', ar: 'Firebase', en: 'Firebase', aliases: ['firebase', 'firestore', 'supabase'], hours: 8, plan: 'Developing APIs', resources: [R.firebase] },
  // QA
  { id: 'm-manual-testing', ar: 'الاختبار اليدوي وكتابة حالات الاختبار', en: 'Manual testing and test cases', aliases: ['manual testing', 'test cases', 'test case design', 'test planning', 'regression testing', 'functional testing', 'istqb', 'software testing'], hours: 15, plan: 'Test case validation', concept: true, resources: [R.testingCoursera, R.istqb] },
  { id: 'm-test-automation', ar: 'أتمتة الاختبار (Selenium أو Playwright أو Cypress)', en: 'Test automation (Selenium, Playwright or Cypress)', aliases: ['selenium', 'playwright', 'cypress', 'appium', 'robot framework', 'webdriver', 'test automation', 'automation testing'], hours: 30, plan: 'Software testing', resources: [R.playwright, R.selenium] },
  { id: 'm-api-testing', ar: 'اختبار APIs (Postman)', en: 'API testing (Postman)', aliases: ['postman', 'rest assured', 'soapui', 'api testing', 'newman', 'karate'], hours: 10, plan: 'Software testing', resources: [R.postman] },
  { id: 'm-perf-testing', ar: 'اختبار الأداء (JMeter أو k6)', en: 'Performance testing (JMeter or k6)', aliases: ['jmeter', 'k6', 'gatling', 'load testing', 'performance testing'], hours: 10, plan: 'Software testing', resources: [R.k6] },
  // Data and databases
  { id: 'm-sql', ar: 'SQL', en: 'SQL', aliases: ['sql', 'mysql', 'postgresql', 'postgres', 'sql server', 'mssql', 't-sql', 'tsql', 'pl/sql', 'plsql', 'oracle sql', 'sqlite', 'mariadb'], hours: 25, plan: 'Database design', resources: [R.sqlbolt, R.pgTutorial] },
  { id: 'm-nosql', ar: 'قواعد NoSQL (MongoDB)', en: 'NoSQL databases (MongoDB)', aliases: ['mongodb', 'nosql', 'redis', 'cassandra', 'dynamodb', 'elasticsearch'], hours: 12, plan: 'Data management', resources: [R.mongo] },
  { id: 'm-data-model', ar: 'نمذجة البيانات (ERD)', en: 'Data modeling (ERD)', aliases: ['data modeling', 'data modelling', 'erd', 'er diagram', 'star schema', 'dimensional modeling', 'normalization'], hours: 12, plan: 'Database modelling', concept: true, resources: [R.pgTutorial, R.fabricWarehouse] },
  { id: 'm-db-admin', ar: 'إدارة قواعد البيانات (Oracle أو SQL Server أو PostgreSQL)', en: 'Database administration (Oracle, SQL Server or PostgreSQL)', aliases: ['dba', 'database administration', 'oracle', 'oracle database', 'sql server administration', 'postgresql administration'], hours: 30, plan: 'Database management and configuration', concept: true, resources: [R.pgAdmin] },
  { id: 'm-db-tuning', ar: 'ضبط أداء الاستعلامات والفهارس', en: 'Query performance and indexing', aliases: ['performance tuning', 'query optimization', 'indexing', 'execution plan', 'execution plans'], hours: 12, plan: 'Database management and configuration', resources: [R.indexLuke] },
  { id: 'm-excel', ar: 'Excel متقدم', en: 'Advanced Excel', aliases: ['excel', 'microsoft excel', 'advanced excel', 'pivot tables', 'pivot table', 'power query', 'vlookup', 'xlookup', 'google sheets'], hours: 15, plan: 'Data cleaning', resources: [R.excel, R.googleData] },
  { id: 'm-bi-tool', ar: 'Power BI أو Tableau', en: 'Power BI or Tableau', aliases: ['power bi', 'powerbi', 'tableau', 'looker', 'looker studio', 'qlik', 'metabase', 'dax'], hours: 25, plan: 'Data visualisation and storyboarding', resources: [R.powerBi, R.tableau, R.pl300] },
  { id: 'm-pandas', ar: 'تحليل البيانات بـ Python (pandas)', en: 'Data analysis in Python (pandas)', aliases: ['pandas', 'numpy', 'jupyter', 'jupyter notebook'], hours: 25, plan: 'Data preparation', resources: [R.kagglePandas] },
  { id: 'm-statistics', ar: 'الإحصاء التطبيقي', en: 'Applied statistics', aliases: ['statistics', 'statistical analysis', 'hypothesis testing', 'a/b testing', 'regression', 'probability', 'spss', 'r'], hours: 25, plan: 'Statistical analysis', concept: true, resources: [R.khanStats] },
  { id: 'm-storytelling', ar: 'عرض النتائج ولوحات المؤشرات', en: 'Presenting insights and dashboards', aliases: ['data storytelling', 'dashboards', 'dashboard', 'reporting', 'kpi', 'kpis'], hours: 8, plan: 'Data visualisation and storyboarding', concept: true, resources: [R.kaggleViz, R.googleData] },
  { id: 'm-etl', ar: 'ETL وتجهيز البيانات', en: 'ETL and data pipelines', aliases: ['etl', 'elt', 'data pipelines', 'data pipeline', 'ssis', 'informatica', 'talend', 'dbt'], hours: 20, plan: 'Data integration and interoperability', concept: true, resources: [R.msDataEng, R.dbt] },
  { id: 'm-spark', ar: 'Apache Spark', en: 'Apache Spark', aliases: ['spark', 'pyspark', 'apache spark', 'databricks'], hours: 20, plan: 'Data engineering', resources: [R.spark] },
  { id: 'm-airflow', ar: 'جدولة البيانات (Airflow)', en: 'Workflow orchestration (Airflow)', aliases: ['airflow', 'apache airflow', 'prefect', 'dagster'], hours: 12, plan: 'Data engineering', resources: [R.airflow] },
  { id: 'm-dwh', ar: 'مستودعات البيانات (BigQuery أو Snowflake أو Fabric)', en: 'Data warehouses (BigQuery, Snowflake or Fabric)', aliases: ['data warehouse', 'data warehousing', 'bigquery', 'snowflake', 'redshift', 'synapse', 'microsoft fabric', 'lakehouse'], hours: 15, plan: 'Data warehousing', concept: true, resources: [R.fabricWarehouse, R.msAnalytics] },
  // AI
  { id: 'm-ml', ar: 'تعلم الآلة (scikit-learn)', en: 'Machine learning (scikit-learn)', aliases: ['machine learning', 'scikit-learn', 'sklearn', 'xgboost', 'lightgbm'], hours: 35, plan: 'Machine Learning (ML)', concept: true, resources: [R.mlCrash, R.kaggleMl, R.mlSpec] },
  { id: 'm-dl', ar: 'التعلم العميق (PyTorch أو TensorFlow)', en: 'Deep learning (PyTorch or TensorFlow)', aliases: ['pytorch', 'tensorflow', 'keras', 'deep learning'], hours: 35, plan: 'Machine learning frameworks application', resources: [R.pytorch, R.dlSpec] },
  { id: 'm-mlops', ar: 'نشر النماذج وMLOps', en: 'Model deployment and MLOps', aliases: ['mlops', 'mlflow', 'model deployment', 'fastapi', 'bentoml', 'vertex ai', 'sagemaker', 'kubeflow'], hours: 20, plan: 'Model lifecycles deployment management', resources: [R.madeWithMl] },
  { id: 'm-llm', ar: 'نماذج اللغة الكبيرة وRAG', en: 'LLMs and RAG', aliases: ['llm', 'llms', 'rag', 'langchain', 'langgraph', 'llamaindex', 'prompt engineering', 'generative ai', 'genai', 'vector database', 'fine-tuning', 'lora'], hours: 25, plan: 'Natural language processing model development', resources: [R.hfCourse, R.dlaiShort] },
  { id: 'm-nlp', ar: 'معالجة اللغة الطبيعية (Hugging Face)', en: 'Natural language processing (Hugging Face)', aliases: ['nlp', 'natural language processing', 'hugging face', 'huggingface', 'transformers', 'bert', 'spacy', 'nltk'], hours: 25, plan: 'Natural language Processing (NLP)', concept: true, resources: [R.hfCourse, R.nlpSpec] },
  { id: 'm-cv', ar: 'رؤية الحاسب (OpenCV وYOLO)', en: 'Computer vision (OpenCV and YOLO)', aliases: ['opencv', 'computer vision', 'yolo', 'image processing', 'object detection'], hours: 25, plan: 'Computer vision technology', concept: true, resources: [R.opencv, R.yolo] },
  { id: 'm-math-ml', ar: 'الرياضيات لتعلم الآلة', en: 'Mathematics for machine learning', aliases: ['linear algebra', 'calculus', 'mathematics'], hours: 20, plan: 'Data science principles', resources: [R.khanLinear, R.mathMl] },
  { id: 'm-research', ar: 'البحث العلمي والكتابة (LaTeX)', en: 'Research and scientific writing (LaTeX)', aliases: ['latex', 'research', 'scientific writing', 'literature review', 'overleaf'], hours: 15, plan: 'Research', concept: true, resources: [R.overleaf] },
  { id: 'm-experiments', ar: 'تصميم التجارب وتقييم النماذج', en: 'Experiment design and model evaluation', aliases: ['experiment design', 'experimentation', 'model evaluation', 'benchmarking', 'ablation'], hours: 10, plan: 'Knowledge of hypothesis forming and testing', concept: true, resources: [R.rulesMl] },
  // Infrastructure and cloud
  { id: 'm-linux', ar: 'Linux', en: 'Linux', aliases: ['linux', 'ubuntu', 'red hat', 'redhat', 'rhel', 'centos', 'debian', 'unix'], hours: 20, plan: 'Operating systems management', resources: [R.lfs101] },
  { id: 'm-scripting', ar: 'Bash أو PowerShell', en: 'Bash or PowerShell', aliases: ['bash', 'shell', 'shell scripting', 'powershell'], hours: 15, plan: 'Scripting and programming languages', resources: [R.lfs101, R.ps101] },
  { id: 'm-docker', ar: 'Docker', en: 'Docker', aliases: ['docker', 'containers', 'containerization', 'docker compose', 'podman'], hours: 12, plan: 'Release and deployment', resources: [R.docker] },
  { id: 'm-kubernetes', ar: 'Kubernetes', en: 'Kubernetes', aliases: ['kubernetes', 'k8s', 'openshift', 'helm', 'aks', 'eks', 'gke'], hours: 20, plan: 'Infrastructure deployment', resources: [R.k8s] },
  { id: 'm-cicd', ar: 'CI/CD (GitHub Actions أو Jenkins)', en: 'CI/CD (GitHub Actions or Jenkins)', aliases: ['ci/cd', 'cicd', 'jenkins', 'github actions', 'gitlab ci', 'azure devops', 'argo cd', 'argocd', 'continuous integration'], hours: 12, plan: 'Continuous integration and continuous deployment', resources: [R.ghActions, R.devopsMs] },
  { id: 'm-iac', ar: 'Terraform أو Ansible', en: 'Terraform or Ansible', aliases: ['terraform', 'ansible', 'infrastructure as code', 'iac', 'cloudformation', 'pulumi'], hours: 15, plan: 'Configuration management', resources: [R.terraform] },
  { id: 'm-cloud', ar: 'AWS أو Azure', en: 'AWS or Azure', aliases: ['aws', 'amazon web services', 'azure', 'microsoft azure', 'gcp', 'google cloud', 'oci', 'oracle cloud'], hours: 25, plan: 'Cloud computing', resources: [R.awsSkillBuilder, R.az900, R.awsCcp] },
  { id: 'm-monitoring', ar: 'المراقبة (Prometheus وGrafana)', en: 'Monitoring (Prometheus and Grafana)', aliases: ['prometheus', 'grafana', 'elk', 'elastic stack', 'datadog', 'zabbix', 'nagios', 'monitoring'], hours: 10, plan: 'Applications performance monitoring', resources: [R.prometheus, R.grafana] },
  { id: 'm-net-basics', ar: 'أساسيات الشبكات (TCP/IP وDNS)', en: 'Networking basics (TCP/IP and DNS)', aliases: ['tcp/ip', 'networking', 'dns', 'dhcp', 'subnetting', 'osi', 'network fundamentals', 'network+', 'comptia network+'], hours: 20, plan: 'Networking', concept: true, resources: [R.ciscoBasics, R.networkPlus] },
  { id: 'm-routing', ar: 'التوجيه والتحويل (Cisco)', en: 'Routing and switching (Cisco)', aliases: ['routing', 'switching', 'routing and switching', 'ospf', 'bgp', 'eigrp', 'vlan', 'vlans', 'stp', 'cisco', 'cisco ios', 'ccna', 'ccnp'], hours: 40, plan: 'Network configuration', resources: [R.packetTracer, R.ccna] },
  { id: 'm-firewalls', ar: 'الجدران النارية وVPN (FortiGate أو Palo Alto)', en: 'Firewalls and VPN (FortiGate or Palo Alto)', aliases: ['firewall', 'firewalls', 'fortigate', 'fortinet', 'palo alto', 'vpn', 'ipsec', 'check point', 'checkpoint', 'nse4'], hours: 20, plan: 'Network security', resources: [R.fortinet] },
  { id: 'm-wireless', ar: 'الشبكات اللاسلكية', en: 'Wireless networking', aliases: ['wireless', 'wlan', 'wi-fi', 'wifi', '802.11', 'aruba', 'meraki'], hours: 10, plan: 'Network support', resources: [R.ciscoBasics] },
  { id: 'm-windows-server', ar: 'Windows Server وActive Directory', en: 'Windows Server and Active Directory', aliases: ['windows server', 'active directory', 'group policy', 'gpo'], hours: 25, plan: 'System administration', resources: [R.adds] },
  { id: 'm-virtualization', ar: 'المحاكاة الافتراضية (VMware أو Hyper-V)', en: 'Virtualization (VMware or Hyper-V)', aliases: ['vmware', 'vsphere', 'esxi', 'hyper-v', 'virtualization', 'proxmox'], hours: 15, plan: 'Infrastructure deployment', resources: [R.hyperv] },
  { id: 'm-backup', ar: 'النسخ الاحتياطي والاستعادة', en: 'Backup and recovery', aliases: ['backup', 'backups', 'disaster recovery', 'veeam', 'backup and recovery'], hours: 8, plan: 'Business continuity', concept: true, resources: [R.azureBackup, R.pgBackup] },
  { id: 'm-m365', ar: 'Microsoft 365 وإدارة الحسابات', en: 'Microsoft 365 administration', aliases: ['microsoft 365', 'office 365', 'o365', 'exchange', 'intune', 'entra id', 'azure ad'], hours: 12, plan: 'Applications support and enhancement', resources: [R.ms900] },
  { id: 'm-desktop-support', ar: 'دعم الأجهزة وWindows', en: 'Desktop support and Windows', aliases: ['windows', 'windows 10', 'windows 11', 'troubleshooting', 'technical support', 'help desk', 'helpdesk', 'desktop support', 'comptia a+', 'a+'], hours: 20, plan: 'Hardware and software installations', resources: [R.googleIt, R.aPlus] },
  { id: 'm-itil', ar: 'ITIL وإدارة التذاكر', en: 'ITIL and ticketing', aliases: ['itil', 'servicenow', 'jira service management', 'ticketing', 'incident management'], hours: 10, plan: 'Incident management', concept: true, resources: [R.googleIt] },
  // Security
  { id: 'm-sec-basics', ar: 'أساسيات الأمن السيبراني (Security+)', en: 'Security fundamentals (Security+)', aliases: ['security+', 'comptia security+', 'cybersecurity', 'information security', 'network security'], hours: 25, plan: 'Cybersecurity fundamentals', concept: true, resources: [R.ciscoCyber, R.googleCyber, R.secPlus] },
  { id: 'm-siem', ar: 'SIEM (Splunk أو QRadar أو Sentinel)', en: 'SIEM (Splunk, QRadar or Sentinel)', aliases: ['siem', 'splunk', 'qradar', 'microsoft sentinel', 'sentinel', 'arcsight', 'wazuh', 'elastic security'], hours: 25, plan: 'Security Information and Event Management', resources: [R.splunk, R.msSecOps, R.thmSoc] },
  { id: 'm-mitre', ar: 'MITRE ATT&CK وتحليل التهديدات', en: 'MITRE ATT&CK and threat analysis', aliases: ['mitre', 'mitre att&ck', 'att&ck', 'threat intelligence', 'threat hunting', 'cyber kill chain'], hours: 10, plan: 'Cybersecurity analysis', resources: [R.mitre] },
  { id: 'm-traffic', ar: 'تحليل الحزم والسجلات (Wireshark)', en: 'Packet and log analysis (Wireshark)', aliases: ['wireshark', 'tcpdump', 'log analysis', 'packet analysis', 'pcap'], hours: 12, plan: 'Network analysis and reconstruction tools usage', resources: [R.wireshark] },
  { id: 'm-edr', ar: 'EDR (Defender أو CrowdStrike)', en: 'EDR (Defender or CrowdStrike)', aliases: ['edr', 'xdr', 'crowdstrike', 'microsoft defender', 'defender for endpoint', 'sentinelone', 'carbon black'], hours: 8, plan: 'Endpoint Detection and Response (EDR) Deployment', resources: [R.defender] },
  { id: 'm-ir', ar: 'الاستجابة للحوادث (NIST)', en: 'Incident response (NIST)', aliases: ['incident response', 'incident handling', 'dfir', 'playbooks', 'nist 800-61'], hours: 15, plan: 'Incident handling methodologies application', concept: true, resources: [R.nist61, R.thmSoc] },
  { id: 'm-vuln', ar: 'فحص الثغرات (Nessus أو Qualys)', en: 'Vulnerability scanning (Nessus or Qualys)', aliases: ['nessus', 'qualys', 'openvas', 'tenable', 'rapid7', 'vulnerability assessment', 'vulnerability scanning', 'vulnerability management'], hours: 10, plan: 'Vulnerability assessment and detection', concept: true, resources: [R.nessus] },
  { id: 'm-iam', ar: 'إدارة الهويات والصلاحيات (IAM)', en: 'Identity and access management (IAM)', aliases: ['iam', 'identity and access management', 'okta', 'sso', 'mfa', 'pam', 'cyberark', 'oauth', 'entra id'], hours: 12, plan: 'Identity and access management', concept: true, resources: [R.sc900] },
  { id: 'm-cloud-sec', ar: 'أمن السحابة', en: 'Cloud security', aliases: ['cloud security', 'aws security', 'azure security', 'cspm'], hours: 15, plan: 'Cloud security', concept: true, resources: [R.sc900, R.awsSkillBuilder] },
  { id: 'm-pentest-tools', ar: 'أدوات الاختبار (Kali وNmap وBurp Suite)', en: 'Testing tools (Kali, Nmap and Burp Suite)', aliases: ['kali', 'kali linux', 'nmap', 'burp', 'burp suite', 'metasploit', 'sqlmap', 'nikto', 'oscp', 'ejpt'], hours: 30, plan: 'Penetration testing', resources: [R.nmap, R.msfu, R.oscp] },
  { id: 'm-owasp', ar: 'OWASP Top 10 وثغرات الويب', en: 'OWASP Top 10 and web vulnerabilities', aliases: ['owasp', 'owasp top 10', 'xss', 'sql injection', 'csrf', 'web application security'], hours: 20, plan: 'Application vulnerability assessment', concept: true, resources: [R.portswigger, R.owasp] },
  { id: 'm-report', ar: 'كتابة التقارير الفنية', en: 'Technical report writing', aliases: ['report writing', 'technical writing', 'pentest report'], hours: 6, plan: 'Reporting and documentation', concept: true, resources: [R.nist61] },
  { id: 'm-forensic-tools', ar: 'أدوات الأدلة الرقمية (Autopsy أو FTK أو EnCase)', en: 'Forensic tools (Autopsy, FTK or EnCase)', aliases: ['autopsy', 'ftk', 'encase', 'x-ways', 'cellebrite', 'axiom', 'digital forensics'], hours: 25, plan: 'Forensic tool suites usage', resources: [R.autopsy, R.for500] },
  { id: 'm-memory', ar: 'تحليل الذاكرة (Volatility)', en: 'Memory forensics (Volatility)', aliases: ['volatility', 'memory forensics', 'memory analysis'], hours: 12, plan: 'Memory dumps analysis', resources: [R.volatility] },
  { id: 'm-win-artifacts', ar: 'آثار Windows وسجلات الأحداث', en: 'Windows artifacts and event logs', aliases: ['windows forensics', 'registry', 'event logs', 'windows event logs'], hours: 12, plan: 'Digital forensics', resources: [R.for500, R.autopsy] },
  { id: 'm-custody', ar: 'حفظ الأدلة وسلسلة الحيازة', en: 'Evidence handling and chain of custody', aliases: ['chain of custody', 'evidence handling', 'evidence collection'], hours: 6, plan: 'Electronic evidence collection and management', concept: true, resources: [R.nist86] },
  { id: 'm-malware', ar: 'تحليل البرمجيات الخبيثة الأساسي', en: 'Malware analysis basics', aliases: ['malware analysis', 'reverse engineering', 'ghidra', 'ida', 'yara'], hours: 20, plan: 'Malware analysis', concept: true, resources: [R.for610] },
  // Business analysis and ERP
  { id: 'm-requirements', ar: 'كتابة المتطلبات (BRD وUser Stories)', en: 'Writing requirements (BRD and user stories)', aliases: ['brd', 'frd', 'srs', 'user stories', 'requirements gathering', 'requirements elicitation', 'use cases', 'acceptance criteria'], hours: 15, plan: 'Requirements definition and management', concept: true, resources: [R.userStories, R.baCoursera, R.ecba] },
  { id: 'm-bpmn', ar: 'نمذجة العمليات (BPMN وVisio)', en: 'Process modeling (BPMN and Visio)', aliases: ['bpmn', 'process modeling', 'process mapping', 'visio', 'lucidchart', 'draw.io', 'uml'], hours: 12, plan: 'Business process re-engineering', concept: true, resources: [R.bpmn, R.baCoursera] },
  { id: 'm-jira', ar: 'Jira وConfluence', en: 'Jira and Confluence', aliases: ['jira', 'confluence', 'azure boards', 'trello'], hours: 6, plan: 'ICT project management', resources: [R.jira] },
  { id: 'm-agile', ar: 'Agile وScrum', en: 'Agile and Scrum', aliases: ['agile', 'scrum', 'kanban', 'safe', 'psm'], hours: 8, plan: 'ICT project management', resources: [R.scrumGuide, R.psm] },
  { id: 'm-uat', ar: 'اختبار القبول (UAT)', en: 'User acceptance testing (UAT)', aliases: ['uat', 'user acceptance testing', 'acceptance testing'], hours: 8, plan: 'Acceptance testing', concept: true, resources: [R.testingCoursera] },
  { id: 'm-stakeholders', ar: 'إدارة أصحاب المصلحة وورش العمل', en: 'Stakeholder management and workshops', aliases: ['stakeholder management', 'workshops', 'workshop facilitation'], hours: 6, plan: 'Stakeholder management', concept: true, resources: [R.baCoursera] },
  { id: 'm-erp', ar: 'نظام ERP (SAP أو Oracle أو Dynamics 365)', en: 'An ERP system (SAP, Oracle or Dynamics 365)', aliases: ['sap', 'sap s/4hana', 's/4hana', 'oracle erp', 'oracle fusion', 'dynamics 365', 'd365', 'odoo', 'netsuite', 'erp'], hours: 40, plan: 'Enterprise Resource Planning (ERP)', concept: true, resources: [R.sapLearning, R.mb920] },
  { id: 'm-biz-process', ar: 'دورات العمل (المالية والمشتريات والمخزون)', en: 'Business cycles (finance, procurement and inventory)', aliases: ['procurement', 'supply chain', 'procure to pay', 'order to cash', 'inventory management', 'accounting'], hours: 15, plan: 'Business requirements mapping', concept: true, resources: [R.sapLearning] },
  { id: 'm-migration', ar: 'ترحيل البيانات والتكامل', en: 'Data migration and integration', aliases: ['data migration', 'system integration', 'integration'], hours: 12, plan: 'Data integration and interoperability', concept: true, resources: [R.msDataEng] },
  // Embedded, hardware and IoT
  { id: 'm-c', ar: 'لغة C', en: 'C', aliases: ['c', 'c language', 'embedded c'], hours: 40, plan: 'Embedded systems programming', resources: [R.learnC, R.embeddedCoursera] },
  { id: 'm-cpp', ar: 'C++', en: 'C++', aliases: ['c++', 'cpp'], hours: 45, plan: 'Programming', resources: [R.learnCpp] },
  { id: 'm-mcu', ar: 'المتحكمات الدقيقة (ARM أو STM32 أو ESP32)', en: 'Microcontrollers (ARM, STM32 or ESP32)', aliases: ['microcontroller', 'microcontrollers', 'arm', 'arm cortex', 'stm32', 'esp32', 'avr', 'pic', 'arduino'], hours: 30, plan: 'Embedded systems design', resources: [R.espIdf, R.arduino, R.embeddedCoursera] },
  { id: 'm-rtos', ar: 'أنظمة الزمن الحقيقي (FreeRTOS)', en: 'Real-time OS (FreeRTOS)', aliases: ['rtos', 'freertos', 'zephyr', 'real-time operating system'], hours: 15, plan: 'Embedded software modules design', resources: [R.freertos] },
  { id: 'm-protocols', ar: 'بروتوكولات الاتصال (UART وI2C وSPI وCAN)', en: 'Communication protocols (UART, I2C, SPI and CAN)', aliases: ['uart', 'i2c', 'spi', 'can', 'can bus', 'modbus', 'usb'], hours: 12, plan: 'Embedded systems interface design', resources: [R.arduino] },
  { id: 'm-hw-debug', ar: 'أدوات التصحيح (JTAG وOscilloscope)', en: 'Debugging tools (JTAG and oscilloscope)', aliases: ['oscilloscope', 'jtag', 'logic analyzer', 'gdb', 'debugger', 'multimeter'], hours: 8, plan: 'Software debugging', resources: [R.gdb] },
  { id: 'm-hdl', ar: 'التصميم المنطقي (Verilog أو VHDL)', en: 'Digital design (Verilog or VHDL)', aliases: ['verilog', 'vhdl', 'systemverilog', 'fpga', 'digital logic', 'vivado', 'quartus'], hours: 35, plan: 'Electronic logic design', resources: [R.hdlbits, R.nand2tetris] },
  { id: 'm-pcb', ar: 'تصميم الدوائر المطبوعة (KiCad أو Altium)', en: 'PCB design (KiCad or Altium)', aliases: ['pcb', 'pcb design', 'altium', 'kicad', 'eagle', 'orcad'], hours: 25, plan: 'Electronic circuit boards design and integration', resources: [R.kicad] },
  { id: 'm-circuits', ar: 'تحليل الدوائر الإلكترونية', en: 'Electronic circuit analysis', aliases: ['circuit analysis', 'electronics', 'analog circuits', 'multisim', 'ltspice', 'spice'], hours: 25, plan: 'Hardware design', concept: true, resources: [R.circuitsText] },
  { id: 'm-matlab', ar: 'MATLAB والمحاكاة', en: 'MATLAB and simulation', aliases: ['matlab', 'simulink'], hours: 15, plan: 'Hardware design', resources: [R.matlab] },
  { id: 'm-iot-boards', ar: 'منصات IoT (ESP32 وRaspberry Pi)', en: 'IoT boards (ESP32 and Raspberry Pi)', aliases: ['raspberry pi', 'esp32', 'esp8266', 'arduino', 'iot'], hours: 20, plan: 'IoT solution development', concept: true, resources: [R.raspberry, R.espIdf] },
  { id: 'm-mqtt', ar: 'MQTT وبروتوكولات IoT', en: 'MQTT and IoT protocols', aliases: ['mqtt', 'coap', 'lorawan', 'zigbee', 'ble', 'bluetooth low energy'], hours: 10, plan: 'IoT devices and network design', resources: [R.mqtt] },
  { id: 'm-sensors', ar: 'الحساسات واكتساب البيانات', en: 'Sensors and data acquisition', aliases: ['sensors', 'data acquisition', 'adc', 'signal processing'], hours: 12, plan: 'Data acquisition system components', concept: true, resources: [R.arduino] },
  { id: 'm-iot-cloud', ar: 'سحابة IoT (AWS IoT أو Azure IoT)', en: 'IoT cloud (AWS IoT or Azure IoT)', aliases: ['aws iot', 'azure iot', 'iot hub', 'thingsboard', 'node-red'], hours: 10, plan: 'Cloud computing', resources: [R.awsIot] },
  { id: 'm-iot-sec', ar: 'أمن أجهزة IoT', en: 'IoT device security', aliases: ['iot security', 'device security'], hours: 8, plan: 'IoT security and governance', concept: true, resources: [R.owaspIot] },
];

type Template = { core: string[]; additional: string[] };
const templates: Record<string, Template> = {
  software: { core: ['m-lang', 'm-oop', 'm-dsa', 'm-sql', 'm-git', 'm-rest'], additional: ['m-unit-testing', 'm-docker', 'm-agile'] },
  web: { core: ['m-html-css', 'm-javascript', 'm-frontend-fw', 'm-backend-fw', 'm-sql', 'm-rest'], additional: ['m-git', 'm-typescript', 'm-docker'] },
  frontend: { core: ['m-html-css', 'm-javascript', 'm-typescript', 'm-frontend-fw', 'm-responsive', 'm-git'], additional: ['m-rest', 'm-figma', 'm-unit-testing'] },
  backend: { core: ['m-lang', 'm-backend-fw', 'm-rest', 'm-sql', 'm-git', 'm-docker'], additional: ['m-unit-testing', 'm-nosql', 'm-cicd'] },
  mobile: { core: ['m-mobile-fw', 'm-mobile-arch', 'm-rest', 'm-oop', 'm-git', 'm-app-publish'], additional: ['m-firebase', 'm-unit-testing', 'm-figma'] },
  qa: { core: ['m-manual-testing', 'm-test-automation', 'm-api-testing', 'm-sql', 'm-jira', 'm-agile'], additional: ['m-perf-testing', 'm-lang', 'm-git'] },
  business: { core: ['m-requirements', 'm-bpmn', 'm-jira', 'm-agile', 'm-uat', 'm-sql'], additional: ['m-excel', 'm-bi-tool', 'm-stakeholders'] },
  systems: { core: ['m-requirements', 'm-bpmn', 'm-sql', 'm-data-model', 'm-rest', 'm-uat'], additional: ['m-jira', 'm-agile', 'm-stakeholders'] },
  erp: { core: ['m-erp', 'm-biz-process', 'm-requirements', 'm-sql', 'm-migration', 'm-uat'], additional: ['m-excel', 'm-stakeholders', 'm-jira'] },
  database: { core: ['m-sql', 'm-db-admin', 'm-data-model', 'm-db-tuning', 'm-backup', 'm-scripting'], additional: ['m-nosql', 'm-cloud', 'm-dwh'] },
  bi: { core: ['m-sql', 'm-bi-tool', 'm-excel', 'm-data-model', 'm-etl', 'm-storytelling'], additional: ['m-python', 'm-dwh', 'm-statistics'] },
  support: { core: ['m-desktop-support', 'm-windows-server', 'm-m365', 'm-net-basics', 'm-itil', 'm-sec-basics'], additional: ['m-scripting', 'm-virtualization', 'm-backup'] },
  sysadmin: { core: ['m-windows-server', 'm-linux', 'm-scripting', 'm-virtualization', 'm-net-basics', 'm-backup'], additional: ['m-cloud', 'm-monitoring', 'm-itil'] },
  network: { core: ['m-net-basics', 'm-routing', 'm-firewalls', 'm-wireless', 'm-traffic', 'm-monitoring'], additional: ['m-python', 'm-cloud', 'm-itil'] },
  cloud: { core: ['m-cloud', 'm-linux', 'm-net-basics', 'm-iam', 'm-monitoring', 'm-scripting'], additional: ['m-docker', 'm-iac', 'm-backup'] },
  devops: { core: ['m-linux', 'm-docker', 'm-kubernetes', 'm-cicd', 'm-iac', 'm-cloud'], additional: ['m-scripting', 'm-monitoring', 'm-git'] },
  hardware: { core: ['m-circuits', 'm-hdl', 'm-pcb', 'm-c', 'm-mcu', 'm-hw-debug'], additional: ['m-matlab', 'm-protocols', 'm-cpp'] },
  embedded: { core: ['m-c', 'm-mcu', 'm-rtos', 'm-protocols', 'm-hw-debug', 'm-cpp'], additional: ['m-linux', 'm-git', 'm-circuits'] },
  iot: { core: ['m-iot-boards', 'm-c', 'm-python', 'm-mqtt', 'm-sensors', 'm-iot-sec'], additional: ['m-iot-cloud', 'm-net-basics', 'm-linux'] },
  cyber: { core: ['m-sec-basics', 'm-net-basics', 'm-siem', 'm-vuln', 'm-iam', 'm-linux'], additional: ['m-ir', 'm-python', 'm-cloud-sec'] },
  soc: { core: ['m-siem', 'm-sec-basics', 'm-net-basics', 'm-traffic', 'm-ir', 'm-mitre'], additional: ['m-edr', 'm-linux', 'm-python'] },
  securityEngineering: { core: ['m-firewalls', 'm-iam', 'm-cloud-sec', 'm-vuln', 'm-linux', 'm-net-basics'], additional: ['m-siem', 'm-python', 'm-iac'] },
  pentest: { core: ['m-pentest-tools', 'm-owasp', 'm-net-basics', 'm-linux', 'm-python', 'm-report'], additional: ['m-vuln', 'm-windows-server', 'm-scripting'] },
  incident: { core: ['m-ir', 'm-siem', 'm-edr', 'm-traffic', 'm-memory', 'm-malware'], additional: ['m-mitre', 'm-forensic-tools', 'm-python'] },
  forensics: { core: ['m-forensic-tools', 'm-win-artifacts', 'm-memory', 'm-custody', 'm-traffic', 'm-linux'], additional: ['m-malware', 'm-python', 'm-ir'] },
  ai: { core: ['m-python', 'm-ml', 'm-dl', 'm-sql', 'm-mlops', 'm-math-ml'], additional: ['m-llm', 'm-docker', 'm-git'] },
  nlp: { core: ['m-python', 'm-nlp', 'm-llm', 'm-dl', 'm-ml', 'm-mlops'], additional: ['m-sql', 'm-docker', 'm-math-ml'] },
  vision: { core: ['m-python', 'm-cv', 'm-dl', 'm-ml', 'm-math-ml', 'm-mlops'], additional: ['m-cpp', 'm-docker', 'm-git'] },
  research: { core: ['m-python', 'm-ml', 'm-dl', 'm-statistics', 'm-math-ml', 'm-research'], additional: ['m-experiments', 'm-git', 'm-llm'] },
  dataAnalyst: { core: ['m-sql', 'm-excel', 'm-bi-tool', 'm-pandas', 'm-statistics', 'm-storytelling'], additional: ['m-data-model', 'm-dwh', 'm-etl'] },
  dataScience: { core: ['m-python', 'm-pandas', 'm-sql', 'm-statistics', 'm-ml', 'm-math-ml'], additional: ['m-dl', 'm-bi-tool', 'm-mlops'] },
  dataEngineering: { core: ['m-python', 'm-sql', 'm-etl', 'm-spark', 'm-airflow', 'm-dwh'], additional: ['m-cloud', 'm-docker', 'm-nosql'] },
  dataviz: { core: ['m-bi-tool', 'm-sql', 'm-excel', 'm-storytelling', 'm-data-model', 'm-etl'], additional: ['m-python', 'm-statistics', 'm-figma'] },
};

// Same title-to-template map as the requirements file, kept here so that file stays unchanged.
const titleTemplate: Record<string, string> = {
  'Software Developer': 'software', 'Software Engineer': 'software', 'Web Developer': 'web', 'Full-Stack Developer': 'web', 'Back-End Developer': 'backend', 'Mobile Application Developer': 'mobile', 'Front-End Developer': 'frontend', 'Mobile Developer': 'mobile', 'QA Engineer': 'qa', 'Software Test Engineer': 'qa',
  'Systems Analyst': 'systems', 'Business Analyst': 'business', 'Business Systems Analyst': 'business', 'ERP Specialist': 'erp', 'IT Project Coordinator': 'business', 'Database Specialist': 'database', 'Business Intelligence (BI) Analyst': 'bi', 'BI Analyst': 'bi',
  'IT Specialist': 'support', 'IT Support Specialist': 'support', 'Systems Administrator': 'sysadmin', 'Network Administrator': 'network', 'IT Operations Specialist': 'sysadmin', 'Cloud Support Specialist': 'cloud', 'IT Infrastructure Specialist': 'sysadmin', 'DevOps Engineer': 'devops', 'Systems Engineer': 'sysadmin', 'Network Engineer': 'network',
  'Computer Engineer': 'hardware', 'Hardware Engineer': 'hardware', 'Embedded Systems Engineer': 'embedded', 'IoT Engineer': 'iot', 'Firmware Engineer': 'embedded',
  'Cybersecurity Analyst': 'cyber', 'SOC Analyst': 'soc', 'Security Engineer': 'securityEngineering', 'Penetration Tester': 'pentest', 'Information Security Analyst': 'cyber', 'Incident Response Analyst': 'incident', 'Digital Forensics Analyst': 'forensics',
  'AI Engineer': 'ai', 'Machine Learning Engineer': 'ai', 'NLP Engineer': 'nlp', 'Computer Vision Engineer': 'vision', 'AI Developer': 'ai', 'Generative AI Engineer': 'nlp', 'AI Research Assistant': 'research',
  'Data Analyst': 'dataAnalyst', 'Data Scientist': 'dataScience', 'Data Engineer': 'dataEngineering', 'Data Visualization Specialist': 'dataviz', 'Junior Data Scientist': 'dataScience',
};
// Older saved goals can be a base career id instead of a job title.
const baseTemplate: Record<string, string> = { C01: 'software', C02: 'dataAnalyst', C03: 'dataScience', C04: 'ai', C05: 'cyber', C06: 'network', C07: 'dataEngineering', C08: 'sysadmin', C09: 'business' };

export const marketSkills = new Map(skills.map(skill => [skill.id, skill]));
const byEnglishName = new Map(skills.map(skill => [skill.en, skill]));
const ssfIdByName = new Map(dataset.skills.map(skill => [skill.name, skill.skill_id]));

// Catalogue problems, checked by the tests (an empty list means the catalogue is consistent).
export function marketCatalogProblems() {
  return [
    ...skills.filter(skill => !ssfIdByName.has(skill.plan)).map(skill => `Unknown plan skill for ${skill.id}: ${skill.plan}`),
    ...Object.entries(templates).flatMap(([name, template]) => [...template.core, ...template.additional].filter(id => !marketSkills.has(id)).map(id => `Unknown market skill ${id} in ${name}`)),
    ...Object.entries(titleTemplate).filter(([, name]) => !templates[name]).map(([title, name]) => `Unknown template ${name} for ${title}`),
  ];
}

export function marketSkillByName(name: string) { return byEnglishName.get(name) ?? null; }
export function planSkillId(skill: MarketSkill) { return ssfIdByName.get(skill.plan) ?? ''; }

export function marketTemplateFor(careerId: string | null | undefined) {
  if (!careerId) return null;
  const path = jobPathById(careerId);
  const name = path ? titleTemplate[path.title] : baseTemplate[careerId];
  const template = name ? templates[name] : null;
  if (!template) return null;
  return { name, core: template.core.map(id => marketSkills.get(id)!), additional: template.additional.map(id => marketSkills.get(id)!) };
}
