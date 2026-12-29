# AI Slide Builder

A 16:9 presentation editor and Story Studio with AI auto-layout, interactive charts, speaker notes, bilingual editing (Korean / English / Indonesian / Dual), dual-screen presenter mode, and one-click export & web publishing.

> Documentation: [`DESIGN.md`](./DESIGN.md) (design system) · [`SPEC.md`](./SPEC.md) (architecture, APIs, security & roadmap)

## Key Features

- **16:9 Visual Canvas**: Direct editing for text, cards, KPI stats, process flows, images, vector icons, smart connectors, and interactive charts (`bar`, `line`, `donut`, `waterfall`) with drag, resize, rotate, and snap guides.
- **3-Tab Story Studio (`개요` · `원고` · `발표 노트`)**:
  - **Outline (`개요`)**: Drag-to-reorder storyboard, inline title edits, estimated durations, and clickable health indicators linked directly to AI Deck Audit.
  - **Script (`원고`)**: Single-slide or full-deck Markdown editor, slash commands (`/` with KO/EN aliases + `/노트`), drag-and-drop file preview bar (`append` / `replace` / `insert`), and gutter health checks.
  - **Speaker Notes (`발표 노트`)**: Bilingual notes editor with live speaking time estimates, tone rewrite chips, and AI script generation.
- **AI Command Bar (`Cmd/Ctrl + K`)**: Prompt-driven slide editing, image generation, chart insertion, 3-variant redesign previews, template injection, style extraction from images, RAG numeric diff checks, and deck quality audit with safe auto-fixes.
- **Presentation & Collaboration**: Fullscreen playback, build-in animation timeline, laser pointer, BroadcastChannel dual-screen presenter view with teleprompter, and real-time WebSocket collaboration rooms.
- **Export & Publishing**: Export to PowerPoint (`.pptx`), high-fidelity PDF, or publish/embed a self-contained interactive HTML presentation.
- **Light & Dark Parity**: Crisp Neutral Light default with Cool Obsidian Dark toggle, floating glass strictly on modals/popovers, and Korean-friendly typography.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Motion, Lucide Icons
- **Backend**: Express 4, WebSockets (`ws`), `express-rate-limit`
- **AI**: `@google/genai` (server-side proxy), optional public Ollama endpoint, offline rule fallbacks
- **Export**: `pptxgenjs`, `jspdf`, `html2canvas`, self-contained HTML bundle generator

## Getting Started

```bash
# Install dependencies
bun install   # or npm install

# Configure environment variables
cp .env.example .env
# Set GEMINI_API_KEY in .env (server-side only)

# Run development server (http://localhost:3000)
npm run dev
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Express + Vite dev server on port 3000 |
| `npm run build` | Build frontend (`dist/`) and bundle backend (`dist/server.cjs`) |
| `npm start` | Run production server (`node dist/server.cjs`) |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run clean` | Remove build outputs |

## Environment Variables (`.env.example`)

| Variable | Required | Notes |
|---|---|---|
| `GEMINI_API_KEY` | For live AI | Server-side only; falls back to offline rules when unset |
| `SESSION_SECRET` | Optional | Min 16 chars; auto-generates an ephemeral random secret if omitted |
| `DISABLE_HMR` | Optional | Set `true` in managed preview environments |

## Security Notes

- API keys stay exclusively on the server and are never bundled to the browser.
- Published/embedded HTML decks sanitize embedded JSON, CSS colors, and render text safely via DOM APIs (`textContent`).
- Custom external AI endpoints are validated against private/loopback/metadata IP ranges with request timeouts.
- For full audit details and follow-up dependency notes, see [`SPEC.md`](./SPEC.md#5-security-posture).
