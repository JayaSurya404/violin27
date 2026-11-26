"use client";
import { motion } from "framer-motion";

export function ConsentNotice({ onAllow, onDecline }: { onAllow: () => void; onDecline: () => void }) {
  return <motion.aside className="consent-notice" role="dialog" aria-labelledby="consent-title" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}>
    <p className="chapter-mark">Your choice</p><h2 id="consent-title">Optional, anonymous analytics</h2><p>To understand how this experience is used, this page can record anonymous chapter progress and approximate viewing time. It never records identity, location, audio, video, typing, or touch coordinates.</p><div><button className="consent-allow" onClick={onAllow}>Allow anonymous analytics</button><button className="consent-decline" onClick={onDecline}>Decline analytics</button></div>
  </motion.aside>;
}
