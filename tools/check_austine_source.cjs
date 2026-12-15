#!/usr/bin/env node
"use strict";

// Static security-contract checks for the versioned Austine Railway sources.
// These checks do not replace integration tests or Railway deployment verification.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}
function before(source, first, second, label) {
  const a = source.indexOf(first);
  const b = source.indexOf(second);
  assert(a >= 0, label + ": first marker missing");
  assert(b >= 0, label + ": second marker missing");
  assert(a < b, label + ": wrong order");
}

function requireRouteMethod(source, route, method, label) {
  const routeMarker = `if(u.pathname==="${route}"){`;
  const methodMarker = `if(req.method!=="${method}")`;
  const routeIndex = source.indexOf(routeMarker);
  assert(routeIndex >= 0, label + ": route marker missing");
  const methodIndex = source.indexOf(methodMarker, routeIndex + routeMarker.length);
  assert(methodIndex >= 0 && methodIndex - routeIndex < 300, label + ": method guard missing or too far from route");
}

const daily = read("austine/services/daily-brain.ts");
assert.match(daily, /AUSTINE_ADMIN_API_TOKEN/, "Daily Brain must read its private token from the environment");
assert.match(daily, /function authorizeAustineAdmin\(/, "Daily Brain auth helper missing");
assert.match(daily, /status:503/, "Daily Brain must fail closed when its token is not configured");
assert.match(daily, /status:401/, "Daily Brain must reject invalid credentials");
before(daily, 'if (u.pathname !== "/health")', 'if(u.pathname==="/run")', "Daily Brain route guard");
const cronHttpGuard = 'if ((Bun.env.AUSTINE_RUN_MODE || "cron") === "http") {';
assert.equal(daily.split(cronHttpGuard).length - 1, 1,
  "Daily Brain must have exactly one HTTP/cron mode switch so the default cron path still runs");
const cronModeTail = "\n} else {\n  try {\n    const report = await dailyRun();";
const cronHttpIndex = daily.indexOf(cronHttpGuard);
assert.ok(cronHttpIndex >= 0, "Daily Brain HTTP mode switch is missing");
assert.ok(daily.indexOf(cronModeTail, cronHttpIndex) > cronHttpIndex, "Daily Brain must execute dailyRun in its default cron mode");

const media = read("austine/services/media-master.ts");
assert.match(media, /AUSTINE_ADMIN_API_TOKEN/, "Media Master must read its private token from the environment");
assert.match(media, /function authorizeAustineAdmin\(/, "Media Master auth helper missing");
before(media, 'if(u.pathname!=="/health")', 'if(u.pathname==="/build")', "Media Master route guard");
assert.match(media, /DEFAULT_MEDIA_SOURCE_HOSTS/, "Default media host allowlist missing");
assert.match(media, /allowedMediaHosts\(\)\.has\(host\)/, "Exact hostname allowlist check missing");
assert.match(media, /parsed\.protocol !== "https:"/, "HTTPS-only source validation missing");
assert.match(media, /redirect:"manual"/, "Redirects must be checked manually");
assert.match(media, /validateMediaSourceUrl\(new URL\(location, currentUrl\)\.toString\(\)\)/, "Redirect target must be revalidated");
assert.match(media, /AbortSignal\.timeout\(20000\)/, "Media fetch timeout missing");
assert.match(media, /30 \* 1024 \* 1024/, "Per-source 30 MiB size cap missing");
assert.ok(media.includes("if(activeBuilds.size>=1){"), "Media build concurrency guard missing");
assert.match(media, /ALLOWED_XFADE_TRANSITIONS/, "FFmpeg transition allowlist missing");
assert.match(media, /FFMPEG_TIMEOUT_MS/, "FFmpeg hard timeout missing");
assert.match(media, /function validateMediaPayload\(/, "Media magic-byte validation missing");
assert.match(media, /function validateAudioPayload\(/, "Audio magic-byte validation missing");
assert.match(media, /cacheControl:"private,no-store"/, "Generated masters must not be publicly cacheable");
assert.match(media, /validateMediaPayload\(sourceBytes,src\)/, "Media must be validated before temp-file writes");
assert.match(media, /validateAudioPayload\(audioBytes,audioUrl!\)/, "Audio must be validated before temp-file writes");
assert.doesNotMatch(media, /acl\s*:\s*["']public-read["']/, "New media objects must not be written with public-read ACLs");
assert.ok(media.includes('!/^[a-f0-9]{24}$/.test(requestedKey)'), "Caller-supplied media job keys must be validated");
before(media, 'if(u.pathname!=="/health")', 'if(u.pathname.startsWith("/file/")', "Media download route authentication");

const radar = read("austine/services/research-radar.ts");
assert.match(radar, /AbortSignal\.timeout\(12000\)/, "Radar feed timeout missing");
assert.match(radar, /readRadarFeedLimited\(r,1000000\)/, "Radar feed byte limit missing");
assert.match(radar, /response\.body\?\.getReader\(\)/, "Radar must stream and cap response bodies");
assert.ok(radar.includes('replace(/&(amp|quot|apos|lt|gt);/gi,'), "XML entities must be decoded in one non-recursive pass");

console.log("OK: Austine source security contracts are present. Runtime and deployment tests are still required.");


// Bounded, method-specific JSON mutation contracts.
assert.ok(daily.includes("async function readAustineJsonBody(req:Request,maxBytes:number)"), "Daily Brain must stream and cap JSON bodies");
requireRouteMethod(daily, "/run", "POST", "Daily Brain run");
requireRouteMethod(daily, "/evolve", "POST", "Daily Brain evolve");
requireRouteMethod(daily, "/community/reply", "POST", "Community reply");
assert.ok(daily.includes("readAustineJsonBody(req,256*1024)"), "Community ingest must have a 256 KiB cap");
assert.ok(daily.includes("incoming.length>100"), "Community ingest must cap batches at 100 comments");
assert.ok(daily.includes("readAustineJsonBody(req,1024*1024)"), "Schedule/analytics ingest must have a 1 MiB cap");
assert.ok(daily.includes("body.schedule.posts.length>300"), "Schedule ingest must cap posts at 300");
assert.ok(daily.includes("MEDIA_REUSED_WITHIN_14_DAYS"), "Repeated media must be flagged before publication");
assert.ok(daily.includes("function postNetworks(post:any)"), "Multi-provider posts must be audited per network");
assert.ok(daily.includes("autoReplyReady:false"), "Community replies must remain draft-only without a write adapter");
assert.ok(daily.includes("bluesky:{") && daily.includes("facebook:{"), "Daily Brain must know every currently connected Metricool network");

assert.ok(media.includes("async function readMediaJsonBody(req:Request,maxBytes:number)"), "Media Master must stream and cap JSON bodies");
requireRouteMethod(media, "/build", "POST", "Media build");
assert.ok(media.includes("readMediaJsonBody(req,16*1024)"), "Media build requests must be capped at 16 KiB");
assert.ok(media.includes("body.videos.length>3"), "Media builds must cap source video count");
assert.ok(media.includes("body.segmentSeconds"), "Media build must use a typed JSON duration field");
assert.ok(
  media.split("\n").some((line) => line.includes("manifestId") && line.includes("test(manifestId)") && line.includes("{24}") && line.includes(".json$")),
  "Manifest keys must match exactly 24 hex characters plus .json"
);
assert.equal(media.split("Bun.serve(").length-1,1, "Media Master must start exactly one HTTP server");

console.log("OK: Austine authenticated routes, bounded JSON, POST-only side effects, connected networks and media reuse checks are present.");

assert.ok(daily.includes("function formatFatigue(posts:any[],history:any)"), "Daily Brain fatigue function must remain syntactically complete");
assert.equal((daily.match(/const performance:any=/g)||[]).length,1, "Daily Brain performance map must be declared once");
assert.equal(daily.split("Bun.serve(").length-1,1, "Daily Brain must start exactly one HTTP server in HTTP mode");
assert.ok(daily.includes("reuse.networks"), "Publication audit must expose all routed networks");
assert.ok(daily.includes('replace(/\\s+/g," ")'), "Daily Brain must normalize whitespace using a real whitespace regex");
assert.ok(daily.includes('split(/\\s+/)'), "Daily Brain must split keywords and replies on real whitespace");
const englishDetection = daily.split("\n").find((line) => line.includes("const englishWords="));
assert.ok(englishDetection && englishDetection.includes("\\b") && englishDetection.includes("the|and|you"), "English language detection must use word boundaries");
const frenchDetection = daily.split("\n").find((line) => line.includes("const frenchWords="));
assert.ok(frenchDetection && frenchDetection.includes("\\b") && frenchDetection.includes("le|la|les"), "French language detection must use word boundaries");
const spamStart = daily.indexOf("function classifyComment(c:any){");
const spamEnd = daily.indexOf("function extractKeywords", spamStart);
const spamDetection = spamStart >= 0 && spamEnd > spamStart ? daily.slice(spamStart, spamEnd) : "";
assert.ok(spamDetection.includes("https?") && spamDetection.includes("www") && spamDetection.includes(".test(t)"), "Spam detection must recognize HTTP(S) and www URLs");

assert.ok(daily.includes('for(const network of ["facebook","tiktok","instagram","youtube","bluesky"])'), "Daily Brain must calculate analytics for every connected network");
assert.ok(daily.includes('const winnerRows=Object.values(performance).flat()'), "Winning posts must be compared across all networks");
assert.ok(daily.includes('const networks=postNetworks(post).length?postNetworks(post):["unknown"]'), "Content fatigue must be tracked per destination network");
assert.ok(daily.includes('const networks=postNetworks(post).length?postNetworks(post):["unknown"]'), "Content DNA must be tracked per destination network");
assert.ok(daily.includes("variants:networks.map") && daily.includes("captions:[") && daily.includes("makeCaption({...post,cinematic:true"), "Creative variants must be generated per destination network");
assert.ok(daily.includes('publicationAudit.flatMap((item:any)=>item.networks.map'), "Creative format memory must be tracked per destination network");
