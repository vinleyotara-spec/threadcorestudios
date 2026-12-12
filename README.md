# Threadcore Studios website

Marketing and enquiry website for a creative printing, branding, embroidery and uniforms studio.
Built with Next.js (App Router), TypeScript, Tailwind CSS, Lucide icons and Supabase.

**MVP scope:** brand presentation, service discovery, portfolio, quote requests, WhatsApp contact.
No accounts, cart, checkout or payments (see [Roadmap](#roadmap)).

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:3000
```

Other commands: `npm run build`, `npm run start`, `npm run lint`.

## Environment variables

See [.env.example](.env.example). Everything is optional for browsing the site; the quote and
contact forms need Supabase.

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public | Canonical URL for SEO, sitemap, share previews |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | public | WhatsApp number, digits only, international format |
| `SUPABASE_URL` | server | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | server | Service-role key. **Secret.** Used only in API routes |
| `SUPABASE_ARTWORK_BUCKET` | server | Storage bucket name (default `enquiry-artwork`) |
| `RESEND_API_KEY`, `NOTIFY_EMAIL_TO`, `NOTIFY_EMAIL_FROM` | server | Optional email alert for each enquiry |

The service-role key is never sent to the browser: `lib/supabase.ts` imports `server-only`, so
importing it from a client component fails the build.

## Supabase setup

1. Create a project at supabase.com.
2. Open **SQL Editor**, paste the contents of [supabase/schema.sql](supabase/schema.sql) and run it.
   This creates the tables (`services`, `portfolio_projects`, `enquiries`, `contact_messages`),
   Row Level Security, and the private `enquiry-artwork` storage bucket.
3. Copy **Project URL** and the **service_role** key from *Project Settings -> API* into
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Submit a test quote on the site, then check *Table Editor -> enquiries*.

Enquiries and contact messages have no public access: only the server can read or write them.
View them in the Supabase dashboard (a proper admin screen is Phase 4).

**Until Supabase is configured**, the quote and contact forms show a friendly message and offer to
send the details on WhatsApp instead. Nothing is silently lost.

## Messaging your clients (admin area)

`/admin` is the studio's back office: website enquiries, the client list, and WhatsApp offers addressed to each client
by name. Screens: **Overview**, **Enquiries**, **Clients**, **Send an offer**, **Saved messages** and **History**.

### One-time set-up

1. **Database.** In the Supabase SQL Editor run [supabase/messaging.sql](supabase/messaging.sql) (after `schema.sql`).
   It creates `clients`, `campaigns`, `message_log` and `message_templates`, all private. Client numbers live only in
   Supabase, never in this (public) repository.
2. **Admin sign-in.** In Vercel add `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` (see `.env.example`), then redeploy.
   A sign-in lasts 30 days per device.
3. **Optional: automatic WhatsApp (Meta Cloud API).** Not needed for one-by-one sending. Needs a Meta Business account,
   a verified business, and a phone number registered to the API (a number used in the normal WhatsApp app must be
   migrated unless you use Meta's coexistence option). Create a **Marketing** template with exactly two variables and
   get it approved, for example:

   > Hi {{1}}, {{2}} Reply STOP to opt out.

   Then set `WHATSAPP_TOKEN` (a permanent System User token), `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`,
   and optionally `WHATSAPP_TEMPLATE_PREVIEW` with the template text above.

### Using it

- **Enquiries:** every quote request and contact message from the website. Set a status (New, Contacted, Quote sent,
  Won, Lost), **Reply on WhatsApp** with the client's name already typed, call, email, open uploaded artwork, and
  **Save as client** so they get future offers.
- **Clients:** import a Google Contacts CSV (names stay as saved) or add people one by one. **Call them** sets the name
  used in messages. **WhatsApp** opens a chat with that client. **Opt out** removes them from every offer.
  **Export to CSV** downloads a backup.
- **Send an offer:** pick everyone or one group, write the offer with `{first_name}` or `{name}` (or load a saved
  message), **Preview and check**, then choose:
  - **One by one from my phone** (works now, free): each client appears in turn with their message; tap
    **Open WhatsApp**, press send, then **Sent – next client**. You can add a personal line before opening.
  - **Automatically** (only once the Meta API is connected): sent in small batches; each message is claimed before it
    goes out, so nothing is sent twice.
- **Saved messages:** reusable offers, with starter examples.
- **History:** who got each offer; continue an unfinished one; retry failed automatic messages.

### Rules to keep (Kenya and WhatsApp)

- Only message people who have dealt with you or agreed to hear from you, and always honour a request to stop
  (Data Protection Act, 2019). Include an opt-out line such as "Reply STOP to opt out".
- WhatsApp can lower your sending limits or block the number if many people report or block you. Fewer, relevant
  offers beat frequent blasts.
- Replies of "STOP" are not detected automatically yet: when someone replies STOP, mark them **Opt out** in Clients.

## Project structure

```
app/
  page.tsx                  Home
  services/page.tsx         Services (expandable categories)
  services/[slug]/page.tsx  Individual service
  portfolio/page.tsx        Our Work (filterable gallery)
  about/page.tsx            About
  contact/page.tsx          Contact
  quote/page.tsx            Request a Quote
  api/quote/route.ts        Quote submission (validation, upload, save, notify)
  api/contact/route.ts      Contact form submission
  layout.tsx, globals.css   Shell, fonts, colour tokens
  sitemap.ts, robots.ts, opengraph-image.tsx, icon.svg, not-found.tsx, error.tsx
components/
  layout/    Navbar (with Industries dropdown), Footer
  home/      Hero, ValueSection, SolutionsSection, ClientLogos (billboard), Testimonials, GetStarted, YouMightAlsoLike, HowItWorks, FAQ
  services/  ServiceCard, ServiceGrid, ServiceAccordion
  portfolio/ PortfolioCard, PortfolioGallery
  forms/     QuoteForm, ContactForm, fields
  shared/    Button, CTASection, Container, Logo, PageHeader, SectionHeading,
             StatusBadge, WhatsAppButton, WhatsAppLink
lib/
  config.ts       ** Business name, contact details, social links, navigation **
  services.ts     ** Service categories and services (data) **
  portfolio.ts    ** Portfolio projects and filters (data) **
  content.ts      ** Editable page copy (hero, why choose us, how it works, about) **
  validation.ts   Shared client + server validation, upload rules
  whatsapp.ts     WhatsApp link and message builders
  supabase.ts, notify.ts, rate-limit.ts, seo.ts, utils.ts
types/index.ts
supabase/schema.sql
scripts/generate-placeholders.mjs   Generates the temporary placeholder images
public/images/placeholders/         Temporary illustrations (replace with real photos)
```

## Homepage format

The homepage follows the structure in `app/page.tsx` (it also has **Explore all categories** after the hero and a **Made by Threadcore** photo gallery before the customers): Hero with a single "Get started" button, **The value of our
solutions**, **Our solutions** (three cards), **Our customers** (scrolling logos + testimonials), **Get started today!**
(form, phone, WhatsApp) and **You might also like** (three tiles), then the footer. The header's "Get Started" button
jumps to the form (`/#get-started`). Copy for these sections is in `lib/content.ts`; testimonials live in `lib/testimonials.ts`
(hidden until you add real ones). Extra pages: `/customers` and `/faq`.

## Service order

The site presents the four pillars in this order everywhere (services page, homepage cards, footer, quote form, portfolio filters):
**Printing, Branding, Embroidery, Uniforms**, followed by promotional products, corporate gifts and custom products. The order is
each category's `display_order` in `lib/services.ts`; change the numbers to rearrange it. Display names ("Branding", "Uniforms") are
the `name` fields; URLs keep their original slugs.

## How to change things

### Business name, contact details, social links
Edit [lib/config.ts](lib/config.ts). The name appears in the navbar, footer, page titles, emails and
WhatsApp messages. Set the WhatsApp number with `NEXT_PUBLIC_WHATSAPP_NUMBER`. Delete a social
link entry to hide it.

### Colours
Edit the `BRAND TOKENS` at the top of [app/globals.css](app/globals.css). The site uses a neutral
base plus one accent: change `--brand-accent` (and `-strong` / `-soft`) to rebrand. Keep the accent
dark enough for white text on it (WCAG AA, 4.5:1).

### Logo
The logo is rebuilt as clean vectors from the supplied artwork: a slanted navy **T**, a needle, and an orange thread loop,
with the wordmark in Poppins ExtraBold. Palette: navy `#0A2459` and orange `#FC7E18`, tagline "We Print Your Identity".

- `python3 scripts/build-logo.py` regenerates every SVG in `public/brand/` (text is converted to outlines, so printers and
  embroidery digitisers need no fonts), `lib/logo-geometry.ts` and the favicon. It needs `pip install fonttools uharfbuzz`.
- `python3 scripts/export-brand.py` renders the PNGs, the 512px profile picture and the Apple icon (needs Google Chrome).
- On the site, the header and footer use [components/shared/Logo.tsx](components/shared/Logo.tsx) and
  [LogoMark.tsx](components/shared/LogoMark.tsx). The wordmark there is live text taken from `siteConfig.name`.

Files in `public/brand/`: `threadcore-logo` (mark + name), `-full` (adds tagline and the four services), `-reversed`
(for dark backgrounds), `-navy` / `-white` (one colour, for stamps, vinyl and single-colour print), and `threadcore-mark*`
(icon only). Each has an `.svg`; the main ones also have a `.png`.

### Logo files and brand board
`public/brand/` also holds `threadcore-brand-board.png`: colours, typography, clear space, minimum sizes and the
logo applied to cards, labels, caps, polos, totes, signage and app icons. Share it with anyone producing your branded items.

### FAQ and downloads
Edit the FAQ in `lib/faq.ts` (it also feeds Google's FAQ rich results). The uniform size sheet is
`public/downloads/threadcore-uniform-size-sheet.csv`; link more helpers per category through `resources` in `lib/services.ts`.

### Clients
`lib/clients.ts` lists the businesses you have worked for. They appear as plain text names in the "Clients we have worked with"
strip on the homepage (the strip is hidden if the list is empty). Only add a logo with that client's permission: it is their
trademark and implies a relationship. Remove any name you are not comfortable showing.

### Services
Edit [lib/services.ts](lib/services.ts). Add an object to `services` and it appears on the Services
page, gets its own `/services/<slug>` page, joins the quote form's product list and the sitemap.
- `status`: `active`, `coming_soon` (shown with a "Coming soon" badge, CTA becomes "Ask about this") or `inactive` (hidden everywhere). All services are currently `active`.
- To add a whole new line of business (e.g. Packaging), add an entry to `serviceCategories`, then
  services whose `category` is its slug. Categories marked `coming_soon` are grouped under
  "Future services"; set one to `active` and it gets its own section automatically.
- `standalone: true` on a category gives it its own section on the Services page even while `coming_soon`
  (used by Uniforms). `requestChecklist` replaces the default "What to include in your request" list.
- **Uniforms** (corporate, healthcare, security, safari and tour, sports, industrial and religious uniforms) is live. It also has its own homepage section, `components/home/ApparelManufacturing.tsx`, built from the same data.
- There are no prices anywhere: all pricing is by quotation.

### Portfolio
Edit [lib/portfolio.ts](lib/portfolio.ts). Every project is a photo of a real job. Add a filter tab by adding to
`portfolioCategories`; tabs with no projects are hidden.

### Real work photos
Photos of actual jobs live in `public/images/work/`. Crop new photos to about 4:3 so they fill the cards, use each
photo in one place only, and only publish photos you took or have the right to use. Photos that show a client's logo
are best shown with that client's OK.

### Illustrations vs real work
Some images are **illustrations** (AI-generated pictures in `public/images/illustrations/`), not photos of real jobs. Set
`imageIsIllustration: true` (services) or `isIllustration: true` (portfolio) and the site labels them "Illustration" and adds
an honest caption. When you have real photos, replace the image path and delete the flag. Never present an illustration
as a completed client job.

### Photo quality
Put each original photo in `assets/photo-originals/work/` and run `python3 scripts/enhance-photos.py name.jpg`
(needs `pip install opencv-python-headless numpy`). It cleans noise, enlarges small photos (at most 2x), balances
exposure and sharpens, writing to `public/images/work/`. Originals are never changed. Phone originals sent without
WhatsApp compression give far better results than any processing.

### Page copy
Edit [lib/content.ts](lib/content.ts). The About page copy is placeholder text with no invented
history, awards or statistics.

### Replacing placeholder images
1. Put real photos in `public/images/` (JPG/PNG/WebP; Next optimises them automatically).
2. Update the `image` path of each service/category/project, and the three hero tiles in
   `components/home/Hero.tsx`.
3. Once nothing references them, delete `public/images/placeholders/` and `scripts/generate-placeholders.mjs`.

### Moving data into Supabase later
Everything reads data through the async functions at the bottom of `lib/services.ts` and
`lib/portfolio.ts`. Replace their bodies with Supabase queries (the tables already exist) and no
page or component needs to change.

## Quote and contact forms: how they are protected

- Validation runs in the browser (instant feedback) **and** on the server (the real check).
- Uploads: JPG, PNG, WebP or PDF, max 4 MB (the limit of Vercel's request body). The server checks
  the declared type, the size **and the file's actual first bytes**, so renamed files are rejected.
- Files go to a private bucket; the notification email contains a signed link valid for 7 days.
- Spam: a hidden honeypot field, a minimum fill time, and a limit of 5 submissions per IP per hour.
  The rate limiter is in-memory, so on serverless it is best-effort. For stronger protection add
  Vercel WAF rate limiting or a shared store (Upstash Redis) behind `lib/rate-limit.ts`.
- The service-role key lives only on the server. Table access has Row Level Security on.

## Deploying

The project is connected to Vercel and GitHub: every push to `main` deploys. Add the environment
variables above in *Vercel -> Project -> Settings -> Environment Variables*, then redeploy.
To use `threadcorestudios.com`, add it under *Settings -> Domains* and create the DNS records
Vercel shows at your domain registrar.

## Roadmap

The architecture leaves room for these later phases (none are built yet):

1. **Online shop:** product catalogue, variations, customisation options, cart, payments.
2. **Customer accounts:** login, order history and tracking, repeat orders.
3. **Admin dashboard:** manage services, portfolio, enquiries, quotations and orders.
4. **Expansion:** new product categories, corporate accounts, bulk orders, packaging and signage.

## Outstanding before launch

- [x] Phone and WhatsApp number set (+254 714 282 240) in `lib/config.ts`.
- [x] Studio address and opening hours set (Greencourt Plaza, Latema Road, Mon to Sat 8 AM to 5 PM).
- [x] TikTok linked (@threadcorestudios).
- [ ] Add Instagram and Facebook links in `lib/config.ts` (hidden until then), and replace the placeholder email.
- [ ] Run `supabase/schema.sql` and set the Supabase variables (forms don't save until you do).
- [ ] Optional: set the Resend variables for email alerts.
- [ ] Replace the remaining placeholder service images with real photography.
- [ ] Replace the temporary wordmark with the real logo; review the About copy.
- [ ] Point `threadcorestudios.com` DNS at Vercel.
