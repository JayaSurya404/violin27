"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { site } from "@/config/site";
import { type ChapterId } from "@/types/analytics";
import { useAnonymousAnalytics } from "@/lib/analytics-client";
import { Atmosphere } from "./Atmosphere";
import { MoonGate } from "./MoonGate";
import { Letter } from "./Letter";
import { Flower } from "./Flower";
import { ConsentNotice } from "./ConsentNotice";
import { useReducedMotionPreference } from "@/hooks/useReducedMotion";

const chapterIds: ChapterId[] = ["prelude", "01", "02", "03", "04", "05", "letter", "love", "no-pressure", "wishes", "ending"];
function Chapter({ chapter }: { chapter: (typeof site.chapters)[number] }) { return <section className="chapter-content story-section"><div className="chapter-mark">{chapter.number} / {chapter.eyebrow}</div><h2>{chapter.title}</h2><p>{chapter.body}</p></section>; }

export function Experience() {
  const [begun, setBegun] = useState(false); const [index, setIndex] = useState(0); const reduced = useReducedMotionPreference(); const chapterId = chapterIds[index];
  const analytics = useAnonymousAnalytics(chapterId, index, begun);
  const go = useCallback((next: number, direction: "next" | "previous") => { if (next < 0 || next >= chapterIds.length || next === index) return; analytics.event(direction === "next" ? "navigate_next" : "navigate_previous", { completed: next === chapterIds.length - 1 }); setIndex(next); window.history.pushState({ purpleAuroraChapter: next }, "", `#chapter-${next + 1}`); }, [analytics, index]);
  useEffect(() => { if (!begun) return; const pop = (event: PopStateEvent) => setIndex(typeof event.state?.purpleAuroraChapter === "number" ? event.state.purpleAuroraChapter : 0); window.history.replaceState({ purpleAuroraChapter: index }, "", `#chapter-${index + 1}`); window.addEventListener("popstate", pop); return () => window.removeEventListener("popstate", pop); }, [begun, index]);
  useEffect(() => { if (!begun) return; const key = (event: KeyboardEvent) => { if (event.key === "ArrowRight") go(index + 1, "next"); if (event.key === "ArrowLeft") go(index - 1, "previous"); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [begun, index, go]);
  return <main className={`experience chapter-experience ${begun ? "has-begun" : ""}`}><Atmosphere warm={index >= 7}/><a className="skip-link" href="#chapter-stage">Skip introduction</a>
    <AnimatePresence>{!begun && <motion.div className="opening-layer" exit={{ opacity: 0, scale: 1.03 }} transition={{ duration: reduced ? 0 : 1.4 }}><MoonGate onBegin={() => setBegun(true)}/></motion.div>}</AnimatePresence>
    {begun && <div id="chapter-stage" className="chapter-stage" aria-live="polite"><div className="chapter-progress" aria-label={`Chapter ${index + 1} of ${chapterIds.length}`}><span style={{ width: `${(index + 1) / chapterIds.length * 100}%` }}/></div><AnimatePresence mode="wait"><motion.div key={chapterId} className="chapter-frame" initial={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(10px)", scale: .985 }} animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }} exit={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(8px)", scale: 1.015 }} transition={{ duration: reduced ? .12 : .72, ease: "easeOut" }}>{slide(index, analytics.event)}</motion.div></AnimatePresence>
      <nav className="chapter-navigation" aria-label="Story chapters"><button className="previous" onClick={() => go(index - 1, "previous")} disabled={index === 0} aria-label="Previous chapter"><ChevronLeft size={18}/> Previous</button><span>{String(index + 1).padStart(2, "0")} <i/> {String(chapterIds.length).padStart(2, "0")}</span><button className="moon-next" onClick={() => go(index + 1, "next")} disabled={index === chapterIds.length - 1} aria-label={index === chapterIds.length - 1 ? "Last chapter" : "Next chapter"}>{index === chapterIds.length - 1 ? "End" : <><span>Next</span><ChevronRight size={17}/></>}</button></nav>
      {analytics.consent === "unknown" && <ConsentNotice onAllow={analytics.allow} onDecline={analytics.decline}/>}</div>}
  </main>;
}

function slide(index: number, event: (name: string, options?: Record<string, unknown>) => void) {
  if (index === 0) return <section className="chapter-content threshold"><div className="chapter-mark">Before I say it</div><Flower/><h1>{site.openingTitle}</h1><p>{site.intro}</p></section>;
  if (index >= 1 && index <= 5) return <Chapter chapter={site.chapters[index - 1]}/>;
  if (index === 6) return <Letter onOpen={() => event("interaction", { interactionName: "letter_open" })}/>;
  if (index === 7) return <section className="chapter-content love-reveal"><Flower bloom/><p>{site.loveMessage.lead}</p><p>{site.loveMessage.simple}</p><h2>{site.loveMessage.reveal}</h2></section>;
  if (index === 8) return <section className="chapter-content story-section no-pressure"><div className="chapter-mark">No answer required</div><h2>{site.noPressure[0]}</h2><p>{site.noPressure[1]}</p></section>;
  if (index === 9) return <section className="chapter-content wishes"><div className="chapter-mark">One wish for you</div><h2>More than anything, I hope…</h2><ul>{site.wishes.map(wish => <li key={wish}>{wish}</li>)}</ul></section>;
  return <footer className="chapter-content ending"><Flower bloom/><p>{site.final.first}</p><p>{site.final.second}</p><h2>I love you, <em>{site.person.split(" ")[0]}.</em></h2><div className="signature"><strong>{site.creator}</strong></div><small>That’s all I wanted to say.</small></footer>;
}
