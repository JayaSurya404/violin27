import assert from "node:assert/strict";
import test from "node:test";
import { aggregateDuration, canTrack, expired, validAnonymousId, validChapter, validEvent } from "../src/lib/analytics-policy";

test("analytics are off until explicit consent and stay off after decline", () => { assert.equal(canTrack("unknown"), false); assert.equal(canTrack("declined"), false); assert.equal(canTrack("allowed"), true); });
test("event validation accepts only the allowlisted analytics vocabulary", () => { assert.equal(validEvent("chapter_enter"), true); assert.equal(validEvent("touch_coordinate"), false); assert.equal(validChapter("letter"), true); assert.equal(validChapter("private-photo"), false); });
test("anonymous identifiers must be random-looking bounded tokens", () => { assert.equal(validAnonymousId("a".repeat(16)), true); assert.equal(validAnonymousId("too-short"), false); assert.equal(validAnonymousId("a ".repeat(10)), false); });
test("active chapter time is approximate and bounded per report", () => { assert.equal(aggregateDuration(5, 12.6), 18); assert.equal(aggregateDuration(5, 1000), 125); assert.equal(aggregateDuration(5, -2), 5); });
test("abandoned sessions expire after eight hours", () => { const start = new Date("2026-01-01T00:00:00Z"); assert.equal(expired(start, new Date("2026-01-01T07:59:59Z")), false); assert.equal(expired(start, new Date("2026-01-01T08:00:01Z")), true); });
