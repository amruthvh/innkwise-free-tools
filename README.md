# Innkwise Free Tools

Standalone, Vercel-ready home for the Innkwise AI Hook Generator.

## Local development

1. Install Node.js 26 and dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local`.
3. Add a development Gemini key to `GEMINI_API_KEY` in `.env.local`.
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000/free-tools/ai-hook-generator`.

## Vercel setup

Import `amruthvh/innkwise-free-tools` as a new Vercel project. The repository root is the application root; no Root Directory override is required.

In **Settings → Build and Deployment**, keep **Root Directory** at `./` and **Output Directory** empty. The committed `vercel.json` pins the Next.js framework, install command, build command, homepage redirect, and API duration.

Configure these variables before deploying:

| Variable | Scope | Required |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server-only Vercel Secret | Yes |
| `NEXT_PUBLIC_SITE_URL` | Production URL, for canonical metadata | Yes |
| `NEXT_PUBLIC_INNKWISE_APP_URL` | Main Innkwise app URL | Yes |

Use a separate Gemini key for Production and Preview when possible. Never commit `.env.local`.

## Verification

```bash
npm run check
```

The API is pinned to `gemini-3.8-flash`, validates structured output, limits public abuse, times out before the Vercel function deadline, and never exposes the Gemini key to browser code.
