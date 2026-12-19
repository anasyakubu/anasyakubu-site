/**
 * Built-in collections: shown when the API can't be reached, and loaded into
 * the database by the server seed (scripts/export-site-content.ts). After
 * seeding, manage everything in the admin panel.
 */
import type { Post, Project, Service } from "../lib/types";

const seo = { title: "", description: "", image: "" };
const p = (html: string) => html.trim();

/* ================================================================ services */
const svc = (o: Partial<Service> & Pick<Service, "title" | "slug" | "icon" | "summary">, order: number): Service => ({
  body: "", image: "", features: [], deliverables: [], startingPrice: "", duration: "", bookingType: "project", featured: true, isPublished: true, seo, ...o, order,
});
export const DEFAULT_SERVICES: Service[] = [
  svc({ title: "Backend Development", slug: "backend-development", icon: "server", summary: "Reliable APIs, backend services, databases, authentication systems and the business logic behind them.",
    body: p("<p>Most of my work starts below the interface: designing the data model, the API contract, authentication and the rules the system has to enforce. I build backends with Node.js, TypeScript and Express, structured into controllers, services and repositories so they stay easy to test and extend.</p><p>Typical work includes REST APIs, JWT and role-based access control, validation with Zod, file handling, email, payments and background processing.</p>"),
    features: ["REST APIs", "JWT & RBAC", "MongoDB", "Zod validation", "Background jobs"], deliverables: ["API design & documentation (Postman / Swagger)", "Database schema", "Authentication & authorization", "Error handling & logging", "Deployment notes"] }, 0),
  svc({ title: "Cloud Engineering", slug: "cloud-engineering", icon: "cloud", summary: "Storage, queues, serverless, email delivery and deployment — cloud architecture on AWS and Vercel.",
    body: p("<p>I use cloud services where they make a system simpler or more reliable: S3 and CloudFront for files, SES for email, SQS for work that shouldn't block a request, Lambda for serverless workloads and Bedrock for AI features.</p>"),
    features: ["S3 & CloudFront", "SES", "SQS & Lambda", "Vercel", "Bedrock"], deliverables: ["Architecture diagram", "Infrastructure setup", "IAM & least-privilege access", "Deployment pipeline"], bookingType: "cloud" }, 1),
  svc({ title: "API Development & Integrations", slug: "api-development", icon: "plug", summary: "Payments, email, SMS, storage and AI providers — connected cleanly behind consistent APIs.",
    body: p("<p>I've integrated Paystack, Flutterwave, Stripe, Monnify and Moneypoint for payments, Termii and Amazon SES for messaging, and OpenAI, Anthropic and DeepSeek for AI. The goal is always a clean internal interface so providers can change without the rest of the system noticing.</p>"),
    features: ["Paystack", "Flutterwave", "Stripe", "Termii", "Webhooks"], deliverables: ["Provider integration", "Webhook handling", "Retry & idempotency", "Integration tests"] }, 2),
  svc({ title: "Full-Stack Development", slug: "full-stack-development", icon: "layers", summary: "End-to-end web applications with React, TypeScript, Node.js, Express and modern cloud services.",
    body: p("<p>When a project needs it, I build the whole thing: responsive React interfaces with Vite or Next.js and Tailwind, connected to a well-designed backend and deployed to production.</p>"),
    features: ["React", "Next.js", "Vite", "Tailwind CSS", "Zustand"], deliverables: ["Responsive web app", "Admin dashboard", "API", "Deployment"] }, 3),
  svc({ title: "SaaS Development", slug: "saas-development", icon: "rocket", summary: "Subscription products with authentication, billing, dashboards, APIs and cloud infrastructure.",
    body: p("<p>Building and running products like Daily Invoice and Daily Reach taught me what a SaaS actually needs beyond features: onboarding, billing, organisations and roles, usage limits, reliable email and a dashboard people understand.</p>"),
    features: ["Subscriptions", "Multi-tenant", "Dashboards", "Billing"], deliverables: ["MVP scope", "Product build", "Billing integration", "Launch support"] }, 4),
  svc({ title: "AI Integration", slug: "ai-integration", icon: "sparkles", summary: "Practical LLM features — RAG, document processing and AI explanations inside real products.",
    body: p("<p>I'm interested in AI that solves a real problem, not a demo. That means combining traditional code with LLMs: retrieve the right context, let deterministic code do what it's good at, and use the model to explain, summarise or assist.</p>"),
    features: ["OpenAI", "Anthropic", "DeepSeek", "Bedrock", "RAG"], deliverables: ["Use-case scoping", "Prompt & retrieval design", "Provider abstraction", "Cost & safety guardrails"] }, 5),
  svc({ title: "Software Architecture", slug: "software-architecture", icon: "boxes", summary: "Maintainable structures with clear separation of concerns — scalable without over-engineering.",
    body: p("<p>Not every application needs dozens of microservices. I start with a solid, well-separated architecture and introduce queues, workers and services only when the requirements justify them.</p>"),
    features: ["MVC", "Service / repository", "SOLID", "Event-driven"], deliverables: ["Architecture review", "Refactoring plan", "Documentation"], bookingType: "api-review", featured: false }, 6),
  svc({ title: "Debugging & Maintenance", slug: "debugging-maintenance", icon: "bug", summary: "Finding bugs, fixing integrations, improving existing systems and shipping new features.",
    body: p("<p>A lot of real engineering is working in systems that already exist. I'm comfortable reading unfamiliar code, reproducing production issues, fixing them properly and leaving the codebase a little better.</p>"),
    features: ["Bug fixing", "Performance", "Refactoring", "New features"], deliverables: ["Issue diagnosis", "Fix & tests", "Handover notes"], featured: false }, 7),
];

/* ================================================================ projects */
const proj = (o: Partial<Project> & Pick<Project, "title" | "slug" | "summary">, order: number): Project => ({
  client: "Daily Labs", industry: "SaaS", year: "", services: [], role: "Founder & engineer", status: "live", repoUrl: "", coverImage: `/covers/${o.slug}.jpg`, gallery: [],
  challenge: "", solution: "", results: "", metrics: [], stack: [], liveUrl: "", testimonial: { quote: "", author: "", role: "" }, featured: false, isPublished: true, seo, ...o, order,
});
export const DEFAULT_PROJECTS: Project[] = [
  proj({ title: "Daily Invoice", slug: "daily-invoice", featured: true, industry: "SaaS", services: ["Backend", "Full-stack", "Payments"],
    summary: "Financial management for freelancers and small businesses — invoices, receipts, customers, expenses, capital and profit in one place.",
    challenge: p("<p>Small businesses and freelancers need to know what they've billed, what they've been paid and whether they're actually making money — without learning complicated accounting software.</p>"),
    solution: p("<p>A React + TypeScript frontend on top of a Node.js, Express and MongoDB backend built with MVC, OOP and a repository/service structure. It covers invoices and receipts, customers, expenses, capital and profit tracking, a business dashboard, multi-currency support and subscription management.</p><p>Payments run through Paystack, Flutterwave, Stripe, Monnify and Moneypoint; files live on S3, email goes through SES and slower work is queued on SQS.</p>"),
    results: p("<p>Daily Invoice has grown to around 200 freemium users, with about 20 active users and paying subscribers — without relying on traditional marketing. Running it has been a practical education in operating a real SaaS product.</p>"),
    metrics: [{ value: "~200", label: "Freemium users" }, { value: "~20", label: "Active & paying" }, { value: "5", label: "Payment providers" }],
    stack: ["React", "TypeScript", "Node.js", "Express", "MongoDB", "Paystack", "Stripe", "AWS S3", "SES", "SQS"] }, 0),
  proj({ title: "Daily Reach", slug: "daily-reach", featured: true, industry: "SaaS", services: ["Backend", "Cloud", "Queues"],
    summary: "Email and SMS communication for small businesses — audiences, campaigns, templates, scheduling and delivery logs on a queue-based architecture.",
    challenge: p("<p>Sending email and SMS at scale is less about the send button and more about reliability: rate limits, retries, delivery tracking, spam and fraud checks, and never blocking a request while thousands of messages go out.</p>"),
    solution: p("<p>Audiences, contact groups, CSV import, templates, campaign scheduling, SMTP credentials, domain management and an outbox — with sending pushed onto a queue. The backend is Node.js, TypeScript, Express and MongoDB with JWT and session auth; delivery uses Amazon SES and Termii, with S3, CloudFront, SQS and SNS around it.</p>"),
    results: p("<p>The system has handled 3,000+ emails, 500+ templates, 1,000+ audience records, 10 organisations, 30 communication groups, 1M+ communication logs and 100+ transactions.</p>"),
    metrics: [{ value: "1M+", label: "Communication logs" }, { value: "3,000+", label: "Emails sent" }, { value: "10", label: "Organisations" }],
    stack: ["React", "TypeScript", "Zustand", "Node.js", "Express", "MongoDB", "Amazon SES", "SQS", "SNS", "CloudFront", "Termii"] }, 1),
  proj({ title: "AI-Assisted Code Review", slug: "ai-code-review", featured: true, industry: "AI & Dev tools", client: "Bayero University Kano", role: "Final-year project", status: "building", year: "2026", services: ["AI", "Developer tools"],
    summary: "Connects to GitHub repositories and finds complexity, code smells, duplication and technical debt — then uses LLMs to explain issues and suggest refactors.",
    challenge: p("<p>Student and SME projects rarely get thorough code review, so technical debt builds up unnoticed. An LLM on its own isn't reliable enough to be the reviewer.</p>"),
    solution: p("<p>The architecture measures first and explains second: static analysis finds measurable issues (complexity, smells, duplication), then an LLM explains them in plain language with refactoring suggestions. It supports OpenAI, Anthropic and DeepSeek behind one interface, with commit-level analysis, project insights and a dashboard.</p>"),
    stack: ["React", "TypeScript", "Node.js", "Express", "MongoDB", "GitHub API", "OpenAI", "Anthropic"] }, 2),
  proj({ title: "Daily Pay", slug: "daily-pay", featured: true, industry: "FinTech", status: "concept", services: ["API design", "Payments"],
    summary: "A payment aggregation API that hides multiple providers behind one consistent interface.",
    challenge: p("<p>Every app that takes payments ends up integrating several providers, each with its own API, statuses and quirks.</p>"),
    solution: p("<p>An API-first layer with provider abstraction and mappings, payment initiation and status tracking, API keys and authentication, platform fees, transaction management and subscription flows — across Paystack, Flutterwave, Stripe, Monnify and Moneypoint.</p>"),
    stack: ["Node.js", "TypeScript", "Express", "MongoDB", "REST", "Paystack", "Flutterwave", "Stripe", "Monnify"] }, 3),
  proj({ title: "SME Comply", slug: "sme-comply", industry: "Business software", status: "concept", services: ["Product design", "Backend"],
    summary: "An automated regulatory filing tracker that turns Nigerian SMEs' obligations into a personal compliance calendar with reminders.",
    solution: p("<p>Register the business, define its profile, and the system works out which obligations apply based on business type, state and conditions. It tracks deadlines, sends reminders, stores proof of completion and schedules the next deadline — for owners and their accountants or compliance officers.</p>"),
    stack: ["React", "TypeScript", "Node.js", "Express", "MongoDB", "JWT", "RBAC", "Zod", "AWS"] }, 4),
  proj({ title: "Daily Host", slug: "daily-host", industry: "Cloud", status: "concept", services: ["Cloud", "Backend"],
    summary: "Domain and hosting infrastructure with automated backend operations and asynchronous processing.",
    solution: p("<p>Operations that shouldn't block a request — provisioning, payments, notifications — run through queues and background jobs on AWS.</p>"),
    stack: ["Node.js", "TypeScript", "Express", "MongoDB", "AWS", "SQS"] }, 5),
  proj({ title: "HuntersPro Academy", slug: "hunterspro-academy", industry: "Education", status: "", role: "Engineer", services: ["Full-stack", "AI"],
    summary: "An educational platform with courses, quizzes and resources that grew into an AI tutor answering questions from uploaded material.",
    solution: p("<p>Programs, courses, quizzes and content management, extended with a RAG-based AI tutor that can draw on PDF, CSV, DOCX, TXT, Markdown and OCR'd images so students can ask questions in natural language.</p>"),
    stack: ["React", "Node.js", "TypeScript", "MongoDB", "OpenAI", "Anthropic", "Pinecone", "Stripe"] }, 6),
  proj({ title: "NACOS BUK E-Voting", slug: "nacos-e-voting", industry: "Community", client: "NACOS BUK", status: "", role: "Engineer", services: ["Full-stack"],
    summary: "A digital voting platform for NACOS BUK elections with candidate management and cloud-hosted assets.",
    solution: p("<p>React, Vite and Tailwind on the front, Node.js, Express and MongoDB behind, deployed on Vercel with candidate images on Amazon S3. Real-world Android and iOS browser differences had to be tracked down and fixed before election day.</p>"),
    stack: ["React", "Vite", "TypeScript", "Tailwind", "Node.js", "Express", "MongoDB", "Vercel", "S3"] }, 7),
  proj({ title: "AWS Builder Gallery", slug: "aws-builder-gallery", industry: "Community", client: "AWS Student Builder Group BUK", status: "", role: "Technical lead", services: ["Frontend", "Cloud"],
    summary: "An event photo gallery for the AWS student community, with QR-based access and S3-backed storage.",
    solution: p("<p>Event and gallery management with an admin dashboard, QR access for attendees and images stored on S3.</p>"),
    stack: ["React", "Vite", "TypeScript", "Tailwind", "AWS S3"] }, 8),
  proj({ title: "FirstStep", slug: "firststep", industry: "AI & Dev tools", client: "AWS Builder Center challenge", status: "", role: "Builder", services: ["AI", "Serverless"],
    summary: "A productivity concept that turns unstructured thoughts into organised, actionable next steps using Amazon Bedrock.",
    solution: p("<p>Explored AWS AI capabilities — particularly Amazon Bedrock — alongside a serverless architecture on Lambda.</p>"),
    stack: ["Amazon Bedrock", "AWS Lambda", "LLM workflows"] }, 9),
];

/* =================================================================== posts */
const post = (o: Partial<Post> & Pick<Post, "title" | "slug" | "excerpt" | "body">): Post => ({
  type: "blog", coverImage: "", category: "", tags: [], authorName: "Anas Yakubu", authorRole: "Backend & Cloud Engineer", authorImage: "/brand/mark-128.png",
  featured: false, status: "published", publishedAt: "2026-09-01", seo, ...o,
});
export const DEFAULT_POSTS: Post[] = [
  post({ title: "Deploying an Express API on Vercel without the surprises", slug: "express-on-vercel", type: "article", category: "Cloud", coverImage: "/covers/post-vercel.jpg", publishedAt: "2026-09-20", featured: true, tags: ["vercel", "express", "mongodb"],
    excerpt: "Serverless Express works great — once you know about cold starts, cached connections and the one database option that quietly points you at the wrong data.",
    body: p(`
<p>Vercel can run an Express app as a single serverless function. It's a great fit for small APIs, but a few things behave differently from a long-running server. These are the ones that have bitten me.</p>
<h2>1. Export the app, don't listen</h2>
<p>On Vercel there's no <code>app.listen()</code>. You export a handler and Vercel calls it per request:</p>
<pre><code class="language-ts">// api/index.ts
import { createApp } from "../src/app";
export default createApp();</code></pre>
<h2>2. Cache the database connection</h2>
<p>Each warm instance should reuse one connection instead of opening a new one per request. Keep the promise at module level:</p>
<pre><code class="language-ts">import mongoose from "mongoose";

let conn: Promise&lt;typeof mongoose&gt; | undefined;

export function connect() {
  conn ??= mongoose.connect(process.env.MONGODB_URI!, {
    dbName: process.env.DB_NAME,      // ← easy to forget
    serverSelectionTimeoutMS: 8000,
  });
  return conn;
}</code></pre>
<h2>3. The database name trap</h2>
<p>If your connection string has no database in its path and you don't pass <code>dbName</code>, MongoDB silently uses a database called <code>test</code>. Your seed script and local dev can be writing to one database while production reads an empty one — and the API happily returns 404s. Always pass the same <code>dbName</code> everywhere you connect.</p>
<blockquote>If production “has no data” but the API responds, check which database it's actually connected to before anything else.</blockquote>
<h2>4. Files don't persist</h2>
<p>The filesystem on a serverless function is temporary. Uploads must go to object storage like S3:</p>
<pre><code class="language-bash">STORAGE_DRIVER=s3
S3_BUCKET=my-bucket
S3_REGION=us-east-1</code></pre>
<p>Get these four right and Express on Vercel is a genuinely pleasant way to ship an API.</p>`) }),
  post({ title: "Why slow work belongs on a queue", slug: "slow-work-belongs-on-a-queue", type: "article", category: "Backend", coverImage: "/covers/post-queues.jpg", publishedAt: "2026-08-12", tags: ["aws", "sqs", "architecture"],
    excerpt: "What building an email platform taught me about keeping requests fast: accept the work, put it on a queue, and let a worker do the heavy lifting.",
    body: p(`
<p>When a user clicks “Send campaign”, they don't need to wait while thousands of emails go out. They need to know the campaign was <strong>accepted</strong>. Everything else can happen in the background.</p>
<h2>Accept, enqueue, respond</h2>
<p>The API validates the request, records the campaign, and pushes a message onto Amazon SQS:</p>
<pre><code class="language-ts">import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

const sqs = new SQSClient({ region: process.env.AWS_REGION });

export async function enqueueCampaign(campaignId: string) {
  await sqs.send(new SendMessageCommand({
    QueueUrl: process.env.CAMPAIGN_QUEUE_URL,
    MessageBody: JSON.stringify({ campaignId }),
  }));
}</code></pre>
<h2>Let a worker do the heavy lifting</h2>
<p>A worker picks messages up, sends in batches that respect provider rate limits, and writes a log entry for every recipient. If it crashes halfway, the message becomes visible again and another worker continues.</p>
<h2>Make it safe to retry</h2>
<p>Queues deliver <em>at least once</em>, so every step has to be idempotent: check whether a recipient was already sent to before sending again. That one rule is what makes the whole design reliable.</p>
<ul><li>Requests stay fast, even for huge sends</li><li>Failures retry automatically</li><li>You get a complete delivery log for free</li></ul>`) }),
  post({ title: "A small service and repository pattern for Express", slug: "service-repository-pattern-express", type: "blog", category: "Backend", coverImage: "/covers/post-sqs.jpg", publishedAt: "2026-07-03", tags: ["typescript", "express", "architecture"],
    excerpt: "Controllers that only talk HTTP, services that hold the rules, repositories that hold the queries — and why that split pays off quickly.",
    body: p(`
<p>I like backends where each layer has one job. Here's the smallest version of the structure I use in most projects.</p>
<h2>Repository: data access only</h2>
<pre><code class="language-ts">export class InvoiceRepository {
  findById(id: string) { return Invoice.findById(id).lean(); }
  create(data: NewInvoice) { return Invoice.create(data); }
}</code></pre>
<h2>Service: the business rules</h2>
<pre><code class="language-ts">export class InvoiceService {
  constructor(private repo = new InvoiceRepository()) {}

  async create(input: NewInvoice) {
    if (input.items.length === 0) throw new AppError(400, "Add at least one item");
    const total = input.items.reduce((sum, i) =&gt; sum + i.qty * i.price, 0);
    return this.repo.create({ ...input, total });
  }
}</code></pre>
<h2>Controller: HTTP in, HTTP out</h2>
<pre><code class="language-ts">router.post("/invoices", validate(invoiceSchema), async (req, res) =&gt; {
  res.status(201).json(await service.create(req.body));
});</code></pre>
<p>The result: rules are testable without HTTP, queries can change without touching business logic, and a new developer can find things six months later.</p>`) }),
];
