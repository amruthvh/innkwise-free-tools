const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");

test("server route is pinned to Gemini 3.8 Flash and keeps the key server-side", () => {
  const route = readFileSync(path.join(root, "app/api/hooks/route.ts"), "utf8");
  const client = readFileSync(path.join(root, "components/ai-hook-generator-page.tsx"), "utf8");
  assert.match(route, /GEMINI_MODEL\s*=\s*["']gemini-3\.8-flash["']/);
  assert.match(route, /process\.env\.GEMINI_API_KEY/);
  assert.match(route, /ThinkingLevel\.LOW/);
  assert.doesNotMatch(client, /GEMINI_API_KEY|AIza/);
});

test("client and route use the same API path and safe timeouts", () => {
  const route = readFileSync(path.join(root, "app/api/hooks/route.ts"), "utf8");
  const client = readFileSync(path.join(root, "components/ai-hook-generator-page.tsx"), "utf8");
  assert.match(client, /fetch\(["']\/api\/hooks["']/);
  assert.match(client, /65_000/);
  assert.match(route, /maxDuration\s*=\s*60/);
  assert.match(route, /timeout:\s*55_000/);
});

test("Try Innkwise reminder repeats without blocking hook generation", () => {
  const client = readFileSync(path.join(root, "components/ai-hook-generator-page.tsx"), "utf8");
  assert.match(client, /setInterval\([\s\S]*60_000/);
  assert.match(client, /clearInterval\(interval\)/);
  assert.match(client, /role="dialog"/);
  assert.match(client, /Try Innkwise/);
});

test("every Innkwise CTA uses a resilient external link", () => {
  const client = readFileSync(path.join(root, "components/ai-hook-generator-page.tsx"), "utf8");
  assert.match(client, /const INNKWISE_APP_URL = ["']https:\/\/app\.innkwise\.com["']/);
  assert.match(client, /href=\{reminderHref\}/);
  assert.match(client, /href=\{hookHandoffHref\}/);
  assert.doesNotMatch(client, /<Link href=["']\/auth["']/);
  assert.doesNotMatch(client, /window\.location\.assign/);
});

test("repository excludes local and Vercel secrets", () => {
  const ignore = readFileSync(path.join(root, ".gitignore"), "utf8");
  assert.match(ignore, /^\.env\.local$/m);
  assert.match(ignore, /^\.vercel\/$/m);
});

test("Vercel deploys the repository root as Next.js and routes the homepage", () => {
  const config = JSON.parse(readFileSync(path.join(root, "vercel.json"), "utf8"));
  assert.equal(config.framework, "nextjs");
  assert.equal(config.buildCommand, "npm run build");
  assert.equal(config.redirects[0].source, "/");
  assert.equal(config.redirects[0].destination, "/free-tools/ai-hook-generator");
  assert.equal(config.functions["app/api/hooks/route.ts"].maxDuration, 60);
});

test("public hook generator remains crawlable and relevant to its primary search intent", () => {
  const page = readFileSync(path.join(root, "app/free-tools/ai-hook-generator/page.tsx"), "utf8");
  const client = readFileSync(path.join(root, "components/ai-hook-generator-page.tsx"), "utf8");
  const robots = readFileSync(path.join(root, "app/robots.ts"), "utf8");
  const sitemap = readFileSync(path.join(root, "app/sitemap.ts"), "utf8");

  assert.match(page, /Free AI Hook Generator for YouTube/);
  assert.match(page, /alternates:\s*\{ canonical: canonicalUrl \}/);
  assert.match(page, /robots:\s*\{ index: true, follow: true \}/);
  assert.match(page, /"@type": "WebApplication"/);
  assert.match(client, /<h1[^>]*>Free AI hook generator/);
  assert.match(robots, /allow: "\/"/);
  assert.match(robots, /sitemap\.xml/);
  assert.match(sitemap, /free-tools\/ai-hook-generator/);
});
