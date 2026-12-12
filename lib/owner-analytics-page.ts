import type { AnalyticsPeriod, OwnerAnalyticsSite } from "./owner-analytics-data";
import { ga4ContactEvents, type Ga4HistoryReport, type Ga4LiveReport, type OwnerGa4Report } from "./owner-ga4";

const formatter = new Intl.NumberFormat("en-US");
const escape = (text: string) => text.replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]!);

const channels: Record<string, string> = {
  direct: "Direct / unknown", google: "Google", bing: "Bing", other_search: "Other search",
  search: "Search", connected_frontiers: "Connected Frontiers", raw: "Randall Automation Works",
  social: "Social", referral: "Other website", ai_assistant: "AI assistant",
};
const recordings: Record<string, string> = {
  "tasks-calendar": "Give a task time in your day",
  "equipment-quotes": "Build a customer’s equipment quote",
  "reports-home": "Keep a useful report on Home",
  "email-task": "Turn a customer email into a task",
  "search-draft": "Find the quote. Prepare the reply.",
  "imported-data": "Make imported records useful to your team",
};

function pageName(path: string) {
  if (path === "/") return "Home";
  return path.split("/").filter(Boolean).map(segment => segment
    .split("-").map(word => word === "ai" || word === "gis" || word === "it"
      ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)).join(" ")).join(" / ");
}

function table<Metric extends string>(
  rows: Array<{ label: string } & Record<Metric, number>>, label: string, columns: ReadonlyArray<readonly [Metric, string]>,
  name: (value: string) => string,
) {
  return `<table><thead><tr><th scope="col">${label}</th>${columns.map(([, title]) => `<th scope="col">${title}</th>`).join("")}</tr></thead>
  <tbody>${rows.map(row => `<tr><th scope="row">${escape(name(row.label))}</th>${columns
    .map(([key]) => `<td>${formatter.format(row[key])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

const dashboardTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Denver", hour: "numeric", minute: "2-digit", timeZoneName: "short",
});

function updatedAt(timestamp: number) {
  return `<time datetime="${new Date(timestamp).toISOString()}">${dashboardTime.format(timestamp)}</time>`;
}

function countTable(heading: string, label: string, metric: string, rows: Array<{ label: string; count: number }>, empty: string) {
  return `<div><h4>${heading}</h4>${rows.length
    ? table(rows, label, [["count", metric]], value => value === "/" ? "Home" : value === "(not set)" ? "Unknown" : value)
    : `<p class="message">${empty}</p>`}</div>`;
}

function ga4Metric(label: string, count: number) {
  return `<div><dt>${label}</dt><dd>${formatter.format(count)}</dd></div>`;
}

function ga4Contacts(data: Ga4LiveReport | Ga4HistoryReport) {
  return Object.entries(ga4ContactEvents).map(([key, label]) => ga4Metric(label, data.events[key as keyof typeof ga4ContactEvents])).join("");
}

function ga4Live(data: Ga4LiveReport | null, days: number) {
  return `<section class="site ga4-panel" aria-labelledby="ga4-live">
    <div class="panel-heading"><h3 id="ga4-live">Live now · last 30 minutes</h3>
      <a class="refresh" href="?days=${days}#ga4-live">Refresh</a></div>
    ${data ? `<p class="dates">Updated ${updatedAt(data.fetchedAt)}</p>
      <dl class="metrics ga4-stats">${ga4Metric("Active users", data.activeUsers)}${ga4Metric("Page views", data.views)}${ga4Contacts(data)}</dl>
      ${countTable("Pages people are viewing", "Page title", "Views", data.pages, "No page views in the last 30 minutes.")}`
      : '<p class="message">Live reporting is temporarily unavailable. Refresh to try again.</p>'}
    </section>`;
}

function ga4History(data: Ga4HistoryReport | null, days: number) {
  return `<section class="site ga4-panel" aria-labelledby="ga4-history">
    <h3 id="ga4-history">Last ${days} days</h3>
    ${data ? `<p class="dates">Updated ${updatedAt(data.fetchedAt)} · GA4 property dates${data.timeZone ? ` (${escape(data.timeZone)})` : ""}</p>
      <dl class="metrics ga4-stats">${ga4Metric("Sessions", data.sessions)}${ga4Contacts(data)}</dl>
      <div class="ga4-breakdown">
        ${countTable("Traffic sources", "Channel", "Sessions", data.channels, "No sessions in this period.")}
        ${countTable("Top landing pages", "Landing path", "Sessions", data.landingPages, "No measured landing pages in this period.")}
        ${countTable("Landing pages before forms", "Landing path", "Form events", data.leadLandings, "No form success events with a reported landing page in this period.")}
      </div>
      <h4>Form success events by service and source</h4>
      ${data.leadAttribution?.length ? `<div class="lead-attribution" role="region" aria-label="Form success by service and source" tabindex="0"><table>
        <thead><tr><th scope="col">Service</th><th scope="col">Source / medium</th><th scope="col">Campaign</th><th scope="col">Events</th></tr></thead>
        <tbody>${data.leadAttribution.map(row => `<tr><th scope="row">${escape(row.service)}</th>
          <td>${escape(row.source)}</td><td>${escape(row.campaign)}</td><td>${formatter.format(row.count)}</td></tr>`).join("")}</tbody>
        </table></div>` : `<p class="message">${data.leadAttribution ? "No measured form success events in this period."
          : "The service and source breakdown is temporarily unavailable."}</p>`}
      ${data.limited ? '<p class="message">Google may withhold or group some reporting rows for this period.</p>' : ""}`
      : '<p class="message">Historical reporting is temporarily unavailable. Refresh to try again.</p>'}
    </section>`;
}

function ga4Report(report: OwnerGa4Report, days: number) {
  const accessMessages = {
    property: "Google Analytics refused a report. Check that the reporting account has Viewer access to the RAW property.",
    exchange: "Google’s token exchange rejected the owner session.",
    impersonation: "Google could not issue a short-lived token for the reporting account.",
    federation: "Google did not return a reporting token for this session.",
  };
  const accessNote = report.accessIssue
    ? `<p class="message">${accessMessages[report.accessIssue]}${report.accessStatus ? ` (HTTP ${report.accessStatus})` : ""}</p>` : "";
  return `<section class="ga4" aria-labelledby="ga4-heading">
    <h2 id="ga4-heading">Google Analytics · RAW</h2>
    <p class="notes source-note">GA4 counts opt-in activity. Form events may include setup tests. Booking-link clicks measure interest in scheduling.</p>
    ${accessNote}
    ${report.configured ? `${ga4Live(report.live, days)}${ga4History(report.history, days)}`
      : '<p class="message">Google reporting is waiting for read-only access. Your website totals are available below.</p>'}
  </section>`;
}

const actionColumns = [["actions", "Actions"], ["inquiries", "Inquiries"]] as const;
function siteCard(name: string, id: string, data: OwnerAnalyticsSite | null) {
  const totals = data?.totals;
  return `<section class="site" aria-labelledby="${id}-summary">
    <h2 id="${id}-summary">${escape(name)}</h2>
    ${totals ? `<dl class="metrics">
      <div><dt>Page views</dt><dd>${formatter.format(totals.views)}</dd></div>
      <div><dt>Contact actions</dt><dd>${formatter.format(totals.actions)}</dd></div>
      <div><dt>Form inquiries</dt><dd>${formatter.format(totals.inquiries)}</dd></div>
    </dl>` : '<p class="message">This site’s report is temporarily unavailable. Refresh to try again.</p>'}
    ${data?.demoPlays ? `<h3>Vendor demo plays</h3>
      ${table(data.demoPlays, "Demo", [["count", "Plays"]], label => label)}
      <p class="message">Counts the first playback of each embedded demo during a page visit with analytics allowed. Direct YouTube views are separate.</p>` : ""}
    ${data?.sources.length ? siteReport(data, id === "connected-frontiers") : ""}
    ${data && !data.sources.length ? '<p class="message">No measured activity in this period.</p>' : ""}
  </section>`;
}

function siteReport(data: OwnerAnalyticsSite, connectedFrontiers: boolean) {
  const { sources, landings, topics, recordings: clips } = data;
  return `<details class="report">
      <summary>See sources and inquiries</summary>
      <h3>Traffic sources</h3>
      ${table(sources, "Source", [["views", "Views"], ...actionColumns], key => Object.hasOwn(channels, key) ? channels[key] : key)}
      ${data.contactClicks ? `<h3>Contact links clicked</h3>
        ${table(data.contactClicks, "Link", [["count", "Clicks"]], label => label)}
        <p class="source-note">A click can open the form, dialer, email app or calendar. It does not confirm a call, message or appointment.</p>` : ""}
      ${data.pages?.length ? `<h3>Most viewed pages</h3>
        ${table(data.pages, "Page", [["views", "Views"], ["actions", "Contact clicks"]], pageName)}
        <p class="source-note">Clicks count on the page where they happened. The next table groups later actions by the first page visited.</p>` : ""}
      <h3>Landing pages before contact</h3>
      ${landings.length ? table(landings, "Landing page", actionColumns, pageName) : '<p class="message">No contact actions or form inquiries yet.</p>'}
      ${topics.length ? `<h3>${connectedFrontiers ? "Topics before contact" : "Services before contact"}</h3>
        ${table(topics, connectedFrontiers ? "Topic" : "Service", actionColumns, pageName)}` : ""}
    ${connectedFrontiers ? `<h3>Product recordings</h3>
      ${clips.length ? table(clips, "Recording", [["starts", "Starts"], ["finishes", "Finishes"], ...actionColumns],
        key => Object.hasOwn(recordings, key) ? recordings[key] : key)
        : '<p class="message">No recording activity in this period.</p>'}` : ""}
  </details>`;
}

const styles = `
:root{color-scheme:light;font:100%/1.48 system-ui,sans-serif;color:#172825;background:#f2f5f3;--accent:#124f45;--border:#cddbd5;--muted:#4f625b}
*{box-sizing:border-box}
body{margin:0}
main{max-width:1200px;margin:auto;padding:clamp(1rem,4vw,3rem)}
header{display:flex;justify-content:space-between;gap:1rem;align-items:baseline}
h1,h2,h3,h4,p,dl{margin:0}
h1{font-size:clamp(1.65rem,4vw,2.5rem);line-height:1.12;letter-spacing:-.035em}
h2{font-size:1.3rem;line-height:1.2}
h3{font-size:1rem;margin-top:1.45rem}
a{color:var(--accent)}
a:focus-visible,summary:focus-visible{outline:3px solid #a95715;outline-offset:3px}
.signout{display:inline-block;white-space:nowrap;padding:.75rem 0}
.filters{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin:1.15rem 0}
.filters a{border:1px solid #81958c;border-radius:7px;display:flex;align-items:center;min-height:44px;padding:.45rem .9rem;font-weight:650;text-decoration:none;background:white}
.filters a[aria-current]{background:var(--accent);border-color:var(--accent);color:#fff}
.dates,.notes,.message{color:var(--muted);font-size:.9rem}
.sites{display:grid;grid-template-columns:1fr 1fr;gap:1rem;align-items:start}
.report{margin-top:.25rem}
.report summary{min-height:44px;padding:.65rem 0;cursor:pointer;color:var(--accent);font-size:.9rem;font-weight:650}
.site{min-width:0;background:white;border:1px solid var(--border);border-radius:14px;padding:clamp(.8rem,2vw,1.4rem)}
.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem;margin-top:1rem;padding:.7rem .45rem;background:#edf5f1;border-radius:8px}
.metrics div{padding:0 .25rem;display:flex;flex-direction:column-reverse;justify-content:flex-end}
.metrics dt{font-size:.77rem;color:#39584e}
.metrics dd{font-size:clamp(1.35rem,4vw,2rem);font-weight:730;line-height:1.2;margin:0;color:#153d34;font-variant-numeric:tabular-nums}
table{border-collapse:collapse;width:100%;font-size:clamp(.72rem,2vw,.9rem);table-layout:auto;margin-top:.35rem}
th,td{padding:.55rem .3rem;border-bottom:1px solid #e2eae6;text-align:right;font-variant-numeric:tabular-nums}
th:first-child{text-align:left;overflow-wrap:anywhere}
thead th{color:var(--muted);font-weight:600;white-space:nowrap}
tbody th{font-weight:550}
.message{margin-top:.55rem}
.notes{margin-top:1.25rem;max-width:78ch}
.source-note{margin-top:.4rem}
.ga4{margin-bottom:1.5rem}
.ga4-panel{margin-top:.85rem}
.ga4-panel h3{margin:0;font-size:1.1rem}
.ga4-panel h4{margin-top:.8rem}
.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.refresh{display:grid;place-items:center;min-height:44px;padding:0 .5rem;font-size:.9rem}
.ga4-stats{grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr))}
.ga4-breakdown{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:.55rem 1rem}
.ga4-breakdown>div{min-width:0}
.lead-attribution{overflow-x:auto}
.lead-attribution td{overflow-wrap:anywhere}
.lead-attribution thead th{white-space:normal}
.site-totals-title{margin-bottom:.55rem}
@media(max-width:850px){.sites{grid-template-columns:1fr}}
@media(max-width:390px){th,td{padding-left:.16rem;padding-right:.16rem}.metrics dt{font-size:.72rem}}
`;

export function ownerAnalyticsPage(
  period: AnalyticsPeriod, raw: OwnerAnalyticsSite | null, cf: OwnerAnalyticsSite | null, ga4: OwnerGa4Report,
) {

  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow, noarchive"><title>Website analytics | Randall Automation Works</title>
    <style>${styles}</style></head><body><main>
    <header><h1>Website analytics</h1><a class="signout" href="/cdn-cgi/access/logout">Sign out</a></header>
    ${ownerAnalyticsReport(period, raw, cf, ga4)}
    </main></body></html>`;
}

export function ownerAnalyticsReport(
  period: AnalyticsPeriod, raw: OwnerAnalyticsSite | null, cf: OwnerAnalyticsSite | null, ga4?: OwnerGa4Report,
) {
  const range = (days: 7 | 28) => `<a href="?days=${days}"${days === period.days ? ' aria-current="page"' : ""}>${days} days</a>`;
  return `<nav class="filters" aria-label="Reporting period">${range(7)}${range(28)}
      <p class="dates"><time datetime="${period.start}">${period.start}</time> to <time datetime="${period.end}">${period.end}</time> · UTC</p>
    </nav>
    ${ga4 ? `${ga4Report(ga4, period.days)}<h2 class="site-totals-title">Website activity totals</h2>` : ""}
    <div class="sites">${siteCard("Randall Automation Works", "raw", raw)}${siteCard("Connected Frontiers", "connected-frontiers", cf)}</div>
    <p class="notes">Contact actions count clicks to reach out or schedule. Form inquiries count provider acknowledgments. A person can take several actions. Services, topics, and recordings reflect the most recent tracked item in the same browsing session. RAW’s AI assistant category uses known referring sites and ChatGPT source tags. Google search includes AI results. GA4 classifies sources separately and can show a tagged visit as direct. Direct / unknown includes visits without an identifiable source. Test activity is excluded.</p>`;
}
