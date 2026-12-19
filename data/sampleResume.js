/**
 * Default customizable ATS-friendly resume dataset.
 * Users can edit, add, remove, or reorder every section from the UI.
 */
const DEFAULT_RESUME = {
  settings: {
    pageSize: 'a4',
    fontFamily: 'sourcesanspro', // 'sourcesanspro' | 'carlito' | 'lato' | 'xcharter' | 'lmodern'
    fontSize: '10pt',   // '10pt' | '11pt' | '12pt'
    margin: 0.42,       // inches (0.35 - 0.75)
    lineSpacing: 1.12,
    headerAlign: 'left',
    accentColor: 'navy',
    showContactLabels: true,
    density: 'normal',
    showSummary: true,
    showExperience: true,
    showProjects: true,
    showSkills: true,
    showEducation: true,
    showAchievements: true,
    showCertifications: true,
    sectionOrder: [
      'summary',
      'experience',
      'projects',
      'skills',
      'education',
      'achievements',
      'certifications'
    ]
  },
  basics: {
    fullName: 'Alex Rivera',
    headline: 'Senior Full-Stack Software Engineer',
    email: 'alex.rivera@email.com',
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA',
    linkedin: 'linkedin.com/in/alexrivera',
    github: 'github.com/alexrivera',
    website: 'alexrivera.dev'
  },
  summary:
    'Full-stack software engineer with 5+ years of experience architecting high-throughput web applications, distributed APIs, and cloud-native services. Reduced p95 API latency by 42% and scaled microservices serving 2M+ monthly active users using TypeScript, React, Node.js, Python, and AWS.',
  experience: [
    {
      id: 'exp-1',
      role: 'Senior Software Engineer',
      company: 'CloudScale Systems',
      location: 'San Francisco, CA',
      startDate: 'Jan 2023',
      endDate: 'Present',
      bullets: [
        'Architected an event-driven billing and usage metering pipeline in Node.js, Kafka, and PostgreSQL processing 15M+ daily events with 99.99% reliability.',
        'Reduced p95 API response latency by 42% (310ms to 180ms) by introducing Redis read-through caching, query indexing, and connection pooling.',
        'Led migration of legacy monolith endpoints to containerized AWS ECS microservices with Terraform IaC, cutting deployment rollback rates by 65%.',
        'Mentored 4 junior engineers through architecture reviews, automated testing standards, and CI/CD pipeline improvements in GitHub Actions.'
      ]
    },
    {
      id: 'exp-2',
      role: 'Software Engineer',
      company: 'FinPulse Technologies',
      location: 'Austin, TX',
      startDate: 'Jun 2020',
      endDate: 'Dec 2022',
      bullets: [
        'Built customer-facing analytics dashboards in React, TypeScript, and GraphQL used daily by 120K+ enterprise finance analysts.',
        'Engineered automated reconciliation jobs in Python and Celery that eliminated 18 hours/week of manual operations work and prevented $240K in annual billing leakage.',
        'Improved frontend bundle size by 38% and Lighthouse performance score from 64 to 95 via code splitting, virtualization, and asset optimization.'
      ]
    }
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'PulseTrace — Distributed Log & Trace Explorer',
      techStack: 'TypeScript, Go, ClickHouse, React, Docker',
      link: 'github.com/alexrivera/pulsetrace',
      date: '2024',
      bullets: [
        'Built an open-source OpenTelemetry log ingestion and trace-search engine capable of querying 50M+ structured spans in under 250ms using ClickHouse.',
        'Implemented a zero-dependency streaming query parser and flame-graph visualizer supporting real-time tailing and regex filtering.'
      ]
    },
    {
      id: 'proj-2',
      name: 'DocuMatch — Semantic Resume & JD Ranker',
      techStack: 'Python, FastAPI, PostgreSQL, pgvector, React',
      link: 'github.com/alexrivera/documatch',
      date: '2023',
      bullets: [
        'Developed a hybrid BM25 + vector similarity pipeline matching candidate profiles to job descriptions with 89% top-5 retrieval precision.',
        'Containerized the FastAPI inference service with automated pytest coverage (92%) and sub-90ms p95 scoring latency.'
      ]
    }
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'Bachelor of Science in Computer Science',
      institution: 'University of Texas at Austin',
      location: 'Austin, TX',
      startDate: 'Aug 2016',
      endDate: 'May 2020',
      gpa: '3.85 / 4.00',
      details: 'Relevant Coursework: Data Structures & Algorithms, Distributed Systems, Database Management, Operating Systems'
    }
  ],
  skills: [
    {
      id: 'skill-1',
      category: 'Languages',
      items: 'TypeScript, JavaScript (ES2023), Python, Go, SQL, HTML5, CSS3'
    },
    {
      id: 'skill-2',
      category: 'Frameworks & Libraries',
      items: 'React, Next.js, Node.js, Express, FastAPI, GraphQL, Tailwind CSS'
    },
    {
      id: 'skill-3',
      category: 'Cloud, DevOps & Databases',
      items: 'AWS (ECS, Lambda, S3, RDS), Docker, Kubernetes, Terraform, PostgreSQL, Redis, Kafka, GitHub Actions'
    },
    {
      id: 'skill-4',
      category: 'Engineering Practices',
      items: 'System Design, REST APIs, Microservices, CI/CD, Automated Testing (Jest, Pytest), Observability (OpenTelemetry)'
    }
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect – Associate',
      issuer: 'Amazon Web Services',
      date: '2024'
    },
    {
      id: 'cert-2',
      name: 'Certified Kubernetes Application Developer (CKAD)',
      issuer: 'Cloud Native Computing Foundation',
      date: '2023'
    }
  ]
};

module.exports = { DEFAULT_RESUME };
