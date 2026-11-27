import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import { integrations, testimonials } from './schema.ts';

const TESTIMONIAL_SEED = [
  {
    handle: '@svenkataram',
    authorName: 'Sven Kataram',
    role: 'VP of Engineering',
    avatarUrl: 'https://i.pravatar.cc/150?u=svenkataram',
    quote:
      'Bonniface architected our internal AI workflow and saved our engineering team 18+ hours every week from day one.',
    displayOrder: 1,
  },
  {
    handle: '@hormold',
    authorName: 'Henrik Ormold',
    role: 'Founder, FinFlow',
    avatarUrl: 'https://i.pravatar.cc/150?u=hormold',
    quote:
      'Our predictive analytics pipeline went from raw CSV exports to a live executive dashboard in under three weeks.',
    displayOrder: 2,
  },
  {
    handle: '@maya_lin',
    authorName: 'Maya Lin',
    role: 'Head of Data Science',
    avatarUrl: 'https://i.pravatar.cc/150?u=mayalin',
    quote:
      'Rare combination of deep machine learning rigor and crisp React UI craft. Every sprint review shipped real value.',
    displayOrder: 3,
  },
  {
    handle: '@mike_kasberg',
    authorName: 'Mike Kasberg',
    role: 'Operations Director',
    avatarUrl: 'https://i.pravatar.cc/150?u=mikekasberg',
    quote:
      'The Gemini triage assistant now drafts customer responses with full project context better than our legacy ticketing rules.',
    displayOrder: 4,
  },
  {
    handle: '@alex_dev',
    authorName: 'Alex Rivera',
    role: 'CTO, PulseMetrics',
    avatarUrl: 'https://i.pravatar.cc/150?u=alexrivera',
    quote:
      'Scaled our RAG and PostgreSQL reporting infrastructure cleanly with zero downtime and transparent milestone tracking.',
    displayOrder: 5,
  },
  {
    handle: '@sarah_j',
    authorName: 'Sarah Johnson',
    role: 'Product Lead, Acme',
    avatarUrl: 'https://i.pravatar.cc/150?u=sarahjohnson',
    quote:
      'Having live Gantt milestones, direct messaging, and clear deliverables in one client portal made collaboration effortless.',
    displayOrder: 6,
  },
  {
    handle: '@dr_kwame',
    authorName: 'Dr. Kwame Mensah',
    role: 'Lead Researcher',
    avatarUrl: 'https://i.pravatar.cc/150?u=kwamemensah',
    quote:
      'Transformed our genomic sequence classification experiments into a reproducible cloud pipeline with interactive charts.',
    displayOrder: 7,
  },
  {
    handle: '@elena_rostova',
    authorName: 'Elena Rostova',
    role: 'COO, MedLogistics',
    avatarUrl: 'https://i.pravatar.cc/150?u=elenarostova',
    quote:
      'From initial discovery call to production handoff, every milestone arrived on schedule with spotless documentation.',
    displayOrder: 8,
  },
];

const INTEGRATIONS_SEED = [
  // AI & LLMs (10)
  { slug: 'gemini', name: 'Google Gemini', category: 'AI & LLMs', iconKey: 'sparkles', colorClass: 'text-blue-400', description: 'Multimodal reasoning, chat, and structured extraction.', featured: true },
  { slug: 'vertex-ai', name: 'Vertex AI', category: 'AI & LLMs', iconKey: 'brain', colorClass: 'text-indigo-400', description: 'Enterprise model orchestration and custom tuning.', featured: false },
  { slug: 'openai', name: 'OpenAI GPT', category: 'AI & LLMs', iconKey: 'bot', colorClass: 'text-emerald-400', description: 'Assistant workflows and function calling pipelines.', featured: true },
  { slug: 'claude', name: 'Anthropic Claude', category: 'AI & LLMs', iconKey: 'brain', colorClass: 'text-orange-300', description: 'Long-context analysis and document synthesis.', featured: true },
  { slug: 'langchain', name: 'LangChain', category: 'AI & LLMs', iconKey: 'cpu', colorClass: 'text-teal-400', description: 'Composable agent chains and tool routing.', featured: false },
  { slug: 'huggingface', name: 'Hugging Face', category: 'AI & LLMs', iconKey: 'cpu', colorClass: 'text-yellow-400', description: 'Open-weights inference and fine-tuned transformers.', featured: false },
  { slug: 'pinecone', name: 'Pinecone', category: 'AI & LLMs', iconKey: 'database', colorClass: 'text-cyan-400', description: 'Low-latency vector similarity search for RAG.', featured: false },
  { slug: 'weaviate', name: 'Weaviate', category: 'AI & LLMs', iconKey: 'database', colorClass: 'text-green-400', description: 'Hybrid semantic + keyword vector indexing.', featured: false },
  { slug: 'pytorch', name: 'PyTorch', category: 'AI & LLMs', iconKey: 'zap', colorClass: 'text-orange-500', description: 'Custom deep learning model training & serving.', featured: false },
  { slug: 'tensorflow', name: 'TensorFlow', category: 'AI & LLMs', iconKey: 'cpu', colorClass: 'text-amber-400', description: 'Production ML pipelines and edge inference.', featured: false },

  // Data & Databases (10)
  { slug: 'cloud-sql', name: 'Cloud SQL (Postgres)', category: 'Data & Databases', iconKey: 'database', colorClass: 'text-blue-400', description: 'Managed relational PostgreSQL with Drizzle ORM.', featured: true },
  { slug: 'firebase', name: 'Firebase', category: 'Data & Databases', iconKey: 'zap', colorClass: 'text-amber-400', description: 'Authentication, Firestore sync, and hosting.', featured: true },
  { slug: 'bigquery', name: 'BigQuery', category: 'Data & Databases', iconKey: 'barchart', colorClass: 'text-sky-400', description: 'Petabyte-scale serverless analytics warehouse.', featured: false },
  { slug: 'snowflake', name: 'Snowflake', category: 'Data & Databases', iconKey: 'database', colorClass: 'text-cyan-300', description: 'Cross-cloud analytical data warehousing.', featured: false },
  { slug: 'redis', name: 'Redis', category: 'Data & Databases', iconKey: 'zap', colorClass: 'text-red-400', description: 'In-memory caching, queues, and rate limiting.', featured: false },
  { slug: 'dbt', name: 'dbt Core', category: 'Data & Databases', iconKey: 'terminal', colorClass: 'text-orange-400', description: 'Modular SQL transformations and data tests.', featured: false },
  { slug: 'airbyte', name: 'Airbyte', category: 'Data & Databases', iconKey: 'globe', colorClass: 'text-indigo-400', description: 'Automated ELT connectors across SaaS tools.', featured: false },
  { slug: 'looker', name: 'Looker Studio', category: 'Data & Databases', iconKey: 'barchart', colorClass: 'text-blue-300', description: 'Interactive BI dashboards and scheduled reports.', featured: false },
  { slug: 'elasticsearch', name: 'Elasticsearch', category: 'Data & Databases', iconKey: 'search', colorClass: 'text-teal-300', description: 'Full-text search and observability indexing.', featured: false },
  { slug: 'duckdb', name: 'DuckDB', category: 'Data & Databases', iconKey: 'database', colorClass: 'text-yellow-300', description: 'Fast in-process OLAP queries on Parquet/CSV.', featured: false },

  // Messaging & Collaboration (10)
  { slug: 'whatsapp', name: 'WhatsApp Business', category: 'Messaging & Collaboration', iconKey: 'message', colorClass: 'text-green-500', description: 'Automated alerts and client support messaging.', featured: true },
  { slug: 'telegram', name: 'Telegram Bots', category: 'Messaging & Collaboration', iconKey: 'send', colorClass: 'text-blue-400', description: 'Real-time bot commands and status notifications.', featured: true },
  { slug: 'discord', name: 'Discord', category: 'Messaging & Collaboration', iconKey: 'message', colorClass: 'text-indigo-400', description: 'Community bots, webhooks, and sprint channels.', featured: true },
  { slug: 'slack', name: 'Slack', category: 'Messaging & Collaboration', iconKey: 'slack', colorClass: 'text-pink-400', description: 'Slash commands, approval alerts, and digests.', featured: true },
  { slug: 'zoom', name: 'Zoom', category: 'Messaging & Collaboration', iconKey: 'video', colorClass: 'text-blue-500', description: 'Automated meeting links and weekly sync invites.', featured: true },
  { slug: 'google-meet', name: 'Google Meet', category: 'Messaging & Collaboration', iconKey: 'video', colorClass: 'text-emerald-400', description: 'Instant calendar-linked video consultations.', featured: false },
  { slug: 'twilio', name: 'Twilio SMS', category: 'Messaging & Collaboration', iconKey: 'phone', colorClass: 'text-red-400', description: 'Transactional SMS booking confirmations & OTPs.', featured: false },
  { slug: 'sendgrid', name: 'SendGrid', category: 'Messaging & Collaboration', iconKey: 'mail', colorClass: 'text-blue-400', description: 'Reliable transactional email and milestone digests.', featured: false },
  { slug: 'gmail', name: 'Gmail API', category: 'Messaging & Collaboration', iconKey: 'mail', colorClass: 'text-red-500', description: 'Smart inbox triage and automated follow-ups.', featured: true },
  { slug: 'intercom', name: 'Intercom', category: 'Messaging & Collaboration', iconKey: 'message', colorClass: 'text-sky-400', description: 'AI-assisted customer messaging and ticketing.', featured: false },

  // Cloud & DevOps (10)
  { slug: 'github', name: 'GitHub', category: 'Cloud & DevOps', iconKey: 'github', colorClass: 'text-slate-200', description: 'CI/CD pipelines, PR bots, and repo automation.', featured: true },
  { slug: 'cloud-run', name: 'Google Cloud Run', category: 'Cloud & DevOps', iconKey: 'cloud', colorClass: 'text-blue-400', description: 'Serverless containerized backend autoscaling.', featured: false },
  { slug: 'docker', name: 'Docker', category: 'Cloud & DevOps', iconKey: 'box', colorClass: 'text-sky-400', description: 'Reproducible multi-stage container builds.', featured: false },
  { slug: 'kubernetes', name: 'Kubernetes', category: 'Cloud & DevOps', iconKey: 'cpu', colorClass: 'text-blue-500', description: 'Orchestrated workloads and zero-downtime rollouts.', featured: false },
  { slug: 'terraform', name: 'Terraform', category: 'Cloud & DevOps', iconKey: 'terminal', colorClass: 'text-purple-400', description: 'Infrastructure-as-code across cloud environments.', featured: false },
  { slug: 'cloudflare', name: 'Cloudflare', category: 'Cloud & DevOps', iconKey: 'shield', colorClass: 'text-orange-400', description: 'Edge caching, WAF, and Workers routing.', featured: false },
  { slug: 'vercel', name: 'Vercel', category: 'Cloud & DevOps', iconKey: 'zap', colorClass: 'text-white', description: 'Preview deployments and edge middleware.', featured: false },
  { slug: 'sentry', name: 'Sentry', category: 'Cloud & DevOps', iconKey: 'shield', colorClass: 'text-rose-400', description: 'Real-time error tracking and performance traces.', featured: false },
  { slug: 'datadog', name: 'Datadog', category: 'Cloud & DevOps', iconKey: 'barchart', colorClass: 'text-purple-400', description: 'Unified metrics, logs, and SLO alerting.', featured: false },
  { slug: 'grafana', name: 'Grafana', category: 'Cloud & DevOps', iconKey: 'barchart', colorClass: 'text-amber-400', description: 'Custom telemetry dashboards and alerts.', featured: false },

  // Productivity & Workspace (8)
  { slug: 'google-calendar', name: 'Google Calendar', category: 'Productivity & Workspace', iconKey: 'calendar', colorClass: 'text-blue-400', description: 'Two-way availability sync and slot booking.', featured: true },
  { slug: 'google-drive', name: 'Google Drive', category: 'Productivity & Workspace', iconKey: 'file', colorClass: 'text-emerald-400', description: 'Shared project deliverables and training datasets.', featured: false },
  { slug: 'google-sheets', name: 'Google Sheets', category: 'Productivity & Workspace', iconKey: 'file', colorClass: 'text-green-400', description: 'Automated KPI sync and CSV reporting exports.', featured: false },
  { slug: 'notion', name: 'Notion', category: 'Productivity & Workspace', iconKey: 'file', colorClass: 'text-slate-200', description: 'Living project wikis and roadmap databases.', featured: true },
  { slug: 'obsidian', name: 'Obsidian', category: 'Productivity & Workspace', iconKey: 'cpu', colorClass: 'text-purple-400', description: 'Knowledge graphs and local-first research notes.', featured: true },
  { slug: 'overleaf', name: 'Overleaf', category: 'Productivity & Workspace', iconKey: 'file', colorClass: 'text-emerald-400', description: 'Collaborative LaTeX research papers & specs.', featured: true },
  { slug: 'linear', name: 'Linear', category: 'Productivity & Workspace', iconKey: 'zap', colorClass: 'text-indigo-400', description: 'High-velocity issue tracking and sprint cycles.', featured: false },
  { slug: 'jira', name: 'Jira', category: 'Productivity & Workspace', iconKey: 'layers', colorClass: 'text-blue-500', description: 'Enterprise milestone tracking and webhooks.', featured: false },

  // Payments, Auth & CRM (6)
  { slug: 'stripe', name: 'Stripe', category: 'Payments & CRM', iconKey: 'creditcard', colorClass: 'text-indigo-400', description: 'Global subscriptions, invoices, and webhooks.', featured: false },
  { slug: 'paystack', name: 'Paystack', category: 'Payments & CRM', iconKey: 'creditcard', colorClass: 'text-cyan-400', description: 'Seamless card and bank invoice settlements.', featured: true },
  { slug: 'hubspot', name: 'HubSpot', category: 'Payments & CRM', iconKey: 'users', colorClass: 'text-orange-400', description: 'Lead capture sync and automated deal stages.', featured: false },
  { slug: 'salesforce', name: 'Salesforce', category: 'Payments & CRM', iconKey: 'cloud', colorClass: 'text-sky-400', description: 'Enterprise CRM record enrichment and alerts.', featured: false },
  { slug: 'zapier', name: 'Zapier', category: 'Payments & CRM', iconKey: 'zap', colorClass: 'text-orange-500', description: 'No-code triggers across 5,000+ apps.', featured: false },
  { slug: 'spotify', name: 'Spotify API', category: 'Productivity & Workspace', iconKey: 'music', colorClass: 'text-green-500', description: 'Audio analytics and focus session triggers.', featured: true },
];

let seedPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const [{ count: testimonialCount }] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(testimonials);

        if (testimonialCount === 0) {
          await db
            .insert(testimonials)
            .values(TESTIMONIAL_SEED)
            .onConflictDoNothing({ target: testimonials.handle });
        }

        const [{ count: integrationCount }] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(integrations);

        if (integrationCount < 50) {
          await db
            .insert(integrations)
            .values(INTEGRATIONS_SEED)
            .onConflictDoNothing({ target: integrations.slug });
        }
      } catch (error) {
        seedPromise = null; // Allow retry on subsequent request if transient failure
        console.error('Catalog seed failed:', error);
        throw new Error('Failed to seed catalog data.', { cause: error });
      }
    })();
  }
  return seedPromise;
}
