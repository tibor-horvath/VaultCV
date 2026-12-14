import type { CvData, CvOpenSourceRepo } from '../types/cv'
import type { LocalizedCvData } from '../types/localization'
import type { Locale } from './i18n'

function getMockCvEn(): LocalizedCvData {
  return {
    locale: 'en',
    basics: {
      name: 'John Doe',
      headline: 'Full‑stack Developer · React · Azure',
      email: 'john.doe@example.com',
      mobile: '+49 1512 3456789',
      photoAlt: 'Profile photo',
      location: 'City, Country',
      summary:
        'This is mock data used for local development. Replace it by configuring CV_PROFILE_SLUG + storage settings in Azure Static Web Apps app settings (or api/local.settings.json locally).',
    },
    links: [
      { label: 'GitHub', url: 'https://github.com/your-handle' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/your-handle/' },
    ],
    credentials: [
      {
        issuer: 'microsoft',
        label: 'Microsoft Learn profile',
        url: 'https://learn.microsoft.com/',
        dateEarned: '2024-01',
      },
      {
        issuer: 'microsoft',
        label: 'Certification transcript',
        url: 'https://learn.microsoft.com/',
        dateEarned: '2024-03',
        dateExpires: '2026-03',
      },
      {
        issuer: 'aws',
        label: 'AWS Certified Developer – Associate',
        url: 'https://aws.amazon.com/certification/',
        dateEarned: '2023-06',
        dateExpires: '2026-06',
      },
      {
        issuer: 'google',
        label: 'Google Cloud Skills Boost profile',
        url: 'https://www.cloudskillsboost.google/',
      },
      {
        issuer: 'school',
        label: 'Example University - Data Engineering Certificate',
        url: 'https://example.edu/certificates/data-engineering',
        dateEarned: '2022-12',
      },
      {
        issuer: 'language',
        label: 'Cambridge English C1 Advanced (CAE)',
        url: 'https://www.cambridgeenglish.org/exams-and-tests/advanced/',
        dateEarned: '2020-09',
      },
    ],
    skills: ['React', 'TypeScript', 'Azure', 'Node.js', 'CI/CD'],
    languages: ['English (C1)', 'Czech (Native)'],
    experience: [
      {
        id: 'exp-example-co',
        company: 'Example Co.',
        links: [
          { label: 'website', url: 'https://example.com' },
          { label: 'linkedin', url: 'https://www.linkedin.com/company/example-co/' },
        ],
        location: 'Remote',
        roles: [
          {
            id: 'exp-example-co-senior',
            role: 'Senior Software Engineer',
            start: '2025',
            end: '2026',
            skills: ['React', 'TypeScript', 'Azure'],
            highlights: [
              'Built a token-gated CV SPA to keep personal data off the public web bundle.',
              'Shipped a modern UI system with accessible components and fast builds.',
            ],
          },
          {
            id: 'exp-example-co-engineer',
            role: 'Software Engineer',
            start: '2023',
            end: '2025',
            skills: ['C#', 'Azure', 'GitHub Actions'],
            highlights: [
              "Moved the team's services to Azure and set up their CI/CD pipelines.",
              'Mentored two junior developers through their first production releases.',
            ],
          },
        ],
      },
      {
        id: 'exp-contoso',
        company: 'Contoso',
        links: [
          { label: 'website', url: 'https://www.microsoft.com/' },
          { label: 'linkedin', url: 'https://www.linkedin.com/company/microsoft/' },
        ],
        location: 'City, Country',
        roles: [
          {
            id: 'exp-contoso-role',
            role: 'Full-stack Developer',
            start: '2021',
            end: '2023',
            skills: ['Node.js', 'React', 'AWS'],
            highlights: [
              'Delivered React + TypeScript features with a focus on performance and accessibility.',
              'Improved developer experience via tooling, CI, and reusable UI components.',
            ],
          },
        ],
      },
    ],
    projects: [
      {
        name: 'Private CV SPA',
        description: 'React SPA + Azure Functions API protected by a QR-carried token.',
        links: [
          { label: 'github', url: 'https://github.com/your-handle/cv' },
          { label: 'web', url: 'https://example.com' },
        ],
        tags: ['React', 'Azure', 'Functions'],
      },
    ],
    education: [
      {
        id: 'edu-example-uni-bsc',
        school: 'Example University',
        schoolUrl: 'https://example.edu/',
        degree: 'BSc',
        field: 'Computer Science',
        program: 'Software Engineering concentration',
        start: '2019',
        end: '2023',
        location: 'City, Country',
        gpa: '3.8/4.0',
        honors: 'summa cum laude',
      },
    ],
    hobbiesInterests: ['Photography', 'Trail running', 'Open source'],
    awards: [
      { title: 'Employee of the Year', issuer: 'Example Co.', year: '2024' },
      { title: 'Regional hackathon — 2nd place', year: '2023' },
    ],
  }
}

function getMockCvHu(): LocalizedCvData {
  return {
    locale: 'hu',
    basics: {
      name: 'John Doe',
      headline: 'Full-stack Fejlesztő · React · Azure',
      email: 'john.doe@example.com',
      mobile: '+36 20 123 4567',
      photoAlt: 'Profilkép',
      location: 'Város, Ország',
      summary:
        'Ez mock adat helyi fejlesztéshez. Cseréld le a CV_PROFILE_SLUG + storage beállításokkal az Azure Static Web Apps app settingsben (vagy lokálisan az api/local.settings.json-ben).',
    },
    links: [
      { label: 'GitHub', url: 'https://github.com/your-handle' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/your-handle/' },
    ],
    credentials: [
      {
        issuer: 'microsoft',
        label: 'Microsoft Learn profil',
        url: 'https://learn.microsoft.com/',
        dateEarned: '2024-01',
      },
      {
        issuer: 'microsoft',
        label: 'Tanúsítvány kivonat',
        url: 'https://learn.microsoft.com/',
        dateEarned: '2024-03',
        dateExpires: '2026-03',
      },
      {
        issuer: 'aws',
        label: 'AWS Certified Developer - Associate',
        url: 'https://aws.amazon.com/certification/',
        dateEarned: '2023-06',
        dateExpires: '2026-06',
      },
      {
        issuer: 'google',
        label: 'Google Cloud Skills Boost profil',
        url: 'https://www.cloudskillsboost.google/',
      },
      {
        issuer: 'school',
        label: 'Example University - Data Engineering tanúsítvány',
        url: 'https://example.edu/certificates/data-engineering',
        dateEarned: '2022-12',
      },
      {
        issuer: 'language',
        label: 'Cambridge English C1 Advanced (CAE)',
        url: 'https://www.cambridgeenglish.org/exams-and-tests/advanced/',
        dateEarned: '2020-09',
      },
    ],
    skills: ['React', 'TypeScript', 'Azure', 'Node.js', 'CI/CD'],
    languages: ['Angol (C1)', 'Magyar (Anyanyelvi)'],
    experience: [
      {
        id: 'exp-example-co',
        company: 'Example Co.',
        links: [
          { label: 'website', url: 'https://example.com' },
          { label: 'linkedin', url: 'https://www.linkedin.com/company/example-co/' },
        ],
        location: 'Remote',
        roles: [
          {
            id: 'exp-example-co-senior',
            role: 'Senior szoftvermérnök',
            start: '2025',
            end: '2026',
            skills: ['React', 'TypeScript', 'Azure'],
            highlights: [
              'Tokennel védett CV SPA-t építettem, hogy a személyes adatok ne kerüljenek nyilvános web bundle-be.',
              'Modern UI rendszert szállítottam akadálymentes komponensekkel és gyors builddel.',
            ],
          },
          {
            id: 'exp-example-co-engineer',
            role: 'Szoftvermérnök',
            start: '2023',
            end: '2025',
            skills: ['C#', 'Azure', 'GitHub Actions'],
            highlights: [
              'Azure-ra költöztettem a csapat szolgáltatásait, és felállítottam a CI/CD pipeline-okat.',
              'Két junior fejlesztőt mentoráltam az első éles kiadásukig.',
            ],
          },
        ],
      },
      {
        id: 'exp-contoso',
        company: 'Contoso',
        links: [
          { label: 'website', url: 'https://www.microsoft.com/' },
          { label: 'linkedin', url: 'https://www.linkedin.com/company/microsoft/' },
        ],
        location: 'Város, Ország',
        roles: [
          {
            id: 'exp-contoso-role',
            role: 'Full-stack Fejlesztő',
            start: '2021',
            end: '2023',
            skills: ['Node.js', 'React', 'AWS'],
            highlights: [
              'React + TypeScript funkciókat szállítottam teljesítmény és akadálymentesség fókuszban.',
              'Javítottam a fejlesztői élményt toolinggal, CI-vel és újrafelhasználható UI komponensekkel.',
            ],
          },
        ],
      },
    ],
    projects: [
      {
        name: 'Private CV SPA',
        description: 'React SPA + Azure Functions API QR tokenes védelemmel.',
        links: [
          { label: 'github', url: 'https://github.com/your-handle/cv' },
          { label: 'web', url: 'https://example.com' },
        ],
        tags: ['React', 'Azure', 'Functions'],
      },
    ],
    education: [
      {
        id: 'edu-example-uni-bsc',
        school: 'Example University',
        schoolUrl: 'https://example.edu/',
        degree: 'BSc',
        field: 'Számítástechnika',
        program: 'Szoftverfejlesztés specializáció',
        start: '2019',
        end: '2023',
        location: 'Város, Ország',
        gpa: '3,8/4,0',
        honors: 'Kitüntetéses diploma',
      },
    ],
    hobbiesInterests: ['Fotózás', 'Túrázás', 'Open source'],
    awards: [
      { title: 'Az év munkatársa', issuer: 'Example Co.', year: '2024' },
      { title: 'Regionális hackathon — 2. helyezés', year: '2023' },
    ],
  }
}

function getMockCvDe(): LocalizedCvData {
  return {
    locale: 'de',
    basics: {
      name: 'John Doe',
      headline: 'Full‑stack‑Entwickler · React · Azure',
      email: 'john.doe@example.com',
      mobile: '+49 1512 3456789',
      photoAlt: 'Profilfoto',
      location: 'Stadt, Land',
      summary:
        'Dies sind Mock-Daten für die lokale Entwicklung. Ersetze sie durch CV_PROFILE_SLUG + Storage-Einstellungen in den Azure Static Web Apps App-Einstellungen (oder api/local.settings.json lokal).',
    },
    links: [
      { label: 'GitHub', url: 'https://github.com/your-handle' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/your-handle/' },
    ],
    credentials: [
      {
        issuer: 'microsoft',
        label: 'Microsoft Learn Profil',
        url: 'https://learn.microsoft.com/',
        dateEarned: '2024-01',
      },
      {
        issuer: 'microsoft',
        label: 'Zertifikatsauszug',
        url: 'https://learn.microsoft.com/',
        dateEarned: '2024-03',
        dateExpires: '2026-03',
      },
      {
        issuer: 'aws',
        label: 'AWS Certified Developer – Associate',
        url: 'https://aws.amazon.com/certification/',
        dateEarned: '2023-06',
        dateExpires: '2026-06',
      },
      {
        issuer: 'google',
        label: 'Google Cloud Skills Boost Profil',
        url: 'https://www.cloudskillsboost.google/',
      },
      {
        issuer: 'school',
        label: 'Example University - Data Engineering Zertifikat',
        url: 'https://example.edu/certificates/data-engineering',
        dateEarned: '2022-12',
      },
      {
        issuer: 'language',
        label: 'Cambridge English C1 Advanced (CAE)',
        url: 'https://www.cambridgeenglish.org/exams-and-tests/advanced/',
        dateEarned: '2020-09',
      },
    ],
    skills: ['React', 'TypeScript', 'Azure', 'Node.js', 'CI/CD'],
    languages: ['Englisch (C1)', 'Deutsch (Muttersprache)'],
    experience: [
      {
        id: 'exp-example-co',
        company: 'Example Co.',
        links: [
          { label: 'website', url: 'https://example.com' },
          { label: 'linkedin', url: 'https://www.linkedin.com/company/example-co/' },
        ],
        location: 'Remote',
        roles: [
          {
            id: 'exp-example-co-senior',
            role: 'Senior-Softwareentwickler',
            start: '2025',
            end: '2026',
            skills: ['React', 'TypeScript', 'Azure'],
            highlights: [
              'Token-geschützte CV-SPA gebaut, damit persönliche Daten nicht im öffentlichen Web-Bundle landen.',
              'Modernes UI-System mit barrierefreien Komponenten und schnellen Builds geliefert.',
            ],
          },
          {
            id: 'exp-example-co-engineer',
            role: 'Softwareentwickler',
            start: '2023',
            end: '2025',
            skills: ['C#', 'Azure', 'GitHub Actions'],
            highlights: [
              'Die Services des Teams nach Azure migriert und ihre CI/CD-Pipelines aufgebaut.',
              'Zwei Junior-Entwickler bis zu ihren ersten Produktiv-Releases begleitet.',
            ],
          },
        ],
      },
      {
        id: 'exp-contoso',
        company: 'Contoso',
        links: [
          { label: 'website', url: 'https://www.microsoft.com/' },
          { label: 'linkedin', url: 'https://www.linkedin.com/company/microsoft/' },
        ],
        location: 'Stadt, Land',
        roles: [
          {
            id: 'exp-contoso-role',
            role: 'Full-Stack-Entwickler',
            start: '2021',
            end: '2023',
            skills: ['Node.js', 'React', 'AWS'],
            highlights: [
              'React- und TypeScript-Features mit Fokus auf Performance und Barrierefreiheit geliefert.',
              'Developer Experience durch Tooling, CI und wiederverwendbare UI-Komponenten verbessert.',
            ],
          },
        ],
      },
    ],
    projects: [
      {
        name: 'Private CV SPA',
        description: 'React-SPA mit Azure Functions API, geschützt per QR-Token.',
        links: [
          { label: 'github', url: 'https://github.com/your-handle/cv' },
          { label: 'web', url: 'https://example.com' },
        ],
        tags: ['React', 'Azure', 'Functions'],
      },
    ],
    education: [
      {
        id: 'edu-example-uni-bsc',
        school: 'Example University',
        schoolUrl: 'https://example.edu/',
        degree: 'BSc',
        field: 'Informatik',
        program: 'Schwerpunkt Software Engineering',
        start: '2019',
        end: '2023',
        location: 'Stadt, Land',
        gpa: '3,8/4,0',
        honors: 'mit Auszeichnung',
      },
    ],
    hobbiesInterests: ['Fotografie', 'Trailrunning', 'Open Source'],
    awards: [
      { title: 'Mitarbeiter des Jahres', issuer: 'Example Co.', year: '2024' },
      { title: 'Regionaler Hackathon — 2. Platz', year: '2023' },
    ],
  }
}

/** Example repositories for Projects › Open source, as `/api/cv` would serve them. */
export const MOCK_OPEN_SOURCE_REPOS: CvOpenSourceRepo[] = [
  {
    owner: 'your-handle',
    name: 'example-data-kit',
    url: 'https://github.com/your-handle/example-data-kit',
    description: 'Unit of Work and repository helpers for .NET, with auditing and paging built in.',
    topics: ['dotnet', 'csharp', 'unit-of-work'],
    languages: [{ name: 'C#', percent: 100 }],
    license: 'MIT',
    createdAt: '2024-10-16T16:04:31Z',
    nugetUrl: 'https://www.nuget.org/packages/Example.DataKit',
  },
  {
    owner: 'your-handle',
    name: 'ci-workflows',
    url: 'https://github.com/your-handle/ci-workflows',
    description: 'Reusable GitHub Actions workflows: build, test, coverage comments and caching.',
    topics: ['ci', 'github-actions'],
    languages: [
      { name: 'TypeScript', percent: 92.4 },
      { name: 'Shell', percent: 6.1 },
      { name: 'Other', percent: 1.5 },
    ],
    license: 'MIT',
    createdAt: '2026-06-02T09:00:00Z',
  },
]

export function getMockCv(locale: Locale): LocalizedCvData {
  const base = locale.split('-')[0]?.toLowerCase() ?? 'en'
  const cv = base === 'hu' ? getMockCvHu() : base === 'de' ? getMockCvDe() : getMockCvEn()
  return {
    ...cv,
    // The stored choices (what the editor edits) and what /api/cv builds from them.
    openSource: {
      githubUser: 'your-handle',
      repos: [{ name: 'example-data-kit', nugetPackageId: 'Example.DataKit' }, { name: 'ci-workflows' }],
    },
    openSourceRepos: MOCK_OPEN_SOURCE_REPOS,
  }
}

/**
 * Mock mode's answer to `/api/public-profile`: the part of the CV an owner would publish, so the
 * landing page and its access card can be designed without the API. Contact details stay private,
 * and projects, credentials and awards are left for the full CV to show the difference.
 */
export function getMockPublicProfile(locale: Locale): Partial<CvData> {
  const cv = getMockCv(locale)
  return {
    locale: cv.locale,
    basics: { ...cv.basics, email: undefined, mobile: undefined },
    links: cv.links,
    skills: cv.skills,
    languages: cv.languages,
    experience: cv.experience,
    education: cv.education,
    hobbiesInterests: cv.hobbiesInterests,
  }
}
