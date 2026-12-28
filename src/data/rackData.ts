export type BladeId = 'cinebook' | 'url-shortener' | 'message-broker' | 'certifications';

export type FailurePhase = 'idle' | 'fault' | 'recovered';

export interface FailureStep {
  phase: 'fault' | 'recovered';
  text: string;
}

export interface FailureScenario {
  title: string;
  steps: FailureStep[];
}

export interface BladeMetric {
  value: string;
  label: string;
}

export interface CaseStudySection {
  heading: string;
  body: string;
  tags?: string[];
  badge?: {
    label: string;
    tone: 'coral' | 'blue';
  };
}

export interface BladePart {
  id: string;
  name: string;
  role: string;
  detail: string;
}

export interface ProofMediaItem {
  id: string;
  /** Path relative to public/, e.g. "proof/cinebook/home.webp" */
  path: string;
  alt: string;
  caption: string;
  /** Show "Live" ONLY when kind === 'live' AND the project has a working demoUrl. */
  kind: 'live' | 'local' | 'test';
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  standing?: string;
  /** Optional relative path in public/proof/certifications/*.webp */
  imagePath?: string;
  imageAlt?: string;
  /** Leave undefined until a real verification or Drive URL is supplied. */
  verifyUrl?: string;
}

export interface BladeItem {
  id: BladeId;
  slot: number;
  code: string;
  title: string;
  shortLabel: string;
  keyFact: string;
  kind: 'project' | 'certifications';
  implemented: boolean;
  statusLabel: string;
  period?: {
    label: string;
    startMonth: number; // 0 = Mar 2026
    endMonth: number; // inclusive through Nov 2026 (8)
  };
  githubUrl?: string;
  demoUrl?: string;
  tags: string[];
  metrics: BladeMetric[];
  sections: CaseStudySection[];
  failureScenario?: FailureScenario;
  parts?: BladePart[];
  proofMedia?: ProofMediaItem[];
  certificates?: CertificateItem[];
}

export const PROFILE = {
  brand: 'The Rack',
  name: 'Rishi Raj',
  photoPath: 'profile/rishi-raj.webp',
  role: 'B.Tech CSE student at Lovely Professional University (2024–2028), focused on DevOps and backend engineering.',
  focusShort: 'DevOps & Backend Engineering',
  headlineParts: [
    'Kubernetes, AWS, Terraform & CI/CD',
    'Distributed Systems',
    'Java & Spring Boot',
    'AWS Certified CloudOps Engineer – Associate',
  ],
  email: 'rishiraj02989@gmail.com',
  githubUrl: 'https://github.com/RishiRaj0128',
  githubHandle: 'RishiRaj0128',
  linkedinUrl: 'https://linkedin.com/in/rishiraj28',
  linkedinLabel: 'linkedin.com/in/rishiraj28',
} as const;

export interface ContactLinkItem {
  id: 'email' | 'github' | 'linkedin';
  label: string;
  value: string;
  href: string;
  external: boolean;
}

// Single source of truth shared by the top contact pill, Contact card, and Quick Jump menu.
export const CONTACT_LINKS: readonly ContactLinkItem[] = [
  {
    id: 'email',
    label: 'Email',
    value: PROFILE.email,
    href: `mailto:${PROFILE.email}`,
    external: false,
  },
  {
    id: 'github',
    label: 'GitHub',
    value: `github.com/${PROFILE.githubHandle}`,
    href: PROFILE.githubUrl,
    external: true,
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    value: PROFILE.linkedinLabel,
    href: PROFILE.linkedinUrl,
    external: true,
  },
] as const;

export const BLADES: readonly BladeItem[] = [
  {
    id: 'cinebook',
    slot: 1,
    code: '01',
    title: 'CineBook',
    shortLabel: 'CineBook',
    keyFact: '77s pod recovery · 8 CI workflows',
    kind: 'project',
    implemented: true,
    statusLabel: 'Healthy',
    period: { label: 'Aug–Nov 2026', startMonth: 5, endMonth: 8 },
    githubUrl: 'https://github.com/RishiRaj0128/Cinebook-Movie-Booking-Platform_Rishi_Raj',
    demoUrl: 'https://cinebook.rishiraj01.online/',
    tags: ['React', 'Spring Boot', 'PostgreSQL', 'Redis', 'Kubernetes'],
    metrics: [
      { value: '8', label: 'GitHub Actions workflows' },
      { value: '13-check', label: 'Merge gate' },
      { value: '77s', label: 'Pod recovery' },
    ],
    sections: [
      {
        heading: 'What it is',
        body: 'A full-stack online movie booking platform.',
      },
      {
        heading: 'Built with',
        body: 'React, Spring Boot, PostgreSQL, Redis, and Kubernetes.',
        tags: ['React', 'Spring Boot', 'PostgreSQL', 'Redis', 'Kubernetes'],
      },
      {
        heading: 'How it was tested',
        body: '8 GitHub Actions workflows enforcing a 13-check merge gate.',
      },
      {
        heading: 'Result',
        body: '77s pod recovery.',
        badge: { label: 'Recovery metric', tone: 'coral' },
      },
    ],
    failureScenario: {
      title: 'Pod restart and recovery',
      steps: [
        { phase: 'fault', text: 'Pod stops responding and enters restart state.' },
        { phase: 'fault', text: 'Kubernetes marks the pod unavailable and starts a replacement.' },
        { phase: 'recovered', text: 'Replacement pod comes online and restores service.' },
        { phase: 'recovered', text: 'Scenario complete. Recorded result: 77s pod recovery.' },
      ],
    },
    parts: [
      {
        id: 'react',
        name: 'React',
        role: 'Front faceplate',
        detail: 'Frontend interface for the full-stack online movie booking platform.',
      },
      {
        id: 'spring-boot',
        name: 'Spring Boot',
        role: 'Compute module',
        detail: 'Java backend service powering CineBook.',
      },
      {
        id: 'postgresql',
        name: 'PostgreSQL',
        role: 'Primary storage caddy',
        detail: 'Relational database store used by CineBook.',
      },
      {
        id: 'redis',
        name: 'Redis',
        role: 'Cache caddy',
        detail: 'Redis layer paired with Spring Boot and PostgreSQL.',
      },
      {
        id: 'kubernetes',
        name: 'Kubernetes',
        role: 'Orchestration array',
        detail: 'Runs CineBook workloads with 77s recorded pod recovery.',
      },
      {
        id: 'github-actions',
        name: 'GitHub Actions',
        role: 'CI/CD heatsink bus',
        detail: '8 GitHub Actions workflows enforcing a 13-check merge gate.',
      },
    ],
    // Add real WebP screenshots under public/proof/cinebook/ — items missing on disk are hidden automatically.
    proofMedia: [],
  },
  {
    id: 'url-shortener',
    slot: 2,
    code: '02',
    title: 'URL Shortener',
    shortLabel: 'Shortener',
    keyFact: '100 RPS k6 load test · 145 tests',
    kind: 'project',
    implemented: true,
    statusLabel: 'Healthy',
    period: { label: 'Apr–Jul 2026', startMonth: 1, endMonth: 4 },
    githubUrl: 'https://github.com/RishiRaj0128/URL-Shortener-With-Click-Analytics',
    demoUrl: undefined,
    tags: ['Circuit breaker', 'Redis Streams', 'k6'],
    metrics: [
      { value: '100 RPS', label: 'k6 load test' },
      { value: '145', label: 'Tests' },
      { value: '5', label: 'Post-mortems' },
    ],
    sections: [
      {
        heading: 'What it is',
        body: 'A URL shortener with a circuit breaker and Redis Streams.',
      },
      {
        heading: 'Built with',
        body: 'Redis Streams and a circuit breaker.',
        tags: ['Circuit breaker', 'Redis Streams', 'k6'],
      },
      {
        heading: 'How it was tested',
        body: 'k6 load test at 100 RPS and 145 tests.',
      },
      {
        heading: 'Result',
        body: '5 post-mortems documented.',
      },
    ],
    failureScenario: {
      title: 'Redis outage with PostgreSQL fallback',
      steps: [
        { phase: 'fault', text: 'Redis becomes unavailable during redirect lookups.' },
        { phase: 'fault', text: 'Circuit breaker opens to bypass Redis.' },
        { phase: 'recovered', text: 'Redirects fall back to PostgreSQL.' },
        {
          phase: 'recovered',
          text: 'Scenario complete. Recorded checks: 100 RPS k6 load test, 145 tests.',
        },
      ],
    },
    parts: [
      {
        id: 'url-faceplate',
        name: 'Bay 02 Faceplate',
        role: 'Entry interface',
        detail: 'Brushed front access plate for the URL Shortener blade.',
      },
      {
        id: 'redis-streams',
        name: 'Redis Streams',
        role: 'Stream rails',
        detail: 'Three parallel stream lanes representing Redis Streams event handling.',
      },
      {
        id: 'circuit-breaker',
        name: 'Circuit Breaker',
        role: 'Switch module',
        detail: 'Opens when Redis is unavailable so redirects fall back to PostgreSQL.',
      },
      {
        id: 'load-bank',
        name: 'k6 Load Bank',
        role: 'Verification array',
        detail: 'k6 load test at 100 RPS, 145 tests, and 5 documented post-mortems.',
      },
    ],
    proofMedia: [],
  },
  {
    id: 'message-broker',
    slot: 3,
    code: '03',
    title: 'Message Broker',
    shortLabel: 'Broker',
    keyFact: '~530 ms failover · 0 message loss',
    kind: 'project',
    implemented: true,
    statusLabel: 'Healthy',
    period: { label: 'Mar–Jun 2026', startMonth: 0, endMonth: 3 },
    githubUrl: 'https://github.com/RishiRaj0128/Distributed-Message-Broker',
    demoUrl: undefined,
    tags: ['Java 21', 'Leader election'],
    metrics: [
      { value: '50', label: 'Simulated crash-recovery cycles' },
      { value: '0', label: 'Message loss' },
      { value: '~530 ms', label: 'Failover (2-node test)' },
    ],
    sections: [
      {
        heading: 'What it is',
        body: 'A message broker with leader election.',
      },
      {
        heading: 'Built with',
        body: 'Java 21 and centralized leader election.',
        tags: ['Java 21', 'Leader election'],
      },
      {
        heading: 'How it was tested',
        body: '50 simulated crash-recovery cycles.',
      },
      {
        heading: 'Result',
        body: 'Zero message loss. ~530 ms failover (2-node test, 500 ms heartbeat timeout; default is 1500 ms).',
        badge: { label: 'Failover metric', tone: 'coral' },
      },
    ],
    failureScenario: {
      title: 'Leader crash and ISR/LEO election',
      steps: [
        {
          phase: 'fault',
          text: 'Leader heartbeat expires; ClusterController marks the leader DEAD.',
        },
        {
          phase: 'fault',
          text: 'LeaderElector filters alive In-Sync Replica (ISR) followers excluding the dead leader.',
        },
        {
          phase: 'recovered',
          text: 'Candidate with the highest replicated log end offset (LEO) is promoted (tie-break: broker ID).',
        },
        {
          phase: 'recovered',
          text: 'MetadataService increments leader epoch, sets high watermark, and re-evaluates ISR. Recorded result: ~530 ms failover (2-node test, 500 ms heartbeat timeout; default is 1500 ms), 0 message loss across 50 simulated crash-recovery cycles.',
        },
      ],
    },
    parts: [
      {
        id: 'broker-faceplate',
        name: 'Bay 03 Faceplate',
        role: 'Entry interface',
        detail: 'Brushed front access plate for the Java 21 Message Broker blade.',
      },
      {
        id: 'cluster-controller',
        name: 'ClusterController',
        role: 'Replication bus',
        detail: 'Monitors heartbeats (1500 ms default timeout; 500 ms in the 2-node test) and triggers election.',
      },
      {
        id: 'leader-node',
        name: 'Leader Node',
        role: 'Active partition leader',
        detail: 'Elevated center node replaced during simulated leader failure (~530 ms failover in 2-node test).',
      },
      {
        id: 'isr-followers',
        name: 'ISR Followers',
        role: 'Replica nodes',
        detail: 'Alive In-Sync Replica candidates promoted by LeaderElector using highest log end offset (LEO).',
      },
      {
        id: 'metadata-service',
        name: 'MetadataService',
        role: 'Durable log sled',
        detail: 'Increments leader epoch and updates high watermark across 50 simulated crash-recovery cycles with 0 message loss.',
      },
    ],
    proofMedia: [],
  },
  {
    id: 'certifications',
    slot: 4,
    code: '04',
    title: 'Certifications',
    shortLabel: 'Certs',
    keyFact: 'AWS CloudOps · IIT KGP Elite (79%)',
    kind: 'certifications',
    implemented: true,
    statusLabel: 'Verified',
    tags: ['AWS', 'IIT Kharagpur'],
    metrics: [
      { value: '2', label: 'Certifications' },
      { value: 'Elite', label: 'IIT Kharagpur' },
      { value: '79%', label: 'Score' },
    ],
    sections: [
      {
        heading: 'Overview',
        body: 'Cloud operations and cloud computing certifications.',
      },
      {
        heading: 'AWS',
        body: 'AWS Certified CloudOps Engineer - Associate.',
      },
      {
        heading: 'IIT Kharagpur',
        body: 'IIT Kharagpur Cloud Computing.',
      },
      {
        heading: 'Result',
        body: 'Elite, 79%.',
      },
    ],
    parts: [
      {
        id: 'aws-cert',
        name: 'AWS CloudOps',
        role: 'Credential plaque',
        detail: 'AWS Certified CloudOps Engineer - Associate.',
      },
      {
        id: 'iit-cert',
        name: 'IIT Kharagpur',
        role: 'Credential plaque',
        detail: 'IIT Kharagpur Cloud Computing (Elite, 79%).',
      },
    ],
    certificates: [
      {
        id: 'aws-cloudops',
        title: 'AWS Certified CloudOps Engineer - Associate',
        issuer: 'AWS',
        imagePath: 'proof/certifications/aws-cloudops.webp',
        imageAlt: 'AWS Certified CloudOps Engineer - Associate certificate',
        verifyUrl: 'https://www.credly.com/badges/521917bc-511f-47f8-9841-3a5de0f1aede/linked_in_profile',
      },
      {
        id: 'iit-kgp-cloud',
        title: 'IIT Kharagpur Cloud Computing',
        issuer: 'IIT Kharagpur',
        standing: 'Elite, 79%',
        imagePath: 'proof/certifications/iit-kgp-cloud.webp',
        imageAlt: 'IIT Kharagpur Cloud Computing certificate (Elite, 79%)',
        verifyUrl: 'https://drive.google.com/file/d/10DfW-dDfaw3Ft7IpqO2n1MT8rNRRRf6J/view',
      },
    ],
  },
] as const;

export const RACK_PALETTE = {
  bg: '#EDF2FA',
  ink: '#14213D',
  blue: '#2447D8',
  paleBlue: '#C9D6F2',
  coral: '#E8457C',
  faceplate: '#EEF3FB',
  faceplateMuted: '#DDE6F6',
  railDark: '#0F1A30',
  slateMetal: '#263659',
} as const;
