# Keyword strategy

Who the site is for: people hiring a backend or cloud engineer (founders, small teams, agencies, recruiters), mostly in Nigeria and remote-friendly markets, plus developers who find the articles.

No search volumes are quoted here: none were measured. Check demand for the phrases below in Google Search Console (Performance → Queries, once there's data), Google Keyword Planner, or Bing Webmaster Tools' keyword research, and adjust.

## Approach

- **One main intent per page.** Each page targets one cluster; pages don't compete with each other.
- **Name + role is the anchor.** For a personal site, most early traffic is people searching the name, or the name plus a project. Every title carries "Anas Yakubu".
- **Location + role for hiring searches** ("backend engineer Nigeria", "Node.js developer Kano"): used where it's true and natural (About, Home, Services), not repeated everywhere.
- **Long-tail through writing.** Articles target specific problems developers search for ("Express on Vercel cold starts", "queue slow work Node.js"). They bring visitors who later see the services.
- **Case studies for proof searches:** project names ("Daily Pay", "SME Comply") and "<problem> case study".

## Page map

| Page | Primary | Secondary | Intent |
|------|---------|-----------|--------|
| `/` | Anas Yakubu | backend engineer Nigeria, cloud engineer, software developer Kano | Navigational / hire |
| `/about` | Anas Yakubu backend engineer | cloud engineer Kano, Bayero University Kano IT student, Node.js TypeScript developer | Who is he |
| `/work` | Anas Yakubu projects | SaaS case study Nigeria, payment API project, AI code review tool | Proof |
| `/work/<project>` | <project name> | <project> case study, the problem it solves (e.g. "invoice software for small businesses Nigeria") | Proof / brand |
| `/services` | backend development services | API development, cloud engineering services, hire Node.js developer Nigeria | Hire |
| `/services/<service>` | <service> (e.g. "API development services") | the deliverables listed on the page | Hire |
| `/writing` | backend engineering blog | Node.js Express articles, cloud deployment notes | Learn |
| `/writing/<post>` | the post's problem in the reader's words | stack terms used in the post | Learn |
| `/contact` | contact Anas Yakubu | hire backend engineer, backend developer for hire | Hire |
| `/book` | book a call with Anas Yakubu | architecture review, project consultation | Hire |

## Titles and descriptions (built-in defaults)

The site name is added after each title. These are in `client/src/content/defaultSite.ts` and the server seed; **your live database keeps what is already saved**, so copy them in Admin → Pages → (page) → Settings if you want them.

| Page | SEO title | Description |
|------|-----------|-------------|
| About | About Anas Yakubu, Backend & Cloud Engineer in Nigeria | Backend and cloud engineer from Kano, Nigeria, and final-year IT student at Bayero University Kano. How I work, what I use, and what I've built. |
| Work | Projects & Case Studies: SaaS, Payments, AI Tools | Case studies of SaaS products, payment and messaging infrastructure, AI developer tools and community software built by Anas Yakubu. |
| Services | Backend, API & Cloud Engineering Services | Hire a backend and cloud engineer for APIs, SaaS platforms, cloud infrastructure on AWS, integrations and AI features — scoped, built and maintained. |
| Writing | Writing on Backend & Cloud Engineering | Articles on backend engineering, Node.js and Express, cloud deployment and building real software products, from lessons learned in production. |
| Contact | Contact: Hire a Backend & Cloud Engineer | Contact Anas Yakubu about a backend, API, cloud or SaaS project. Send a message with what you're building, or reach me by email and social links. |
| Book a call | Book a Call: Consultations & Architecture Reviews | Book an intro call, a project consultation or an architecture review with Anas Yakubu. Choose a call type and pick a time that suits you online. |
| Home | (site name — tagline) | Anas Yakubu is a backend and cloud engineer in Kano, Nigeria, building APIs, SaaS products, payment systems and AI-powered developer tools. |

## Writing for search, in the CMS

- **Title:** the problem or outcome first, in the words a reader would search; 30–60 characters.
- **Description:** one or two sentences, 110–160 characters, that say what the reader gets. The preview meter turns green in that range.
- **Slug:** short and descriptive (`express-on-vercel`). Don't change slugs of published posts; if you must, the old URL will 404.
- **Headings:** one idea per `##` heading; they become the table of contents and anchor links.
- **Internal links:** link from posts to the relevant service or case study, and from case studies to the posts that explain them.
- **Images:** add alt text in Media (describe the image, don't stuff keywords).

## Ideas for next articles (each targets a specific search)

- Integrating Paystack/Flutterwave webhooks safely in Node.js (from Daily Pay)
- Sending bulk SMS/email reliably with queues (from Daily Reach)
- Multi-tenant SaaS data modelling in MongoDB (from Daily Invoice)
- Building an AI code review bot for pull requests (from AI-Assisted Code Review)
- Running a secure e-voting system for a student association (from NACOS BUK E-Voting)
