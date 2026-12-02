# The Tiebreaker

> Break the tie with structured, clear-headed decision analysis powered by Gemini AI.

**The Tiebreaker** is a full-stack web application that helps users evaluate everyday, career, financial, and personal choices with clarity. Instead of filling out rigid forms, users describe their situation naturally in a single input—options, priorities, concerns, and constraints—and the app turns that description into a structured **Pros & Cons List**, **Comparison Table**, or **SWOT Analysis**, complete with a balanced recommendation and follow-up questions.

---

## Features

- **Natural-Language Decision Input:** Describe any decision freely (up to 4,000 characters) without manually splitting out options or constraints. The backend prompts Gemini to identify options, priorities, constraints, and relevant context directly from your description.
- **AI-Powered Decision Analysis:** Server-side integration with the Google GenAI SDK (`@google/genai`) returning strict schema-validated JSON, including an executive overview, **The Tiebreaker Take** (recommended lean, reasoning, and caveat), explicit **Assumptions & notes** when details are brief, and reflective follow-up questions.
- **Pros & Cons List:** Breaks down each identified option into clear advantages, disadvantages, and a "Best fit" condition.
- **Comparison Table:** Evaluates options side by side across key criteria with priority labels (`High`, `Medium`, `Low`), qualitative standings (`Strong`, `Moderate`, `Limited`), and a client-side **High priority / All criteria** filter.
- **SWOT Analysis:** Maps internal **Strengths** and **Weaknesses** alongside external **Opportunities** and **Threats** in a 2×2 matrix per option, with interactive tabs to view all options or focus on one at a time.
- **Seamless Format Switching & Caching:** Switch between Pros & Cons, Comparison Table, and SWOT Analysis for the same decision without regenerating already-loaded formats.
- **Saved Decisions & Local History:** Automatically stores up to 20 recent decisions and their generated analyses in browser `localStorage`, accessible via the slide-over **Saved Decisions** drawer.
- **Starter Examples & Clipboard Export:** Includes built-in example scenarios to try immediately and a one-click **Copy summary** action that exports a clean plain-text version of the analysis.
- **Resilient UX & Error Handling:** Format-matched loading skeletons, inline validation, bounded timeouts, automatic model fallback on transient upstream errors, and clear retryable error states.

---

## Screenshots

> **Screenshots coming soon.**
>
> Replace the placeholders below with actual captures from the running application (e.g. stored in a `docs/screenshots/` directory):
>
> - `[Screenshot Placeholder: Desktop workspace with unified natural-language input and starter examples]`
> - `[Screenshot Placeholder: Pros & Cons List analysis view]`
> - `[Screenshot Placeholder: Comparison Table with High priority filter]`
> - `[Screenshot Placeholder: SWOT Analysis 2×2 matrix and option tabs]`
> - `[Screenshot Placeholder: Saved Decisions drawer & mobile responsive layout]`

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`)
- **Backend:** Node.js, Express 4 (`server.ts`), `dotenv`
- **AI Integration:** Google GenAI TypeScript SDK (`@google/genai`) using structured JSON output (`responseSchema`), with `gemini-4-hydrogen` (`ThinkingLevel.LOW`) as primary model and automatic fallback to `gemini-3.1-flash-lite` (`ThinkingLevel.MINIMAL`)
- **Testing:** Vitest (`vitest`) with mocked Gemini SDK clients
- **Build & Tooling:** Vite 8, TypeScript (`tsc`), `tsx` (development runtime)

---

## How It Works

1. **Describe Your Decision:** The user enters a natural-language description in the unified textarea and chooses an analysis format (**Pros & Cons List**, **Comparison Table**, or **SWOT Analysis**).
2. **Client Request (`POST /api/analyze`):** The React frontend validates the input length, displays a format-matched loading skeleton, and sends `{ decision, format }` to the Express backend with an `AbortController` timeout.
3. **Server-Side Validation & Gemini Call:** `server.ts` validates the payload (`validateDecisionRequest`), builds a format-specific JSON schema (`getResponseSchema`) and prompt (`buildUserPrompt`), and calls Gemini server-side so the API key is never exposed to the browser.
4. **Timeout & Fallback Protection:** If the primary `gemini-4-hydrogen` call times out (45s) or hits a transient 5xx error, the server automatically retries once with `gemini-3.1-flash-lite` (`ThinkingLevel.MINIMAL`).
5. **Structured Rendering & Local Persistence:** The returned JSON is parsed, rendered into the selected layout, cached in client memory per format for instant tab switching, and saved to browser `localStorage` under `Saved Decisions`.

---

## Getting Started

### Prerequisites

- **Node.js 22+** (recommended; required for running `server.ts` directly via `node server.ts` in production)
- **npm** (included with Node.js)
- A **Google Gemini API key**

### Installation

```bash
git clone https://github.com/AldenDerf/the-tiebreaker.git
cd the-tiebreaker
npm install
```

### Environment Setup

Copy the example environment file and add your Gemini API key:

```bash
cp .env.example .env
```

Edit `.env` and replace the placeholder with your key:

```env
GEMINI_API_KEY="your-gemini-api-key-here"
```

### Local Development

Start the Express + Vite development server on port `3000`:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

A health-check endpoint is also available at `GET http://localhost:3000/api/health`.

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | — | Server-side API key used by `@google/genai` to call Gemini models. Never exposed to the browser. |
| `PORT` | No | `3000` | Port that the Express server listens on (`0.0.0.0`). |
| `NODE_ENV` | No | `development` | Set to `production` to serve the pre-built `dist/` frontend instead of Vite dev middleware. |
| `APP_URL` | No | — | Public application URL (provided automatically in hosted environments such as Cloud Run / AI Studio). |

Example `.env` (placeholders only—never commit real secrets):

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

---

## Testing

All automated unit tests mock the `@google/genai` client and **do not** make real Gemini API calls.

- **Run unit tests (Vitest):**
  ```bash
  npm test
  ```
  Covers input validation, prompt and schema generation, mocked Gemini retries and timeout fallback, JSON/plain-text response formatting, and HTTP error classification (`src/__tests__/tiebreaker.test.ts`).

- **Run TypeScript type checks:**
  ```bash
  npm run lint
  ```

- **Run production build check:**
  ```bash
  npm run build
  ```

---

## Project Structure

```text
the-tiebreaker/
├── .env.example                  # Environment variable template (placeholders only)
├── index.html                    # HTML entry point & Google Fonts configuration
├── metadata.json                 # App metadata and server-side Gemini capability declaration
├── package.json                  # Scripts and project dependencies
├── server.ts                     # Express server, /api/analyze & /api/health routes, Gemini SDK integration
├── tsconfig.json                 # TypeScript configuration
├── vite.config.ts                # Vite 8 + React + Tailwind CSS v4 configuration
└── src/
    ├── main.tsx                  # React root mount
    ├── App.tsx                   # Main workspace state, API calls, caching, local history & footer
    ├── index.css                 # Tailwind v4 imports, typography tokens & reduced-motion rules
    ├── types/
    │   └── decision.ts           # Shared TypeScript interfaces for requests, results & saved history
    ├── data/
    │   └── examples.ts           # Format metadata and starter example scenarios
    ├── components/
    │   ├── Header.tsx            # Top navigation bar and Saved Decisions trigger
    │   ├── DecisionForm.tsx      # Unified natural-language decision textarea & format selector
    │   ├── AnalysisPanel.tsx     # Empty/loading/error states, Tiebreaker Take, format tabs & copy export
    │   ├── ProsConsView.tsx      # Pros & Cons structured layout
    │   ├── ComparisonTableView.tsx # Side-by-side criteria table with priority filter
    │   ├── SwotView.tsx          # 2×2 SWOT matrix with per-option tabs
    │   └── HistoryDrawer.tsx     # Slide-over drawer for locally saved decisions
    └── __tests__/
        └── tiebreaker.test.ts    # Vitest unit test suite (mocked Gemini client)
```

---

## Deployment

The Tiebreaker runs as a single full-stack Node.js service (`server.ts`) that serves both the `/api/*` backend routes and the compiled React static bundle from `dist/`.

### Production Build & Start

```bash
npm install
npm run build
NODE_ENV=production npm start
```

- `npm run build` compiles the React application into `dist/` via Vite.
- `npm start` executes `node server.ts`, binding to `0.0.0.0` on `process.env.PORT || 3000` and serving `dist/index.html` for client-side routes.
- Compatible with Node.js 22+ hosting environments such as **Google Cloud Run** (including AI Studio deployments), **Render**, **Railway**, or **Fly.io**.
- Configure `GEMINI_API_KEY` (and `NODE_ENV=production`) as server-side environment secrets in your hosting provider's dashboard.

---

## Limitations

- **Gemini API Quotas & Rate Limits:** Analysis generation depends on your `GEMINI_API_KEY` quota and rate limits. If limits are exceeded, the API returns HTTP `429` with a clear retry message in the UI.
- **Response Latency:** Structured multi-option analyses can take several seconds depending on prompt complexity and upstream model load (guarded by a 45s primary timeout with automatic fallback to `gemini-3.1-flash-lite`).
- **Browser-Local Persistence Only:** Saved decisions are stored in browser `localStorage` (capped at the 20 most recent entries). History is not synced across devices or browsers and is cleared if browser site data is deleted.
- **Advisory Output:** Analyses are generated by an AI model and are intended as a structured thinking aid rather than professional financial, legal, or medical advice.

---

## Developer

Designed & developed by **aldenderf**

- **Portfolio:** [https://www.aldenderf.com](https://www.aldenderf.com)
- **GitHub:** [https://github.com/AldenDerf](https://github.com/AldenDerf)
