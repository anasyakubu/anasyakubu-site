/**
 * Built-in pages and menus. Used when the API is unreachable and as the
 * source of the server seed. After seeding, edit everything in Admin → Pages.
 */
import type { NavData, NavItem, Page, PageSection } from "../lib/types";
import { getSectionDef } from "./sections";

let n = 0;
const sec = (type: string, data: Record<string, any> = {}): PageSection => ({ id: `d${++n}`, type, hidden: false, data: { ...(getSectionDef(type)?.defaults || {}), ...data } });
/** seoTitle: the <title> for search results (the site name is appended). Keep titles ≤ 60 characters
 *  and descriptions 120–160, written for a person deciding whether to click. */
const page = (title: string, slug: string, description: string, sections: PageSection[], extra: Partial<Page> & { seoTitle?: string } = {}): Page => {
  const { seoTitle, ...rest } = extra;
  return { title, slug, isHome: slug === "home", isPublished: true, seo: { title: slug === "home" ? "" : seoTitle || title, description, image: "" }, sections, ...rest };
};

const STACK = [
  { icon: "code-xml", title: "Languages", items: "TypeScript\nJavaScript\nPython\nPHP\nHTML\nCSS" },
  { icon: "server", title: "Backend", items: "Node.js\nExpress.js\nREST APIs\nMVC\nService / Repository\nOOP & SOLID" },
  { icon: "database", title: "Databases", items: "MongoDB\nMySQL\nPostgreSQL / Supabase" },
  { icon: "cloud", title: "Cloud & infrastructure", items: "AWS S3\nAWS SES\nAWS SQS\nAWS Lambda\nCloudFront\nBedrock\nVercel\nNetlify\ncPanel\nGCP" },
  { icon: "layout-template", title: "Frontend", items: "React\nNext.js\nVite\nTailwind CSS\nZustand" },
  { icon: "shield-check", title: "Auth & security", items: "JWT\nRole-based access\nAPI keys\nSessions\nZod validation" },
  { icon: "credit-card", title: "Payments", items: "Paystack\nFlutterwave\nStripe\nMonnify\nMoneypoint" },
  { icon: "sparkles", title: "AI", items: "OpenAI\nAnthropic\nDeepSeek\nAmazon Bedrock\nRAG\nPinecone" },
  { icon: "wrench", title: "Tools", items: "Git & GitHub\nPostman\nSwagger\nVS Code\nnpm\nAWS Console" },
];
const EXPERIENCE = [
  { role: "Junior Full-Stack Developer", org: "NYM Technologies Limited", period: "Jan 2024 – Present", location: "Kano · Full-time", current: true,
    text: "Building and maintaining software for real organisational workflows — school management, attendance, inventory and business applications — with an increasing focus on backend systems and architecture.",
    points: "Backend APIs\nFrontend interfaces\nDatabases\nIntegrations\nAuthentication\nDeployment\nProduction support" },
  { role: "Technical Lead", org: "AWS Cloud Club BUK · AWS Student Builder Group", period: "Community", location: "Bayero University Kano", current: true,
    text: "Helping students understand cloud and practical software development through sessions like “Cloud Computing 101 — What AWS Really Is” and community projects such as the event gallery.",
    points: "Cloud computing\nAWS fundamentals\nBackend\nDevOps concepts\nMentoring" },
  { role: "Full-Stack Development Intern", org: "NYM Technologies Limited", period: "Oct 2022 – Dec 2023", location: "Kano", current: false,
    text: "Frontend and backend development, API integration, debugging and working inside an existing team with Git.", points: "Frontend\nBackend\nAPI integration\nGit workflows" },
  { role: "Frontend Development Intern", org: "NYM Technologies Limited", period: "May 2021 – Mar 2022", location: "Kano", current: false,
    text: "Where it started: HTML, CSS, JavaScript, responsive design and React — the foundation for everything since.", points: "HTML & CSS\nJavaScript\nReact\nResponsive design" },
  { role: "B.Sc. Information Technology", org: "Bayero University Kano", period: "Class of 2026", location: "Education", current: true,
    text: "Software engineering, web and mobile development, networks and security, databases and cloud computing. Final-year project: an AI-assisted code review and technical-debt detection system.", points: "Final-year project\nSoftware engineering\nCloud computing" },
];
const PRINCIPLES = [
  { icon: "target", title: "Simplicity first", text: "Solutions that are understandable, maintainable and appropriate for the problem.", href: "" },
  { icon: "scale", title: "Scale, without over-engineering", text: "A solid architecture first; complexity only when the requirements justify it.", href: "" },
  { icon: "bot", title: "Automate repetitive work", text: "If software can reliably handle a process, it probably should.", href: "" },
  { icon: "hammer", title: "Learn by building", text: "My strongest lessons came from shipping, debugging and running real systems.", href: "" },
  { icon: "puzzle", title: "Technology serves the problem", text: "The right tool beats the newest tool — every time.", href: "" },
  { icon: "book-open", title: "Teach to understand", text: "Explaining things clearly forces me to understand them deeply.", href: "" },
];
const QUESTIONS = [
  { icon: "users", title: "Users", text: "Who is actually using the system?", href: "" },
  { icon: "scroll-text", title: "Business logic", text: "What rules should the software enforce?", href: "" },
  { icon: "network", title: "Architecture", text: "How should the parts of the system communicate?", href: "" },
  { icon: "database", title: "Data", text: "How is information stored, validated, retrieved and protected?", href: "" },
  { icon: "cloud", title: "Infrastructure", text: "Where should it run, and which cloud services should it use?", href: "" },
  { icon: "life-buoy", title: "Reliability", text: "What happens when a service fails?", href: "" },
  { icon: "lock", title: "Security", text: "Who can access what?", href: "" },
  { icon: "gauge", title: "Performance", text: "What happens when the number of users grows?", href: "" },
  { icon: "file-code", title: "Maintainability", text: "Will another developer understand this in six months?", href: "" },
];
const PROCESS = [
  { title: "Problem", text: "Understand what's really needed — and for whom." },
  { title: "Requirements & architecture", text: "Data, APIs, auth, integrations and where it all runs." },
  { title: "Build & test", text: "Clean, layered code with validation and error handling." },
  { title: "Deploy & improve", text: "Ship to production, watch it, and keep making it better." },
];
const CTA = sec("cta", {});

// Search titles for the main pages (the site name is added after each).
const SEO_TITLES: Record<string, string> = {
  about: "About Anas Yakubu, Backend & Cloud Engineer in Nigeria",
  work: "Projects & Case Studies: SaaS, Payments, AI Tools",
  services: "Backend, API & Cloud Engineering Services",
  writing: "Writing on Backend & Cloud Engineering",
  contact: "Contact: Hire a Backend & Cloud Engineer",
  book: "Book a Call: Consultations & Architecture Reviews",
  privacy: "Privacy Policy",
};

export const DEFAULT_PAGES: Page[] = [
  page("Home", "home", "Anas Yakubu is a backend and cloud engineer in Kano, Nigeria, building APIs, SaaS products, payment systems and AI-powered developer tools.", [
    sec("hero", {
      eyebrow: "Backend · Cloud · Software", title: "I build software that works", titleAccent: "beyond the interface.",
      text: "Backend engineer, cloud engineer and software developer from Nigeria — building APIs, scalable systems, cloud infrastructure and AI-powered products that solve real problems.",
      primaryLabel: "View projects", primaryHref: "/work", secondaryLabel: "Let's work together", secondaryHref: "/contact",
      stickers: [{ label: "TypeScript", color: "sun", icon: "code-xml" }, { label: "AWS", color: "rose", icon: "cloud" }, { label: "Node.js", color: "paper", icon: "server" }, { label: "APIs", color: "sun", icon: "plug" }],
      stats: [{ value: "2021", label: "Shipping since" }, { value: "200+", label: "Daily Invoice users" }, { value: "1M+", label: "Logs handled" }, { value: "10+", label: "Products & builds" }],
    }),
    sec("marquee", { items: "Backend engineering\nCloud engineering\nREST APIs\nSaaS products\nAWS\nTypeScript\nAI-powered software\nSystem architecture" }),
    sec("statement", { eyebrow: "What makes my work different", text: "I don't just want to write code. I want to understand *the system behind the code* — users, rules, data, infrastructure and what happens when things fail." }),
    sec("projects", { eyebrow: "Selected work", title: "Products I've", titleAccent: "designed & built.", intro: "SaaS platforms, payment infrastructure, AI developer tools and community software — from the database up.", featuredOnly: true, limit: 4, layout: "showcase", buttonLabel: "All projects", buttonHref: "/work" }),
    sec("services", { _bg: "subtle", eyebrow: "What I do", title: "Backend, cloud", titleAccent: "& everything in between.", featuredOnly: true, limit: 6, buttonLabel: "All services", buttonHref: "/services" }),
    sec("github", { eyebrow: "Open source", title: "Shipping in", titleAccent: "public.", intro: "Live from GitHub — contributions over the last year and what I've been pushing lately." }),
    sec("presence", { intro: "I work remotely with founders and teams across time zones, with a few hours of overlap for calls and quick replies." }),
    sec("posts", { eyebrow: "Writing", title: "Notes from", titleAccent: "the terminal.", intro: "Backend patterns, cloud lessons and things I learned the hard way.", limit: 3, buttonLabel: "Read all posts", buttonHref: "/writing" }),
    CTA,
  ]),

  page("About", "about", "Backend and cloud engineer from Kano, Nigeria, and final-year IT student at Bayero University Kano. How I work, what I use, and what I've built.", [
    sec("pageHero", { eyebrow: "About me", title: "Hi, I'm Anas —", titleAccent: "I build systems, not just screens.",
      text: "I'm a software engineer from Nigeria focused on backend engineering, cloud technologies, APIs, system architecture and full-stack development. I'm completing my B.Sc. in Information Technology at Bayero University Kano while building real products under Daily Labs.",
      primaryLabel: "Get in touch", primaryHref: "/contact", secondaryLabel: "See my work", secondaryHref: "/work", image: "" }),
    sec("split", { title: "From a concept", titleAccent: "to a working product.", imageStyle: "cutout", image: "/brand/me.png", imageCaption: "Kano, Nigeria",
      body: "<p>My work usually starts with understanding a problem, then thinking about how the entire system should work — from the database and APIs to authentication, business logic, cloud services, frontend, background jobs, integrations, deployment and monitoring.</p><p>I've worked on school management, voting systems, communication platforms, financial management, billing, regulatory compliance, education, AI-powered tools and developer tooling. I particularly enjoy systems with multiple services, integrations, business rules, asynchronous jobs and real-world data flows to think about.</p>",
      points: "Requirements & system design\nDatabase design\nREST APIs & auth\nThird-party integrations\nCloud infrastructure\nDeployment & debugging" }),
    sec("marquee", { _bg: "sun", items: "TypeScript\nNode.js\nExpress\nReact\nMongoDB\nAWS\nPython\nNext.js\nTailwind" , reverse: true }),
    sec("features", { eyebrow: "How I think", title: "Questions I ask", titleAccent: "on every project.", columns: "3", style: "cards", items: QUESTIONS }),
    sec("process", { _bg: "subtle", eyebrow: "Engineering approach", title: "Problem first,", titleAccent: "technology second.", steps: PROCESS }),
    sec("experience", { _anchor: "experience", eyebrow: "Experience", title: "Where I've", titleAccent: "been building.", items: EXPERIENCE }),
    sec("techStack", { _anchor: "stack", _bg: "subtle", eyebrow: "Tech stack", title: "Tools I", titleAccent: "reach for.", intro: "The technologies I use day to day — and the ones I'm actively going deeper on.", groups: STACK }),
    sec("features", { eyebrow: "Philosophy", title: "How I", titleAccent: "like to work.", columns: "3", style: "numbered", items: PRINCIPLES }),
    sec("statement", { _bg: "ink", eyebrow: "Currently exploring", text: "AI agents, *AI-powered developer tools*, RAG, serverless and event-driven systems, and deeper cloud engineering across *AWS and GCP.*" }),
    CTA,
  ]),

  page("Work", "work", "Case studies of SaaS products, payment and messaging infrastructure, AI developer tools and community software built by Anas Yakubu.", [
    sec("pageHero", { eyebrow: "Work", title: "Things I've", titleAccent: "designed & built.", text: "SaaS products, payment and communication infrastructure, AI-powered developer tools, education platforms and community software." }),
    sec("projects", { _spacing: "flush-top", eyebrow: "", title: "", titleAccent: "", layout: "grid", showFilters: true }),
    sec("github", { _bg: "subtle", eyebrow: "On GitHub", title: "More in", titleAccent: "the open.", intro: "" }),
    CTA,
  ]),

  page("Services", "services", "Hire a backend and cloud engineer for APIs, SaaS platforms, cloud infrastructure on AWS, integrations and AI features — scoped, built and maintained.", [
    sec("pageHero", { eyebrow: "Services", title: "Need a backend, an API", titleAccent: "or a whole product?", text: "I help teams and founders design, build and ship reliable software — from a single integration to a complete SaaS platform.", primaryLabel: "Book a call", primaryHref: "/book", secondaryLabel: "Send a message", secondaryHref: "/contact" }),
    sec("services", { _spacing: "flush-top", eyebrow: "", title: "", titleAccent: "", layout: "cards" }),
    sec("process", { _bg: "subtle", eyebrow: "How we'll work", title: "From idea", titleAccent: "to production.", steps: PROCESS }),
    sec("faq", { eyebrow: "FAQ", title: "Good", titleAccent: "questions.", items: [
      { q: "What kind of projects do you take on?", a: "Backend APIs, SaaS products, cloud setup and deployment, payment/email/SMS/AI integrations, and fixing or extending existing applications." },
      { q: "Can you work with my existing codebase?", a: "Yes. A lot of real engineering is in systems that already exist — I'm comfortable reading unfamiliar code, finding the problem and improving it." },
      { q: "Which stack do you use?", a: "Mostly TypeScript, Node.js, Express, React and MongoDB, with AWS (S3, SES, SQS, Lambda, CloudFront, Bedrock) and Vercel. I choose tools based on the problem." },
      { q: "Where are you based?", a: "Kano, Nigeria (WAT, UTC+1). I work remotely with people anywhere." },
    ] }),
    CTA,
  ]),

  page("Writing", "writing", "Articles on backend engineering, Node.js and Express, cloud deployment and building real software products, from lessons learned in production.", [
    sec("pageHero", { eyebrow: "Writing", title: "Notes from", titleAccent: "the terminal.", text: "Backend patterns, cloud lessons, product notes and the occasional thing I learned the hard way." }),
    sec("posts", { _spacing: "flush-top", eyebrow: "", title: "", titleAccent: "", mode: "index", limit: 9 }),
    sec("newsletter", { _bg: "subtle" }),
  ]),

  page("Contact", "contact", "Contact Anas Yakubu about a backend, API, cloud or SaaS project. Send a message with what you're building, or reach me by email and social links.", [
    sec("contact", { eyebrow: "Contact", title: "Let's turn the idea into", titleAccent: "a working system.", intro: "Have a product idea, need a backend API, building a SaaS, or want payments, email, SMS, AI or cloud wired up? Tell me about it.", formTitle: "Send a message" }),
    sec("cta", { style: "green", eyebrow: "Prefer to talk?", title: "Book a", titleAccent: "call instead.", text: "Pick a time that suits you — an intro chat, a project consultation or an architecture review.", primaryLabel: "Book a call", primaryHref: "/book", secondaryLabel: "", secondaryHref: "", showPortrait: true }),
  ]),

  page("Book a call", "book", "Book an intro call, a project consultation or an architecture review with Anas Yakubu. Choose a call type and pick a time that suits you online.", [
    sec("pageHero", { eyebrow: "Book a call", title: "Pick a time", titleAccent: "that suits you.", text: "Choose what you'd like to talk about, then a date and time. You'll get a confirmation email with a calendar invite.", align: "center" }),
    sec("booking", { _spacing: "flush-top", eyebrow: "", title: "", titleAccent: "" }),
  ]),

  page("Privacy", "privacy", "How this website collects, uses and protects information from visitors, contact messages, bookings and newsletter sign-ups.", [
    sec("pageHero", { title: "Privacy", titleAccent: "" }),
    sec("richText", { _spacing: "flush-top", body: "<p>This page explains what information this website collects and how it's used.</p><h2>Information you give me</h2><p>When you send a message, book a call or subscribe to the newsletter, the details you provide are stored so I can respond and provide what you asked for.</p><h2>Analytics</h2><p>The site records anonymous usage information — pages visited, approximate location (country, region and city derived from your IP address), device and browser — to understand how it's used and improve it.</p><h2>Contact</h2><p>Questions about your data? Use the contact page.</p>" }),
  ]),
].map((p) => (SEO_TITLES[p.slug] ? { ...p, seo: { ...p.seo, title: SEO_TITLES[p.slug] } } : p));

const nav = (menu: NavItem["menu"], items: [string, string][]): NavItem[] => items.map(([label, href], i) => ({ _id: `${menu}${i}`, label, href, menu, order: i, isVisible: true, children: [] }));

export const DEFAULT_NAV: NavData = {
  header: nav("header", [["Work", "/work"], ["About", "/about"], ["Services", "/services"], ["Writing", "/writing"], ["Contact", "/contact"]]),
  footerUseful: nav("footerUseful", [["Home", "/"], ["Work", "/work"], ["About", "/about"], ["Services", "/services"], ["Writing", "/writing"]]),
  footerResources: nav("footerResources", [["Book a call", "/book"], ["Contact", "/contact"], ["GitHub", "https://github.com/anasyakubu"], ["Tech stack", "/about#stack"], ["Privacy", "/privacy"]]),
};
