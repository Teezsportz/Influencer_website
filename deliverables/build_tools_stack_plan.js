const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, PageOrientation, HeadingLevel, LevelFormat, Header, Footer, PageNumber,
  BorderStyle, PageBreak, TableLayoutType,
} = require("docx");

const FX = 1500; // assumed NGN per USD
const FONT = "Arial";
const NAVY = "1F3A5F", ACCENT = "0F7B6C";

// ---------- DATA ----------
// a = estimated annual USD for the agency (number), null = client-funded / usage-based
const P = { C: "Core", R: "Recommended", O: "Optional", X: "Client-funded" };
const teams = [
  {
    id: "A", name: "Paid Media Team", seats: "5 users",
    intro: "Plans, buys and optimises paid campaigns across Meta, TikTok, Google/YouTube, LinkedIn and X. Most buying platforms are free, so the money goes to tracking, automation and measurement.",
    tools: [
      ["Meta Ads Manager + Business Manager", "Buys Facebook, Instagram, Messenger and WhatsApp (Click-to-WhatsApp) ads; handles audiences, Advantage+ automation, Brand and Conversion Lift studies.", "Free (you pay only for media)", 0, P.C, "Nigeria's cheapest scaled reach. Get client access through Business Manager partner roles, never shared logins. Check whether the ad account can be billed in NGN or needs a USD card."],
      ["TikTok Ads Manager + Business Center", "Buys TikTok ads, including Spark Ads on creator posts, Smart+ campaigns, and reach-and-frequency buys.", "Free (you pay only for media)", 0, P.C, "Essential for Gen Z and music-led campaigns. Pair with TikTok One for creators."],
      ["Google Ads + Ads Editor", "Search, YouTube, Performance Max, Demand Gen and App campaigns; Ads Editor handles bulk changes.", "Free (you pay only for media)", 0, P.C, "Search captures demand for fintech, insurance, education and B2B. YouTube CPVs in Nigeria are very low."],
      ["LinkedIn Campaign Manager & X Ads", "B2B, ABM and professional targeting (LinkedIn); conversation and launch moments (X).", "Free (you pay only for media)", 0, P.C, "LinkedIn CPMs are much higher, so keep audiences tight. X has a small user base but a big PR influence in Nigeria."],
      ["Google Tag Manager + Stape (server-side tagging)", "Manages pixels and tags without developers; server-side tagging recovers conversions lost to browsers and ad blockers and helps consent compliance.", "GTM free; Stape ~$20–$100/mo", 600, P.C, "Supports NDPA consent mode. Better data improves Meta and TikTok optimisation."],
      ["Madgicx or Bïrch (formerly Revealbot)", "Automated rules, budget pacing, creative performance insights and alerts for Meta (and TikTok and Google with Bïrch).", "From ~$99/mo; scales with managed ad spend", 1800, P.R, "Saves buyer hours across many small accounts. Start with one tool on a 3-month trial."],
      ["AppsFlyer or Adjust (mobile measurement partner)", "Attributes app installs and in-app events (KYC complete, first deposit) across ad networks; fraud protection.", "Usage-based; usually licensed by the client", null, P.X, "A must for fintech and app clients. Optimise to deep events, not installs."],
      ["Google DV360 + Campaign Manager 360", "Programmatic display, video and YouTube buying, and unified ad serving and verification.", "Fee is a % of media through a Google partner", null, P.X, "For multinational clients with global contracts. Nigerian open-exchange supply is thin, so use curated deals."],
      ["Smartly.io", "Creative automation and dynamic templates for producing and testing many ad variants on Meta, TikTok and others.", "Enterprise; typically $30k+/yr", null, P.X, "Only when a large client already licenses it globally."],
    ],
  },
  {
    id: "B", name: "Social Media & Community Team", seats: "8 users",
    intro: "Runs content calendars, publishing, community management, social customer care and listening across client brands.",
    tools: [
      ["Meta Business Suite, TikTok Studio, YouTube Studio", "Native scheduling, inbox, insights and post boosting for each platform.", "Free", 0, P.C, "The baseline for every account, and a fallback when third-party tools lag behind API changes."],
      ["Agorapulse (primary management tool)", "Multi-brand publishing calendar, unified inbox (comments, DMs, reviews), approval workflows, team assignment and client-ready reports.", "Professional ~$99–$119/user/mo (annual); 4 power seats", 5400, P.C, "Strong inbox for community management. Lighter alternative: Metricool (~$22–$54/mo per brand group). Enterprise upgrade: Sprout Social (~$199–$399/seat/mo)."],
      ["Brand24 (social listening)", "Tracks brand, competitor and campaign mentions across X, news, blogs, forums and more; sentiment, alerts and share of voice.", "Team/Pro ~$249–$399/mo", 3600, P.R, "Good value for X and Nigerian web coverage. Check Pidgin sentiment by hand, because automated scoring misreads it."],
      ["Meltwater / Talkwalker / Brandwatch", "Enterprise listening plus media monitoring, image recognition, deep historical data and PR workflows.", "Custom; typically $15k–$60k+/yr", null, P.X, "Use the client's global licence where one exists. Meltwater is strong for Nigerian news and PR."],
      ["Later", "Visual Instagram and TikTok planning, link-in-bio, best-time-to-post, UGC collection.", "~$25–$80/mo", 600, P.O, "Useful for fashion, beauty and lifestyle brands with heavy visual grids."],
    ],
  },
  {
    id: "C", name: "Creative & Content Studio", seats: "5 users",
    intro: "Produces social, video and ad creative at the volume Nigerian platforms demand (4–8 variants per ad set, refreshed every 2–4 weeks).",
    tools: [
      ["Canva Teams", "Fast design of social posts, carousels, stories and decks; a Brand Kit per client; templates; Magic Studio AI.", "~$100/user/yr (minimum 3); 15 seats across social and creative", 1500, P.C, "The workhorse for high-volume social creative. Works on modest connections."],
      ["Adobe Creative Cloud Pro", "Professional design, video and retouching (Photoshop, Illustrator, Premiere Pro, After Effects) plus Firefly generative AI.", "~$70–$90/user/mo; 3 seats", 3000, P.C, "For hero and TV-grade work. Firefly is positioned as commercially safe."],
      ["CapCut Pro", "Short-form video editing with TikTok-native templates, auto-captions and effects.", "~$8–$20/user/mo; 5 seats", 900, P.C, "Matches native TikTok and Reels style. Captions matter because many people watch with the sound off."],
      ["Figma Professional", "Design for landing pages, design systems, pitch visuals and prototypes; real-time collaboration.", "~$16–$20/full seat/mo; 2 seats", 450, P.R, "Use for client web and landing-page work and pitch design."],
      ["Midjourney", "AI image generation for concepts, mood boards and ad variants.", "Standard ~$30/mo; 2 seats", 720, P.R, "Check how Nigerian faces, skin tones and settings are represented. Don't depict real celebrities."],
      ["Higgsfield / Runway / Kling (AI video pool)", "AI video generation and editing for ad variants, motion and animatics.", "Credit-based, ~$30–$100/mo shared", 1200, P.R, "Disclose AI-generated people where the platform requires it. Use for animatics and variants, not to replace talent."],
      ["ElevenLabs", "AI voice-over, dubbing and translation for rough cuts and variants.", "Creator/Pro ~$22–$99/mo", 600, P.O, "Under the FG directive on Nigerian models and voice-overs, final ads should use Nigerian voice talent. Use AI voices for drafts only unless ARCON has cleared them."],
      ["Frame.io", "Video review, timestamped feedback and client approval workflows.", "Pro ~$15/member/mo; 5 seats", 900, P.R, "Speeds up client sign-off and keeps an audit trail for ARCON submissions."],
      ["Artlist or Epidemic Sound", "Licensed music and SFX for branded social and ads.", "~$200–$600/yr (business licence)", 400, P.R, "Trending TikTok sounds are often not cleared for brand use, so license music properly."],
    ],
  },
  {
    id: "D", name: "Influencer & Creator Marketing", seats: "2 users",
    intro: "Discovers, vets, contracts and measures creators. In Nigeria, fake-follower checks and audience-location checks are essential.",
    tools: [
      ["TikTok One (Creator Marketplace) + Meta partnership ads", "Native creator discovery with first-party data; Spark and partnership ads that put paid media behind creator posts.", "Free", 0, P.C, "First-party data you can trust; essential for amplifying creator content."],
      ["Modash", "Creator discovery database, fake-follower and audience-location audits, campaign tracking.", "~$199–$499/mo (pay in campaign months)", 3000, P.R, "Confirm the share of each creator's audience that is in Nigeria; many large accounts are inflated."],
      ["HypeAuditor", "Deep audience-quality and fraud audits, market benchmarks, campaign reports.", "Custom; ~$300–$400+/mo", null, P.O, "An alternative to Modash. Pick one, not both."],
      ["CreatorIQ / Traackr", "Enterprise creator relationship management, governance, payments and measurement.", "Enterprise; $30k+/yr", null, P.X, "Only through multinational clients' global licences."],
    ],
  },
  {
    id: "E", name: "Data, Analytics & Reporting", seats: "2–3 users",
    intro: "Builds tracking, dashboards and measurement so every client sees one source of truth and proves ROI.",
    tools: [
      ["Google Analytics 4", "Website and app analytics, conversions, audiences; free BigQuery export.", "Free (GA4 360 for enterprise clients)", 0, P.C, "Configure consent mode for NDPA compliance."],
      ["Looker Studio", "Free dashboards and client reports that combine many data sources.", "Free", 0, P.C, "Standard client reporting layer."],
      ["Windsor.ai", "Data connectors that pull Meta, TikTok, Google, LinkedIn, X, GA4 and more into Looker Studio, Sheets or BigQuery automatically.", "~$98–$198/mo", 1800, P.C, "Affordable for agencies. Alternative: Supermetrics (~$300+/mo for agency tiers)."],
      ["Microsoft Clarity", "Heatmaps, session recordings, rage-click and dead-click detection.", "Free", 0, P.C, "Excellent value for diagnosing landing pages on slow mobile connections."],
      ["Google BigQuery", "Data warehouse for multi-client data, GA4 exports and MMM inputs.", "Pay-as-you-go; usually <$50/mo for agency use", 300, P.R, "Base for advanced analytics and media mix modelling (MMM)."],
      ["Power BI Pro", "Enterprise dashboards matching bank, telco and multinational client standards.", "~$14/user/mo; 3 seats", 500, P.O, "Use when a client's own reporting is in Power BI."],
      ["Meridian (Google) / Robyn (Meta)", "Open-source media mix modelling that measures the incremental impact of each channel, including radio and TV.", "Free (analyst time)", 0, P.R, "Nigerian broadcast data is thin, so triangulate with lift studies and geo tests."],
      ["Platform Brand Lift & Conversion Lift", "Meta, Google/YouTube and TikTok lift studies that measure incremental awareness and sales.", "Free with minimum spend thresholds", 0, P.R, "Check Nigeria spend minimums with the platform reps."],
    ],
  },
  {
    id: "F", name: "Strategy, Insights & Competitive Intelligence", seats: "3 users",
    intro: "Finds insights, tracks competitors and builds the case for pitches and campaign strategy.",
    tools: [
      ["Meta Ad Library, TikTok Creative Center, Google Ads Transparency Center, LinkedIn Ad Library", "See every active competitor ad, trending sounds, hashtags and top-performing ads (filterable to Nigeria).", "Free", 0, P.C, "Use in every pitch and quarterly competitor review."],
      ["Google Trends + DataReportal, NBS, NCC data", "Search demand and seasonality; digital population and market statistics.", "Free", 0, P.C, "Gives Nigeria-specific evidence for decks."],
      ["Semrush (Guru) or Ahrefs", "SEO, keyword and paid search research; competitor traffic and content gaps.", "~$250/mo", 3000, P.R, "Has a Nigeria database. Supports search and content strategy."],
      ["Similarweb", "Website and app traffic estimates and competitor benchmarking.", "Starter ~$125–$199/mo; enterprise custom", 1800, P.O, "Nigerian samples can be thin, so treat the figures as directional."],
      ["Statista", "Market and consumer statistics for decks.", "~$150/mo or ~$2,000/yr", null, P.O, "Buy only if pitch volume justifies it; many Nigerian figures are free from NBS, NCC and CBN."],
      ["GeoPoll / Kantar / Ipsos / NOI Polls", "Primary consumer research, brand tracking and mobile surveys across Nigeria.", "Per study (~$3k–$20k+)", null, P.X, "Build studies into client budgets. GeoPoll reaches beyond Lagos by mobile."],
    ],
  },
  {
    id: "G", name: "CRM, WhatsApp & Messaging", seats: "Shared",
    intro: "Powers WhatsApp-first customer journeys for clients and the agency's own new-business pipeline.",
    tools: [
      ["Respond.io (WhatsApp Business Platform)", "Shared inbox, WhatsApp broadcasts, chatbots and Click-to-WhatsApp ad journeys, with CRM integrations.", "Growth ~$159/mo; Meta per-message fees billed to clients", 1900, P.R, "WhatsApp is Nigeria's default channel. Alternative: Infobip (strong Africa presence, usage-based)."],
      ["HubSpot (agency new-business CRM)", "Pipeline, contacts, email, meeting booking and deal tracking for the agency's own sales.", "Free → Starter ~$20/seat/mo; 4 seats", 960, P.R, "Value alternative: Zoho CRM (~$14–$23/user/mo), which is popular in Nigeria."],
      ["Brevo", "Email and SMS campaigns, automation and transactional email.", "Free → Starter ~$9–$25/mo", 300, P.O, "Email engagement is lower than WhatsApp in Nigeria; use it for B2B and e-commerce."],
      ["Termii / Africa's Talking", "Nigerian SMS, OTP and voice messaging.", "Pay-as-you-go in ₦", null, P.X, "NCC Do-Not-Disturb rules apply to promotional SMS. Use opt-in lists only."],
    ],
  },
  {
    id: "H", name: "Agency-wide Operations, AI & Security", seats: "25 users",
    intro: "Shared productivity, project management, AI and security tools that every team uses.",
    tools: [
      ["Claude Team (AI assistant)", "Strategy, research, copywriting, analysis, briefs and decks; agency knowledge and custom skills (for example the Nigeria Agency Intel skill).", "~$25–$30/user/mo; 25 seats", 7500, P.C, "The biggest productivity lever. Alternative or complement: ChatGPT Business. Have native speakers check Pidgin and local-language copy."],
      ["Google Workspace Business Standard", "Email, Drive, Docs, Sheets, Slides, Meet, Chat, with Gemini included.", "~$14/user/mo; 25 seats", 4200, P.C, "Alternative: Microsoft 365 Business Standard if clients are Microsoft-based."],
      ["ClickUp Business", "Projects, briefs, content calendars, resourcing, time tracking and client approvals.", "~$12/user/mo; 25 seats", 3600, P.C, "Alternatives: monday.com or Asana. Pick one and standardise."],
      ["Slack Pro", "Team and client channels, integrations and alerts from ad and listening tools.", "~$7.25–$8.75/user/mo; 25 seats", 2400, P.O, "Optional: Google Chat (included in Workspace) can replace it to save cost."],
      ["Bitwarden Teams (password manager)", "Secure shared vaults for client logins and 2FA, with access revoked when staff leave.", "~$4/user/mo; 25 seats", 1200, P.C, "Protects client ad accounts, which are a frequent target of hijacking in Nigeria."],
      ["DocuSign or Dropbox Sign", "E-signature for client contracts, creator agreements and SOWs.", "~$25–$45/user/mo; 2 seats", 800, P.R, "Speeds up creator and client contracting."],
    ],
  },
];

// ---------- HELPERS ----------
const fmt = (n) => "$" + n.toLocaleString("en-US");
const ngn = (n) => "₦" + (Math.round(n * FX / 1e6 * 10) / 10).toLocaleString("en-US") + "m";
const prColor = { Core: "D7EFE9", Recommended: "DCE8F5", Optional: "EEEEEE", "Client-funded": "FBEBD0" };
const border = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const borders = { top: border, bottom: border, left: border, right: border };
const margins = { top: 60, bottom: 60, left: 90, right: 90 };

function cell(text, width, opts = {}) {
  const runs = (Array.isArray(text) ? text : [text]).map((t) =>
    typeof t === "string" ? new TextRun({ text: t, font: FONT, size: opts.size || 17, bold: opts.bold, color: opts.color }) : t);
  return new TableCell({
    borders, margins, width: { size: width, type: WidthType.DXA },
    shading: opts.fill ? { fill: opts.fill, type: ShadingType.CLEAR, color: "auto" } : undefined,
    children: [new Paragraph({ alignment: opts.align || AlignmentType.LEFT, children: runs })],
  });
}

function table(widths, header, rows, rowOpts = () => ({})) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, widths[i], { bold: true, color: "FFFFFF", fill: NAVY })) }),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], rowOpts(ri, i, r))) })),
    ],
  });
}

const p = (text, opts = {}) => new Paragraph({ spacing: { after: 120 }, ...opts, children: (Array.isArray(text) ? text : [text]).map((t) => typeof t === "string" ? new TextRun(t) : t) });
const b = (t) => new TextRun({ text: t, bold: true });
const bullet = (parts) => new Paragraph({ numbering: { reference: "bul", level: 0 }, spacing: { after: 60 }, children: (Array.isArray(parts) ? parts : [parts]).map((t) => typeof t === "string" ? new TextRun(t) : t) });
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });

// ---------- TOTALS ----------
const sumBy = (tools, pr) => tools.filter((t) => pr.includes(t[4]) && t[3]).reduce((a, t) => a + t[3], 0);
const teamTotals = teams.map((tm) => ({ name: tm.name, core: sumBy(tm.tools, [P.C]), rec: sumBy(tm.tools, [P.R]), opt: sumBy(tm.tools, [P.O]) }));
const T = teamTotals.reduce((a, t) => ({ core: a.core + t.core, rec: a.rec + t.rec, opt: a.opt + t.opt }), { core: 0, rec: 0, opt: 0 });
const toolCount = teams.reduce((a, t) => a + t.tools.length, 0);

// ---------- CONTENT ----------
const W = [2150, 3700, 2600, 1250, 1450, 3672]; // = 14822
const children = [];

// Cover
children.push(
  new Paragraph({ spacing: { before: 1800, after: 120 }, children: [new TextRun({ text: "AGENCY TOOLS STACK PLAN 2026", font: FONT, size: 56, bold: true, color: NAVY })] }),
  new Paragraph({ spacing: { after: 360 }, children: [new TextRun({ text: "Recommended technology stack for the Paid Media, Social Media, Creative, Influencer, Data, Strategy and Operations teams", font: FONT, size: 28, color: ACCENT })] }),
  new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 6 } }, children: [] }),
  p([b("Prepared by: "), new TextRun("Product Office")], { spacing: { before: 240, after: 60 } }),
  p([b("Date: "), new TextRun("December 2026")], { spacing: { after: 60 } }),
  p([b("Scope: "), new TextRun(`${toolCount} tools across 8 functional areas, for a digital agency of about 25 people serving Nigerian and multinational clients`)], { spacing: { after: 60 } }),
  p([b("Currency: "), new TextRun(`USD list prices (how vendors bill), with Naira equivalents at an assumed ₦${FX.toLocaleString()}/$1. Update to the rate on the day of purchase.`)], { spacing: { after: 60 } }),
  new Paragraph({ children: [new PageBreak()] }),
);

// 1. Executive summary
children.push(
  h1("1. Executive summary"),
  p("This plan standardises the agency's tools for 2026 so every team works from one connected stack. That means faster delivery, cleaner client reporting, fewer overlapping subscriptions, and compliance with Nigerian data and advertising rules. Most ad-buying platforms are free, so the investment goes to the things that grow output and prove results: creative production, social management and listening, data connectors, AI, and security."),
  p([b("Recommended investment (estimated annual software cost for a 25-person agency):")]),
);
children.push(table([4200, 3300, 3300, 4022], ["Budget level", "Annual (USD)", "Annual (NGN, at assumed rate)", "What it covers"], [
  ["Core stack", fmt(T.core), ngn(T.core), "Minimum needed to run every team professionally"],
  ["Core + Recommended (proposed)", fmt(T.core + T.rec), ngn(T.core + T.rec), "Proposed 2026 budget: adds automation, listening, influencer vetting, AI creative and CRM"],
  ["Full stack incl. Optional", fmt(T.core + T.rec + T.opt), ngn(T.core + T.rec + T.opt), "Adds nice-to-have tools, to be bought as client demand justifies"],
], (ri) => ri === 1 ? { fill: "DCE8F5", bold: true } : {}));
children.push(
  p("", { spacing: { after: 60 } }),
  p([b("Key recommendations")]),
  bullet([b("Standardise on one tool per job: "), new TextRun("Agorapulse for social management, ClickUp for projects, Windsor.ai with Looker Studio for reporting, and Canva plus Adobe for creative. Cut duplicate subscriptions.")]),
  bullet([b("Make AI a core tool for every staff member: "), new TextRun("Claude Team seats, with an AI creative pool (Midjourney, Higgsfield, Runway), governed by disclosure and Nigerian-talent rules.")]),
  bullet([b("Invest in measurement: "), new TextRun("server-side tagging, automated dashboards, lift studies and open-source MMM, so the agency can prove incremental results rather than report vanity metrics.")]),
  bullet([b("Charge enterprise tools to clients: "), new TextRun("Brandwatch, Meltwater, DV360, CreatorIQ and mobile measurement partners should be client-licensed or recharged, not carried as agency overhead.")]),
  bullet([b("Solve payments and FX centrally: "), new TextRun("use one finance-controlled USD payment route, pay annually where it brings a 15–20% discount, and keep a 10% FX buffer.")]),
  bullet([b("Build compliance in: "), new TextRun("data processing agreements (NDPA) with every vendor that holds personal data; ARCON vetting time built into project timelines in ClickUp.")]),
);

// 2. Selection criteria
children.push(
  h1("2. How tools were selected"),
  p("Each tool was scored against six criteria, weighted for an agency operating in Nigeria:"),
);
children.push(table([3200, 11622], ["Criterion", "What we checked"], [
  ["1. Job fit & output", "Does it materially speed up delivery or improve results for the team that uses it?"],
  ["2. Nigeria fit", "Coverage of Nigerian platforms and sources (X, Nairaland, Nigerian news, TikTok NG); Pidgin and local-language handling; performance on mobile and modest bandwidth."],
  ["3. Cost & payment", "Price per seat or brand; whether it can be paid from Nigeria (USD card, virtual dollar card, invoice); annual discount; FX exposure."],
  ["4. Integration", "Connects to Meta, TikTok, Google, GA4, Looker Studio and the rest of the stack, avoiding data silos."],
  ["5. Compliance & security", "NDPA readiness (data processing agreement, transfer safeguards), SSO and 2FA, role-based access to client accounts."],
  ["6. Scalability", "Moves from SME clients to multinational clients without changing tools, or connects to clients' global enterprise licences."],
]));
children.push(
  p("", { spacing: { after: 60 } }),
  p([b("Priority key: "),
    new TextRun({ text: " Core ", shading: { type: ShadingType.CLEAR, fill: prColor.Core, color: "auto" } }), new TextRun(" must-have  "),
    new TextRun({ text: " Recommended ", shading: { type: ShadingType.CLEAR, fill: prColor.Recommended, color: "auto" } }), new TextRun(" adopt in 2026  "),
    new TextRun({ text: " Optional ", shading: { type: ShadingType.CLEAR, fill: prColor.Optional, color: "auto" } }), new TextRun(" buy when needed  "),
    new TextRun({ text: " Client-funded ", shading: { type: ShadingType.CLEAR, fill: prColor["Client-funded"], color: "auto" } }), new TextRun(" client licence or recharge")]),
  new Paragraph({ children: [new PageBreak()] }),
);

// 3. Tools by team
children.push(h1("3. Recommended tools by team"));
children.push(p("Prices are indicative list prices in USD for the plan we recommend. \"Est. annual\" is the estimated agency cost for the seats shown, excluding VAT. Ad media spend is not included."));
teams.forEach((tm, i) => {
  children.push(h2(`3.${i + 1} ${tm.name} (${tm.seats})`));
  children.push(p(tm.intro));
  children.push(table(W, ["Tool", "What the tool does", "Recommended plan & indicative price", "Est. annual (USD)", "Priority", "Nigeria fit / notes"],
    tm.tools.map((t) => [t[0], t[1], t[2], t[3] === null ? "Client / usage" : t[3] === 0 ? "Free" : fmt(t[3]), t[4], t[5]]),
    (ri, ci, r) => ci === 0 ? { bold: true } : ci === 4 ? { fill: prColor[r[4]], bold: true, align: AlignmentType.CENTER } : ci === 3 ? { align: AlignmentType.RIGHT } : {}));
  children.push(p("", { spacing: { after: 120 } }));
});

// 4. Budget summary
children.push(new Paragraph({ children: [new PageBreak()] }), h1("4. Budget summary by team"));
children.push(table([4422, 2600, 2600, 2600, 2600], ["Team", "Core (USD)", "Recommended (USD)", "Optional (USD)", "Proposed: Core + Rec. (USD)"], [
  ...teamTotals.map((t) => [t.name, fmt(t.core), fmt(t.rec), fmt(t.opt), fmt(t.core + t.rec)]),
  ["TOTAL (USD)", fmt(T.core), fmt(T.rec), fmt(T.opt), fmt(T.core + T.rec)],
  [`TOTAL (NGN at ₦${FX.toLocaleString()}/$)`, ngn(T.core), ngn(T.rec), ngn(T.opt), ngn(T.core + T.rec)],
], (ri, ci) => {
  const last = ri >= teamTotals.length;
  return { bold: last || ci === 0, fill: last ? "DCE8F5" : undefined, align: ci === 0 ? AlignmentType.LEFT : AlignmentType.RIGHT };
}));
children.push(
  p("", { spacing: { after: 60 } }),
  p([b("Not included: "), new TextRun("client-funded enterprise tools (listening suites, DV360, CreatorIQ, mobile measurement partners, research studies), ad media spend, WhatsApp and SMS message fees (billed to clients), VAT, and FX bank charges.")]),
  p([b("Cost recovery: "), new TextRun("recharge client-specific seats and usage (for example extra Agorapulse brands, Modash months, Respond.io message fees) in retainers or SOWs as a \"technology and tools\" line item, typically 3–7% of fees.")]),
);

// 5. Roadmap
children.push(h1("5. Rollout roadmap"));
children.push(table([2400, 6200, 6222], ["Phase", "Actions", "Success measure"], [
  ["Phase 1: Foundations (Months 1–2)", "Audit current subscriptions and cancel duplicates. Set up Google Workspace, ClickUp, Bitwarden and Claude Team. Move all client ad-account access to Business Manager partner roles. Choose the payment route and annual billing.", "100% of client logins in the password vault; duplicate tools cancelled; savings logged"],
  ["Phase 2: Core delivery (Months 2–4)", "Roll out Agorapulse, Canva Teams, CapCut and Adobe. Build Windsor.ai and Looker Studio dashboard templates for every client. Implement GTM and server-side tagging on priority client sites.", "Every active client has a live dashboard; publishing and approvals run in the tool"],
  ["Phase 3: Intelligence & scale (Months 4–6)", "Launch Brand24 listening, Modash for creator vetting, Madgicx or Bïrch automation trials, Semrush, and Respond.io for WhatsApp journeys.", "Monthly listening report per client; all creators vetted before contract"],
  ["Phase 4: Measurement & optimisation (Months 6–12)", "Run lift studies and geo tests; pilot MMM (Meridian or Robyn) for the 1–2 largest clients; review tool usage and ROI; renegotiate or cut under-used tools.", "At least 2 incrementality studies completed; tool utilisation >70% per seat"],
]));

// 6. Governance
children.push(
  h1("6. Governance, payments & compliance"),
  bullet([b("Ownership: "), new TextRun("the Product Office owns the stack register (tool, owner, seats, renewal date, cost, data processing agreement status). Each team lead is accountable for adoption.")]),
  bullet([b("Quarterly tool review: "), new TextRun("measure usage, cost per active seat and impact on output. Cut any tool below 50% utilisation for two quarters.")]),
  bullet([b("Payments & FX: "), new TextRun("pay centrally through finance-controlled USD instruments (domiciliary card or approved virtual dollar card). No personal cards. Choose annual plans for stable tools and monthly plans for trials. Hold a 10% FX contingency.")]),
  bullet([b("NDPA 2023 / GAID 2025: "), new TextRun("sign data processing agreements with vendors that hold personal data (CRM, WhatsApp, email, listening, analytics). Enable consent mode. Document cross-border transfers. Restrict custom-audience uploads to consented data.")]),
  bullet([b("ARCON: "), new TextRun("every ad, including social and influencer content, needs Advertising Standards Panel approval before it runs. Build vetting time into ClickUp timelines and store approvals with the assets in Frame.io or Drive.")]),
  bullet([b("AI use policy: "), new TextRun("label AI-generated people where the platform requires it; no synthetic likenesses of real people; Nigerian talent for final voice-overs and models (FG directive, October 2023); human review of all Pidgin and local-language copy; no confidential client data in tools without business-grade privacy terms.")]),
  bullet([b("Security: "), new TextRun("enforce 2FA everywhere, use SSO where available, and remove access on staff exit within 24 hours. Client ad accounts are high-value targets for hijacking.")]),
);

// 7. Assumptions
children.push(
  h1("7. Assumptions & caveats"),
  bullet("Team size is about 25: Paid Media 5, Social 8, Creative 5, Influencer 2, Data and Strategy 3, plus leadership and account management. Adjust seat counts to your actual headcount."),
  bullet("Prices are indicative list prices from vendor pricing pages, in USD, excluding VAT, and can change at any time. Confirm current pricing and any agency or partner discounts before purchase."),
  bullet(`Naira figures use an assumed rate of ₦${FX.toLocaleString()}/$1 and are for planning only.`),
  bullet("This is a regulatory summary, not legal advice. Confirm ARCON, NDPA and sector-specific requirements with legal counsel or the regulators."),
);

// ---------- DOC ----------
const doc = new Document({
  creator: "Product Office", title: "Agency Tools Stack Plan 2026",
  styles: {
    default: { document: { run: { font: FONT, size: 21 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: NAVY }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 25, bold: true, color: ACCENT }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 1008, bottom: 1008, left: 1008, right: 1008 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Agency Tools Stack Plan 2026 | Product Office", size: 16, color: "808080" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Page ", size: 16, color: "808080" }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "808080" })] })] }) },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(process.argv[2], buf);
  console.log("written", JSON.stringify(T), toolCount);
});
