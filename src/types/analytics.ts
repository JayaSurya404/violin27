export const CHAPTER_IDS = ["prelude", "01", "02", "03", "04", "05", "letter", "love", "no-pressure", "wishes", "ending"] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];
export const EVENT_NAMES = ["chapter_enter", "chapter_visible", "chapter_exit", "chapter_duration", "navigate_next", "navigate_previous", "interaction", "heartbeat", "session_end"] as const;
export type AnalyticsEventName = (typeof EVENT_NAMES)[number];
export const INTERACTION_NAMES = ["moon_begin", "letter_open", "flower_interaction", "constellation_interaction"] as const;
export type InteractionName = (typeof INTERACTION_NAMES)[number];
