# AI Slide Builder — Technical Specification (`SPEC.md`)

> Last updated: 2026-12-28
> Related docs: [`README.md`](./README.md) · [`DESIGN.md`](./DESIGN.md)

## 1. Product Overview

**AI Slide Builder** is a full-stack 16:9 presentation editor and Story Studio built with React 19, Vite, Tailwind CSS v4, Express, WebSockets, and the `@google/genai` SDK. It combines direct visual slide manipulation, Markdown-driven storytelling, dual-language editing (Korean / English / Indonesian / Dual), interactive charts, presenter mode with dual-screen sync, AI-assisted redesign/audit workflows, and multi-format export (PPTX, PDF, standalone HTML web bundle).

## 2. Core Architecture

| Layer | Technology | Entry / Location |
|---|---|---|
| Frontend SPA | React 19, TypeScript, Vite 6, Tailwind CSS v4, Motion | `src/main.tsx`, `src/App.tsx` |
| State Management | React Context (`SlideContext`, `ModalContext`, `AuthContext`, `CollabContext`) | `src/context/` |
| Backend Server | Node.js, Express 4, `ws` WebSocketServer, `express-rate-limit` | `server.ts` |
| AI Engine | `@google/genai` (server-side `GEMINI_API_KEY`) + optional external Ollama + offline rule fallbacks | `server.ts` (`/api/ai-*`, `/api/generate-*`) |
| Exports & Publishing | `pptxgenjs`, `jspdf` + `html2canvas`, self-contained HTML generator | `src/utils/pptxExporter.ts`, `src/components/PdfExportModal.tsx`, `src/utils/webBundleGenerator.ts` |
| Local Persistence | `.data/local-accounts.json` (scrypt-hashed local accounts), `.data/corporate-library.json` (brand kits & custom templates), `localStorage` (UI theme, drawer state, slide drafts) | `server.ts`, `src/utils/` |

### Code-Splitting & Bundle Strategy (`vite.config.ts`)
- All heavy modals (`PresentationMode`, `AiPromptCommandBar`, `AiDeckAuditModal`, `PdfExportModal`, `WebPublishModal`, `BrandKitModal`, etc.) are lazy-loaded via `React.lazy` in `src/components/ModalContainer.tsx`.
- Manual vendor chunks: `vendor-react`, `vendor-pdf`, `vendor-pptx`, `vendor-motion`, `vendor-icons`.
- Webfonts (`Plus Jakarta Sans`, `Playfair Display`, `Noto Serif KR`, `JetBrains Mono`, `Pretendard Variable`) are preloaded non-blockingly in `index.html` instead of CSS `@import url(...)`.

## 3. UI & Workspace Layout

Following [`DESIGN.md`](./DESIGN.md):
- **Crisp Neutral Light (default)** (`#FAFAFA` / `#FFFFFF`) with **Cool Obsidian Dark** (`#0A0C10`–`#151822`) parity, Blue primary CTA (`#2563EB`), floating glass strictly on popovers/modals/⌘K command bar (`.sb-glass-popover`, `.sb-glass-modal`).
- **Top Navbar** (`src/components/Navbar.tsx`): File/Edit/AI 도구 menus, Story Studio drawer toggle, theme switcher, collaboration/publish triggers, account button, Present button.
- **Left Story Studio Drawer** (`src/components/SlideEditor.tsx`) — 3 underline tabs:
  1. `개요` (`OutlinePane.tsx`): Drag-to-reorder storyboard, inline title rename, clickable `6px` `.sb-jewel-dot` health cues (jumps to AI Deck Audit), `.tnum` slide durations.
  2. `원고` (`MarkdownPane.tsx`): Slide/deck scope toggle, split `이 장표 다듬기` / `전체 덱 생성` footer, clickable gutter health dots, `/` slash command popover (Korean + English aliases + `/노트` + clickable `/ 삽입` button), drag-and-drop file preview bar (`append` / `replace` / `insert` / `cancel`), inline sync status.
  3. `발표 노트` (`NotesPane.tsx`): KO / EN-ID presenter notes editor, live reading duration & deck total, tone rewrite chips, single/deck AI speaker notes generation.
- **Main 16:9 Canvas** (`src/components/SlideCanvas.tsx`): Layout dispatcher (`cover`, `full-image`, `cards-2/3`, `key-stats`, `process`, `split-info`, etc.), `FreeFormOverlay` with draggable/resizable/rotatable elements (text, shape, icon, image, connector, interactive `OverlayChartWidget`), smart snap guides, safe inline image URL popover.
- **Bottom Dock** (`src/components/SlideHorizontalDock.tsx`): Filmstrip navigation, zoom/fit controls, Animation Timeline toggle.
- **Presentation & Presenter Mode** (`PresentationMode.tsx`, `PresenterView.tsx`): Fullscreen playback, build-in animations, laser pointer, dual-screen BroadcastChannel sync, teleprompter.
- **Iconography Standard**: Geometric `lucide-react` icons throughout (`Orbit` for AI/studio actions, `ShieldCheck` for audit, `FileCheck2` for RAG diff, `Shapes` for icon studio, `Zap` for animations/transitions, `LayoutGrid` for wireframes). Zero `Sparkles` icons in UI chrome.

## 4. API Reference (`server.ts`)

### Health & Model Discovery
- `GET /api/health` — Server liveness check.
- `GET /api/ai-models` — Lists live Gemini models (plus optional validated external Ollama endpoint).

### AI Endpoints (`express-rate-limit` protected)
| Method & Path | Limiter | Purpose |
|---|---|---|
| `POST /api/extract-constitution` | `heavyAiLimiter` | Extract brand/style constitution rules from text or JSON |
| `POST /api/translate` | `apiLimiter` | Single-text translation |
| `POST /api/translate-slide` | `apiLimiter` | Full slide translation |
| `POST /api/ai-polish-element` | `apiLimiter` | Tone-aware element copy polish |
| `POST /api/ai-slide-assist` | `apiLimiter` | Natural-language slide edit / generation |
| `POST /api/ai-overlay-assist` | `apiLimiter` | Canvas overlay element creation/edit |
| `POST /api/ai-generate-next-slide` | `apiLimiter` | Context-aware next slide generation |
| `POST /api/ai-auto-layout` | `apiLimiter` | Structural auto-layout recommendation |
| `POST /api/ai-redesign` | `apiLimiter` | 3-variant inline slide redesign previews |
| `POST /api/ai-theme-recommend` | `apiLimiter` | Theme palette recommendation |
| `POST /api/generate-image` | `heavyAiLimiter` | AI image generation / stock fallback |
| `POST /api/ai-generate-chart` | `apiLimiter` | Structured chart data generation (`bar`, `line`, `donut`, `waterfall`) |
| `POST /api/ai-inject-template` | `apiLimiter` | Redesign content into a chosen template layout |
| `POST /api/ai-extract-style` | `heavyAiLimiter` | Extract color/style tokens from an attached image |
| `POST /api/ai-deck-audit` | `apiLimiter` | Deck quality score (0–100), issues, and safe auto-fix patches |
| `POST /api/ai-speaker-notes` | `apiLimiter` | Single-slide or full-deck presenter script generation |
| `POST /api/ai-rag-autopilot` | `apiLimiter` | Compare reference document vs. deck stats for diff patches |
| `POST /api/generate-slides` | `heavyAiLimiter` | Full Markdown/document to slide deck generation |

### Auth, Library, Publishing & Collaboration
- `POST /api/auth/register`, `POST /api/auth/login` (`authLimiter`), `POST /api/auth/logout`, `GET/PATCH/DELETE /api/auth/me` (Bearer HMAC-signed session token, `scrypt` password hashing, `timingSafeEqual` checks).
- `GET/POST/DELETE /api/brand-kits` & `/api/custom-templates` (sanitized IDs, max 100 entries each).
- `POST /api/publish-deck`, `GET /api/published/:deckId`, `GET /published/:deckId`, `GET /embed/:deckId` (bounded 200-deck FIFO store, strict HTML/JSON/CSS escaping, scoped CSP).
- `GET /api/collab/room/:roomId` & WebSocket `/ws/collab?room=<id>` (sanitized room IDs, default `"default-workspace"`, max 100 rooms / 50 peers per room).

## 5. Security Posture

- **Secrets Boundary**: `GEMINI_API_KEY` and `SESSION_SECRET` remain strictly server-side (`process.env`, documented in `.env.example`); when `SESSION_SECRET` is unset, an ephemeral `crypto.randomBytes(32)` secret is generated in memory.
- **XSS Prevention**:
  - `src/utils/webBundleGenerator.ts` uses `safeJsonForScript`, `sanitizeCssColor`, language allowlisting, and safe DOM construction (`document.createElement` + `textContent`) with zero `innerHTML` interpolation.
  - `src/utils/security.ts` validates image URLs (`isSafeImageUrl`) across `SlideCanvas` and the inline image URL popover (replacing `window.prompt`).
- **SSRF Protection**: `isSafeExternalEndpoint` in `server.ts` restricts custom Ollama endpoints to public `http:`/`https:` hosts, blocking loopback, RFC1918 private networks, link-local / cloud metadata (`169.254.169.254`, `metadata.google.internal`), `.local`, `.internal`, and IPv6 private/mapped ranges, with request timeouts (`2.5s` probe / `15s` generation).
- **HTTP Headers & Caching**: `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, hardened `Content-Security-Policy` (`base-uri 'self'`, `form-action 'self'`, `object-src 'none'`), immutable `1y` cache headers for hashed `/assets/*`, `no-cache` for HTML.
- **Known Follow-Up**: `bun audit` reports transitive `image-size@1.2.1` advisories inside `pptxgenjs@4.0.1` (client-side PPTX export only, not invoked on the server). Monitor upstream `pptxgenjs` updates.

## 6. SEO & Performance

- `index.html`: Branded `<title>` (51 chars), meta description (138 chars), `robots: index, follow`, OpenGraph + Twitter cards, Schema.org `WebApplication` JSON-LD, dynamic canonical URL / `og:url`, `<noscript>` fallback.
- `public/robots.txt` & `public/sitemap.xml`.
- Preloaded non-blocking webfonts, lazy modal imports, manual vendor chunking, and immutable asset caching.

## 7. Modularization Roadmap (Large Files)

The following files exceed 1,000 lines and remain stable today; they are prioritized for incremental decomposition in future feature passes:

| File | Lines | Recommended Split |
|---|---:|---|
| `server.ts` | ~3,690 | `server/routes/{ai,auth,library,publish,collab}.ts`, `server/lib/{security,aiModels}.ts` |
| `src/components/AiPromptCommandBar.tsx` | ~2,520 | Extract preview strips (redesign, template picker, extracted style) & intent execution hook |
| `src/utils/pptxExporter.ts` | ~2,060 | Split chart/overlay/layout exporters into `src/utils/pptx/` |
| `src/components/canvas/FreeFormOverlay.tsx` | ~1,460 | Extract floating element toolbar & connector handles |
| `src/context/SlideContext.tsx` | ~1,290 | Separate history/RAG state hooks from core slide CRUD |
| `src/components/canvas/hooks/useCanvasInteractions.ts` | ~1,255 | Split drag/resize/rotate vs. connector drafting hooks |
| `src/components/editor/MarkdownPane.tsx` | ~1,150 | Extract slash command popover & file drop preview bar |
| `src/components/PresentationMode.tsx` | ~1,075 | Extract presenter keyboard/broadcast hook & transition picker |
| `src/components/AiSettingsModal.tsx` | ~1,015 | Split provider tabs (Gemini / Ollama / Offline) |

## 8. Removed Dead Code (2026-12-28 Cleanup)

The following zero-reference files were removed during the optimization pass:
- `src/components/ui/DebouncedTextarea.tsx`
- `src/components/ui/DebouncedInput.tsx`
- `src/components/editor/SlideManagerPane.tsx`
- `src/utils/smartTransition.ts`
- `src/utils/colorExtractor.ts`
- `src/data/imagePresets.ts`
