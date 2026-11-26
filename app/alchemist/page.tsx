import { redirect } from "next/navigation";
import { dashboardData } from "@/lib/analytics";
import { isOwner } from "@/lib/auth";
import { DashboardActions } from "@/components/alchemist/DashboardActions";
import "./styles.css";

const duration = (seconds: number) => seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
type Params = { from?: string; to?: string };
export default async function Alchemist({ searchParams }: { searchParams: Promise<Params> }) {
  if (!(await isOwner())) redirect("/alchemist/login"); const filters = await searchParams; const data = await dashboardData(filters.from, filters.to);
  return <main className="alchemist-shell"><header className="dashboard-header"><div><p className="alchemy-kicker">Purple Aurora / owner only</p><h1>Journey observatory.</h1><p>Consent-only, approximate engagement. This data cannot identify who visited.</p></div><DashboardActions/></header>
    <form className="date-filter"><label>From <input type="date" name="from" defaultValue={filters.from}/></label><label>To <input type="date" name="to" defaultValue={filters.to}/></label><button>Filter</button></form>
    <section className="stat-grid"><Stat label="Consented sessions" value={data.totals.sessions}/><Stat label="Returning browsers" value={data.totals.returning}/><Stat label="New sessions" value={data.totals.newSessions}/><Stat label="Average active time" value={duration(data.totals.averageActiveSeconds)}/><Stat label="Reached the ending" value={data.totals.completed}/></section>
    <section className="dashboard-grid"><Panel title="Device distribution"><ul className="metric-list">{data.devices.map(row => <li key={row.device_category}><span>{row.device_category}</span><strong>{row.count}</strong></li>)}{!data.devices.length && <Empty/>}</ul></Panel><Panel title="Chapter engagement"><div className="chapter-table">{data.chapters.map(row => { const rate = data.totals.sessions ? Math.round(row.visits / data.totals.sessions * 100) : 0; return <div key={row.chapter_id}><span>{row.chapter_id}</span><i style={{ width: `${Math.max(4, Math.min(100, rate))}%` }}/><b>{row.visits} visits · {rate}% reached · {duration(row.seconds)}</b></div>; })}{!data.chapters.length && <Empty/>}</div></Panel><Panel title="Meaningful interactions"><ul className="metric-list">{data.interactions.map(row => <li key={row.interaction_name}><span>{row.interaction_name}</span><strong>{row.count}</strong></li>)}{!data.interactions.length && <Empty/>}</ul></Panel></section>
    <section className="sessions-panel"><h2>Anonymous sessions</h2><p>Times are approximate. An “incomplete” session ended without a close signal.</p><div className="session-scroll"><table><thead><tr><th>Session</th><th>Visitor</th><th>Started</th><th>Ended</th><th>Active</th><th>Progress</th><th>Device</th><th>Status</th></tr></thead><tbody>{data.sessions.map(row => <tr key={row.id}><td>{row.id.slice(0, 10)}…</td><td>{row.visitor_id.slice(0, 10)}…</td><td>{new Date(row.started_at).toLocaleString()}</td><td>{row.ended_at ? new Date(row.ended_at).toLocaleString() : "Approximate / open"}</td><td>{duration(row.active_seconds)}</td><td>{row.max_chapter + 1}/11</td><td>{row.device_category} · {row.browser_category}</td><td>{row.completed ? "Completed" : row.incomplete ? "Incomplete" : "In progress"}</td></tr>)}{!data.sessions.length && <tr><td colSpan={8}><Empty/></td></tr>}</tbody></table></div></section>
  </main>;
}
function Stat({ label, value }: { label: string; value: string | number }) { return <article className="stat"><span>{label}</span><strong>{value}</strong></article>; }
function Panel({ title, children }: { title: string; children: React.ReactNode }) { return <section className="dashboard-panel"><h2>{title}</h2>{children}</section>; }
function Empty() { return <span className="empty">No consented analytics yet.</span>; }
