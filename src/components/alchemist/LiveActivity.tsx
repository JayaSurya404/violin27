"use client";
import { useEffect, useState } from "react";
type Item = { event_name: string; chapter_id: string | null; interaction_name: string | null; created_at: string; visitor_label: number };
export function LiveActivity({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const refresh = () => { void fetch("/api/alchemist/live").then(response => response.ok ? response.json() : null).then(data => { if (data?.items) setItems(data.items); }).catch(() => undefined); };
    refresh();
    const timer = window.setInterval(refresh, 20_000);
    return () => window.clearInterval(timer);
  }, [open]);

  return <section className="live-panel"><div className="live-panel-heading"><div><p className="alchemy-kicker">Dashboard-only activity</p><h2>Recent activity</h2></div><button type="button" aria-expanded={open} aria-controls="recent-activity" onClick={() => setOpen(value => !value)}>{open ? "Hide activity" : "Open activity"}</button></div>{open && <ul id="recent-activity">{items.slice(0, 8).map((item, index) => <li key={`${item.created_at}-${index}`}><i/><span>Visitor {String(item.visitor_label).padStart(3, "0")} · {item.event_name.replaceAll("_", " ")}{item.chapter_id ? ` · ${item.chapter_id}` : item.interaction_name ? ` · ${item.interaction_name.replaceAll("_", " ")}` : ""}</span><time>{new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", timeStyle: "short" }).format(new Date(item.created_at))} IST</time></li>)}{!items.length && <li>No recent consented events.</li>}</ul>}</section>;
}
