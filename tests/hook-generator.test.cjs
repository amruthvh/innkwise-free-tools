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

test("repository excludes local and Vercel secrets", () => {
  const ignore = readFileSync(path.join(root, ".gitignore"), "utf8");
  assert.match(ignore, /^\.env\.local$/m);
  assert.match(ignore, /^\.vercel\/$/m);
});
