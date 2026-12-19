/**
 * Work / Projects archive configuration.
 * Keep liveUrl / repoUrl as null until real public URLs are ready so no links are invented.
 */
export const PROJECTS = [
  {
    id: 'secure-vault',
    number: '01',
    title: 'Secure Vault',
    frameLabel: 'SECURITY / ENCRYPTED',
    exposureTag: '35MM · AES-GCM',
    description:
      'AES-GCM encrypted credential vault for securely storing and managing sensitive credentials.',
    technologies: ['React', 'Node.js', 'Prisma'],
    previewType: 'secure-vault',
    overview:
      'Built to keep sensitive credentials protected at rest using authenticated AES-GCM encryption. Organizes keys, passwords, and environment secrets into structured vault spaces backed by a Prisma-managed relational store.',
    highlights: [
      'Credential storage backed by AES-256-GCM authenticated encryption',
      'Unique initialization vectors and authentication tags per encrypted entry',
      'Structured vault grouping for passwords, tokens, keys, and secure notes',
    ],
    liveUrl: null,
    repoUrl: null,
  },
  {
    id: 'organizational-platform',
    number: '02',
    title: 'Organizational Platform',
    frameLabel: 'MANAGEMENT / ACCESS CONTROL',
    exposureTag: '35MM · RBAC',
    description:
      'A web platform for team management with secure authentication and role-based access.',
    technologies: ['Spring Boot', 'MySQL', 'Render'],
    previewType: 'org-platform',
    overview:
      'A structured web workspace designed to streamline team administration, authentication workflows, and granular permissions. Engineered with Spring Boot services, MySQL persistence, and cloud deployment on Render.',
    highlights: [
      'Secure user authentication with role-based access control across tiers',
      'Structured member directory and permission matrix for teams and leads',
      'Relational MySQL schema backing operational workflows deployed on Render',
    ],
    liveUrl: null,
    repoUrl: null,
  },
  {
    id: 'paperback',
    number: '03',
    title: 'PAPERBACK',
    frameLabel: 'DISCOVERY / READING',
    exposureTag: '35MM · EDITORIAL',
    description: 'A book discovery and reading community platform.',
    technologies: ['MERN', 'JWT', 'Tailwind CSS'],
    previewType: 'paperback',
    overview:
      'An editorial book discovery space where readers explore titles, curate personal reading lists, and share thoughtful reflections. Powered by the MERN stack with JWT authentication and a responsive Tailwind CSS interface.',
    highlights: [
      'Curated discovery shelves and personal reading list organization',
      'JWT-secured accounts for saving books, tracking chapters, and writing notes',
      'Warm literary typography crafted for comfortable browsing across devices',
    ],
    liveUrl: null,
    repoUrl: null,
  },
];
