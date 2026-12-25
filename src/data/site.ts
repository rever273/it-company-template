/** Every fact on the site lives here. Company, people and clients are fictional. */

export const site = {
  name: 'Nullarc',
  legalName: 'Nullarc Systems Pty Ltd',
  tagline: 'Software for work that cannot stop',
  description:
    'Nullarc is a fictional Australian software company. It builds its own products and engineers platforms for major contractors.',
  keywords: [
    'software development',
    'custom software',
    'cloud platforms',
    'mobile apps',
    'systems integration',
    'Australia',
    'website template',
  ],
  locale: 'en_AU',
  founded: 2011,
  // Numbers from the ranges ACMA reserves for fiction.
  phone: { label: '(02) 5550 0142', href: 'tel:+61255500142' },
  email: { label: 'hello@nullarc.example', href: 'mailto:hello@nullarc.example' },
  address: {
    street: 'Level 9, 210 Example Street',
    city: 'Sydney',
    state: 'NSW',
    postcode: '2000',
    country: 'Australia',
  },
  hours: 'Monday to Friday, 8:30 am to 5:30 pm Sydney time',
  mapEmbed: 'https://www.google.com/maps?q=Australia&ll=-26.5,134.5&z=4&output=embed',
  mapLink: 'https://www.google.com/maps/place/Australia/',
  developer: { name: 'rever273', href: 'https://github.com/rever273' },
} as const;

export const nav = [
  { label: 'Services', href: '/services/' },
  { label: 'Work', href: '/work/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
] as const;

export const offices = [
  { city: 'Sydney', role: 'Head office', lat: -33.87, lon: 151.21, people: 84, tz: 'Australia/Sydney' },
  { city: 'Melbourne', role: 'Product team', lat: -37.81, lon: 144.96, people: 52, tz: 'Australia/Melbourne' },
  { city: 'Brisbane', role: 'Field systems', lat: -27.47, lon: 153.03, people: 31, tz: 'Australia/Brisbane' },
  { city: 'Perth', role: 'Operations support', lat: -31.95, lon: 115.86, people: 27, tz: 'Australia/Perth' },
] as const;

export interface Service {
  slug: string;
  title: string;
  summary: string;
  detail: string;
  includes: string[];
}

export const services: Service[] = [
  {
    slug: 'custom-software',
    title: 'Custom software',
    summary: 'Systems shaped around how your operation runs.',
    detail:
      'We map the work first, then build the system that carries it. Your team sees a working release every fortnight.',
    includes: ['Discovery and scoping', 'Domain modelling', 'Back-office systems', 'Legacy replacement'],
  },
  {
    slug: 'web-platforms',
    title: 'Web platforms',
    summary: 'Portals and applications that stay fast under load.',
    detail:
      'Customer portals, partner extranets and internal tools, built to load quickly on site-office internet.',
    includes: ['Customer portals', 'Design systems', 'Accessibility', 'Performance budgets'],
  },
  {
    slug: 'mobile-apps',
    title: 'Mobile apps',
    summary: 'iOS and Android apps that keep working offline.',
    detail:
      'Field crews lose signal. Our apps hold the full job on the device and sync when coverage returns.',
    includes: ['iOS and Android', 'Offline sync', 'Device management', 'Barcode and NFC'],
  },
  {
    slug: 'cloud-devops',
    title: 'Cloud and DevOps',
    summary: 'Infrastructure as code, hosted in Australia.',
    detail:
      'We design, migrate and run cloud environments in Australian regions, with every change reviewed and repeatable.',
    includes: ['Cloud migration', 'Infrastructure as code', 'Release pipelines', 'Cost control'],
  },
  {
    slug: 'data-analytics',
    title: 'Data and analytics',
    summary: 'One set of numbers the whole business trusts.',
    detail:
      'Pipelines, warehouses and dashboards that turn operational records into decisions people can defend.',
    includes: ['Data pipelines', 'Warehousing', 'Dashboards', 'Forecasting models'],
  },
  {
    slug: 'integration',
    title: 'Systems integration',
    summary: 'Old and new systems exchanging clean data.',
    detail:
      'We connect finance, assets, payroll and field systems, and make every message traceable from end to end.',
    includes: ['API design', 'Event streaming', 'ERP connectors', 'Message tracing'],
  },
  {
    slug: 'cyber-security',
    title: 'Cyber security',
    summary: 'Security work built into each release.',
    detail:
      'Threat modelling at design time, automated checks in the pipeline and tested recovery plans in production.',
    includes: ['Threat modelling', 'Code review', 'Identity and access', 'Recovery testing'],
  },
  {
    slug: 'support',
    title: 'Managed support',
    summary: 'Engineers who know the system answer the phone.',
    detail:
      'The people who built it keep it running, with agreed response times and a monthly report in plain English.',
    includes: ['24/7 on-call', 'Monitoring', 'Patch management', 'Service reporting'],
  },
];

export type PhotoKey =
  | 'office'
  | 'team'
  | 'port'
  | 'grid'
  | 'construction'
  | 'warehouse'
  | 'sydney'
  | 'outback';

export interface CaseStudy {
  slug: string;
  name: string;
  kind: 'Client' | 'Own product';
  sector: string;
  location: string;
  year: number;
  photo: PhotoKey;
  headline: string;
  summary: string;
  problem: string;
  approach: string;
  outcome: string;
  metrics: { value: number; suffix: string; label: string }[];
  stack: string[];
  /** Series for the case page chart: before and after launch, monthly. */
  series: { label: string; unit: string; points: number[]; launchIndex: number };
}

export const cases: CaseStudy[] = [
  {
    slug: 'portside',
    name: 'Portside',
    kind: 'Client',
    sector: 'Ports and logistics',
    location: 'Fremantle, WA',
    year: 2025,
    photo: 'port',
    headline: 'Yard scheduling that replans itself',
    summary: 'Live scheduling for a container terminal that moves 4,200 boxes a day.',
    problem:
      'Planners rebuilt the yard schedule by hand each time a vessel ran late, and trucks queued while they did it.',
    approach:
      'We modelled the yard as a stream of events and built a planner that reschedules within seconds of any change.',
    outcome: 'Trucks now spend less than half the time on site, and planners handle exceptions only.',
    metrics: [
      { value: 54, suffix: '%', label: 'shorter truck turnaround' },
      { value: 4200, suffix: '', label: 'containers planned a day' },
      { value: 9, suffix: ' s', label: 'to replan the yard' },
    ],
    stack: ['TypeScript', 'Go', 'PostgreSQL', 'Kafka'],
    series: {
      label: 'Average truck turnaround',
      unit: 'min',
      points: [71, 74, 70, 73, 69, 58, 47, 41, 37, 35, 33, 33],
      launchIndex: 5,
    },
  },
  {
    slug: 'gridline',
    name: 'Gridline',
    kind: 'Client',
    sector: 'Energy networks',
    location: 'Adelaide, SA',
    year: 2024,
    photo: 'grid',
    headline: 'Outages located before the phones ring',
    summary: 'Fault detection and crew dispatch across 19,000 km of network.',
    problem:
      'Operators learned about faults from customer calls, then rang depots one by one to find a free crew.',
    approach:
      'We joined meter, weather and crew data into one live picture and put dispatch one click from the fault.',
    outcome: 'Most faults are located automatically, and crews leave the depot with the right parts.',
    metrics: [
      { value: 38, suffix: '%', label: 'faster restoration' },
      { value: 19000, suffix: ' km', label: 'of network monitored' },
      { value: 82, suffix: '%', label: 'of faults found automatically' },
    ],
    stack: ['Rust', 'TimescaleDB', 'React', 'Terraform'],
    series: {
      label: 'Median restoration time',
      unit: 'min',
      points: [128, 131, 126, 134, 129, 127, 108, 96, 88, 84, 81, 79],
      launchIndex: 6,
    },
  },
  {
    slug: 'fieldnote',
    name: 'Fieldnote',
    kind: 'Client',
    sector: 'Civil construction',
    location: 'Brisbane, QLD',
    year: 2024,
    photo: 'construction',
    headline: 'Site inspections without the paperwork',
    summary: 'An offline inspection app used by 1,100 people on remote projects.',
    problem:
      'Inspection forms travelled on paper and reached the office days later, long after the work was covered over.',
    approach:
      'We built a tablet app that stores whole projects offline, guides each inspection and syncs photos in the background.',
    outcome: 'Defects reach the engineer the same day, and handover packs assemble themselves.',
    metrics: [
      { value: 6, suffix: ' h', label: 'saved per supervisor a week' },
      { value: 1100, suffix: '', label: 'people using it on site' },
      { value: 97, suffix: '%', label: 'of defects closed on time' },
    ],
    stack: ['Kotlin', 'Swift', 'SQLite', 'Azure'],
    series: {
      label: 'Days from inspection to office',
      unit: 'days',
      points: [6.2, 5.9, 6.4, 6.1, 3.2, 1.4, 0.8, 0.6, 0.5, 0.4, 0.4, 0.3],
      launchIndex: 4,
    },
  },
  {
    slug: 'relay',
    name: 'Relay',
    kind: 'Own product',
    sector: 'Integration',
    location: 'Built in Melbourne, VIC',
    year: 2023,
    photo: 'warehouse',
    headline: 'The integration engine we built for ourselves',
    summary: 'Our own message platform, now running inside 40 other businesses.',
    problem:
      'Each project needed the same plumbing between finance, stock and field systems, and we kept rebuilding it.',
    approach:
      'We turned that plumbing into a product with typed messages, replay and a trace for every record.',
    outcome: 'New integrations now take days, and support can follow any record from source to destination.',
    metrics: [
      { value: 31, suffix: 'm', label: 'messages a day' },
      { value: 40, suffix: '', label: 'businesses connected' },
      { value: 4, suffix: ' days', label: 'to a typical integration' },
    ],
    stack: ['Go', 'NATS', 'PostgreSQL', 'Kubernetes'],
    series: {
      label: 'Days to deliver an integration',
      unit: 'days',
      points: [34, 31, 35, 33, 22, 15, 11, 9, 7, 5, 4, 4],
      launchIndex: 4,
    },
  },
];

export const steps = [
  { title: 'Map', text: 'Two weeks on site with the people who do the work.', weeks: 2 },
  { title: 'Prove', text: 'A thin working slice against real data.', weeks: 4 },
  { title: 'Build', text: 'Fortnightly releases your team can use.', weeks: 16 },
  { title: 'Run', text: 'The same engineers stay on support.', weeks: 26 },
] as const;

export const companyStats = {
  people: 194,
  /** Delivery figures for the home page charts. */
  releasesPerMonth: [18, 22, 21, 27, 31, 30, 38, 44, 47, 52, 58, 63],
  uptime: 99.98,
  /** Share of engineering time, sums to 100. */
  split: [
    { label: 'Client platforms', value: 58 },
    { label: 'Own products', value: 27 },
    { label: 'Research', value: 15 },
  ],
  sectors: [
    { label: 'Energy', value: 31 },
    { label: 'Construction', value: 24 },
    { label: 'Logistics', value: 21 },
    { label: 'Government', value: 14 },
    { label: 'Finance', value: 10 },
  ],
} as const;

export const milestones = [
  { year: 2011, text: 'Three engineers open an office in Sydney.' },
  { year: 2015, text: 'First platform for a national contractor.' },
  { year: 2019, text: 'Brisbane and Perth teams start field systems work.' },
  { year: 2023, text: 'Relay becomes a product in its own right.' },
  { year: 2026, text: '194 people across four cities.' },
] as const;
