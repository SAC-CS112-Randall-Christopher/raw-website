import { vendorDemos } from "./vendor-demos";

export type ReportRow = {
  label: string;
  views: number;
  actions: number;
  inquiries: number;
  starts: number;
  finishes: number;
};

export type AnalyticsPeriod = { days: 7 | 28; start: string; end: string };
export type OwnerAnalyticsSite = {
  totals: ReportRow;
  sources: ReportRow[];
  landings: ReportRow[];
  topics: ReportRow[];
  recordings: ReportRow[];
  pages?: ReportRow[];
  contactClicks?: Array<{ label: string; count: number }>;
  demoPlays?: Array<{ label: string; count: number }>;
};

export const ownerSites = {
  raw: { table: "marketing_report", topic: "service", hasRecordings: false },
  cf: { table: "marketing_daily", topic: "topic", hasRecordings: true },
} as const;

export function analyticsPeriod(url: URL, now = new Date()): AnalyticsPeriod {
  const days = url.searchParams.get("days") === "28" ? 28 : 7;
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { days, start: start.toISOString().slice(0, 10), end: now.toISOString().slice(0, 10) };
}

const contactLinks = {
  contact_click: "Contact page",
  phone_click: "Phone",
  email_click: "Email",
  booking_click: "Booking calendar",
} as const;

const stats = `
  COALESCE(SUM(CASE WHEN event = 'page_view' THEN count END), 0) AS views,
  COALESCE(SUM(CASE WHEN event IN (
    'contact_click','phone_click','email_click','email_handoff','booking_click','walkthrough_click'
  ) THEN count END), 0) AS actions,
  COALESCE(SUM(CASE WHEN event = 'inquiry_success' THEN count END), 0) AS inquiries,
  COALESCE(SUM(CASE WHEN event IN ('recording_start','demo_play') THEN count END), 0) AS starts,
  COALESCE(SUM(CASE WHEN event = 'recording_complete' THEN count END), 0) AS finishes
`;

export async function loadOwnerAnalytics(
  db: D1Database,
  site: (typeof ownerSites)[keyof typeof ownerSites],
  period: AnalyticsPeriod,
): Promise<OwnerAnalyticsSite> {
  const scope = `FROM ${site.table} WHERE environment = 'production' AND day BETWEEN ? AND ?`;
  const statement = (dimension: string, options = "") =>
    db.prepare(`SELECT ${dimension} AS label, ${stats} ${scope} AND event <> 'demo_play' ${options}`).bind(period.start, period.end);

  const order = "ORDER BY inquiries DESC, actions DESC, views DESC, label";
  const queries = [
    statement("'total'"),
    statement("channel", "GROUP BY channel ORDER BY views DESC, inquiries DESC, actions DESC, label"),
    statement("landing", `GROUP BY landing HAVING actions > 0 OR inquiries > 0 ${order} LIMIT 8`),
    statement(site.topic, `AND ${site.topic} <> 'none' GROUP BY ${site.topic} HAVING actions > 0 OR inquiries > 0 ${order} LIMIT 8`),
  ];
  if (site.hasRecordings) {
    queries.push(statement("recording", `AND recording <> 'none' GROUP BY recording
      HAVING starts > 0 OR finishes > 0 OR actions > 0 OR inquiries > 0
      ORDER BY inquiries DESC, starts DESC, finishes DESC, label LIMIT 12`));
  } else {
    queries.push(db.prepare(`SELECT service AS label, ${stats} ${scope}
      AND event = 'demo_play' AND page = '/demos' GROUP BY service`).bind(period.start, period.end));
  }

  if (site.table === ownerSites.raw.table) {
    queries.push(
      statement("page", "GROUP BY page HAVING views > 0 ORDER BY views DESC, actions DESC, label LIMIT 10"),
      statement("event", "GROUP BY event HAVING actions > 0"),
    );
  }

  const results = await db.batch<ReportRow>(queries);
  const [totals, sources, landings, topics, videoActivity, pages, clicks] = results;
  if (!totals.results[0] || results.some(result => !result.success)) {
    throw new Error("Marketing report query failed");
  }
  return {
    totals: totals.results[0],
    sources: sources.results,
    landings: landings.results,
    topics: topics.results,
    pages: pages?.results,
    contactClicks: clicks && Object.entries(contactLinks).map(([event, label]) => ({
      label, count: clicks.results.find(row => row.label === event)?.actions ?? 0,
    })),
    recordings: site.hasRecordings ? videoActivity.results : [],
    demoPlays: site.hasRecordings ? undefined : vendorDemos.map(demo => ({
      label: demo.vendor,
      count: videoActivity.results.find(row => row.label === demo.id)?.starts ?? 0,
    })),
  };
}
