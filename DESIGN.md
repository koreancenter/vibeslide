# DESIGN.md — AI Slide Builder 디자인 시스템 / Design System

[한국어](#한국어) · [English](#english)

---

## 한국어

### 1. 디자인 철학

AI Slide Builder의 UI는 **명확한 라이트 기본 스튜디오 · Cool Obsidian 다크 패밀리 · 레이어별 유리 절제 · 16:9 슬라이드 독립 보호**를 지향합니다. `Project-K`의 문서형 듀얼 테마 규율과 `VibeCalendar`의 정밀 컨트롤/터치 규격을 통합하되, 프레젠테이션 편집기 특성에 맞게 재해석한 5가지 원칙을 따릅니다.

- **이중 테마 일관성 (Dual-Theme Discipline)**: 기본값은 시인성이 높고 브랜드 컬러 검토에 유리한 **Crisp Neutral Light(`#FAFAFA` / `#FFFFFF`)** 이며, 장시간 편집을 위한 다크 모드는 **Cool Obsidian Dark(`#0A0C10` ~ `#151822`)** 로 전환 제공합니다. 모든 UI는 `:root` / `.dark` 시맨틱 CSS 변수와 Tailwind v4 `@custom-variant dark`를 통해 렌더링됩니다.
- **절제된 색채와 시맨틱 주얼 도트 (Restrained Jewel Dot)**: 카드 전체를 원색으로 채우거나 두꺼운 좌측 컬러 바(`border-l-4` 등)를 붙이지 않습니다. AI 진단 심각도, 변경 상태, 슬라이드 카테고리 구분은 **`6px` 정적 도트(`.sb-jewel-dot`)**, **조용한 인라인 텍스트(`.sb-jewel-label`)**, **`1px` 방향성 마스크 그라데이션 호버 링(`.sb-jewel-card`)** 으로만 표현합니다.
- **레이어별 유리 질감 절제 (Layered Glass Restraint)**: 반투명 블러 유리 질감(`.sb-glass-popover`, `.sb-glass-modal`)은 드롭다운, 모달, `⌘K` 플로팅 AI 프롬프트 바 같은 **부유 레이어에만** 제한 적용합니다. 편집 중인 16:9 슬라이드 캔버스, 테이블, 썸네일 도크는 블러 없는 선명한 단색 표면을 유지합니다.
- **16:9 슬라이드 · 인쇄 독립 보호 (Canvas & Print Isolation)**: 편집기 UI가 다크 모드이더라도 `.slide-brand-scope` 내부의 16:9 슬라이드 캔버스, `PrintView`, PDF 수출 및 웹 발행 결과물은 항상 **슬라이드 자체 테마 및 Brand Kit** 만 따르며 편집기 UI CSS 변수의 영향을 받지 않습니다.
- **키보드 우선 & 기능 중심 아이콘**: 상단 헤더 메뉴를 단순화하고, `⌘K` 통합 AI 프롬프트 바, 실행 취소(`⌘Z`), 그리고 `lucide-react` `1.5px` 단색 선형 기능 아이콘을 우선 사용합니다.

---

### 2. 핵심 컬러 토큰 (`src/index.css`)

#### 2.1 표면 · 텍스트 · 경계선

| 토큰 | Light (기본) | Cool Obsidian Dark (`.dark`) | 용도 |
| --- | --- | --- | --- |
| `--bg-canvas` | `#FAFAFA` | `#0A0C10` | 앱 전역 배경 및 스테이지 캔버스 |
| `--bg-surface` | `#FFFFFF` | `#0E1017` | 패널, 카드, 툴바, 기본 표면 |
| `--bg-subtle` | `#F4F4F5` | `#0C0E13` | 보조 스트립, 입력 필드, 미세 웰 |
| `--bg-elevated` | `#FFFFFF` | `#151822` | 모달·팝오버·플로팅 바 기준 표면 |
| `--hover-surface` | `#F4F4F5` | `rgba(255, 255, 255, 0.06)` | 인터랙티브 항목 호버 배경 |
| `--text-primary` | `#18181B` | `#F4F6FA` | 제목, 본문, 주요 값 |
| `--text-secondary` | `#52525B` | `#A1ABBF` | 보조 레이블, 설명문 |
| `--text-muted` | `#71717A` | `#7C879C` | 메타데이터, 단축키, 힌트 |
| `--border-hairline` | `#E5E7EB` | `rgba(255, 255, 255, 0.08)` | 기본 1px 경계선 |
| `--border-strong` | `#D4D4D8` | `rgba(255, 255, 255, 0.16)` | 강조 및 호버 경계선 |

#### 2.2 강조 · CTA 컬러

| 토큰 | Light (기본) | Cool Obsidian Dark (`.dark`) | 용도 |
| --- | --- | --- | --- |
| `--accent-ink` | `#0051C3` | `#73B0FA` | 링크, 활성 탭/아이콘 텍스트 |
| `--accent-solid` | `#2563EB` | `#2563EB` (호버 `#3B82F6`) | 주요 확정 CTA(`발표`, `저장`, `전송`) 전용 |
| `--accent-tint` | `rgba(37, 99, 235, 0.08)` | `rgba(115, 176, 250, 0.14)` | 활성 아이콘·세그먼트 미세 배경 |
| `--focus-ring` | `rgba(37, 99, 235, 0.35)` | `rgba(115, 176, 250, 0.45)` | 키보드 포커스 링 |

#### 2.3 부유 유리 표면 토큰 (부유 레이어 전용)

| 토큰 / 클래스 | 역할 |
| --- | --- |
| `--glass-popover-bg` / `.sb-glass-popover` | 상단 드롭다운·컨텍스트 메뉴(`PopoverSurface`). `backdrop-filter: blur(14px) saturate(140%)` + 상단 내부 `1px` 하이라이트 |
| `--glass-modal-bg` / `.sb-glass-modal` | 표준 모달(`ModalShell`) 및 `⌘K` 플로팅 AI 프롬프트 바. `backdrop-filter: blur(16px) saturate(140%)` + 깊은 외곽 그림자 |
| `--glass-border` | Light `rgba(24, 24, 27, 0.10)` · Dark `rgba(255, 255, 255, 0.11)` |
| `--glass-inner-highlight` | Light `rgba(255, 255, 255, 0.80)` · Dark `rgba(255, 255, 255, 0.06)` |

---

### 3. 시맨틱 주얼 액센트 (`src/index.css`)

| 클래스 | Light (`--jewel-ink`) | Dark (`--jewel-ink`) | 권장 용도 |
| --- | --- | --- | --- |
| `.sb-jewel-sapphire` | `#0969DA` | `#73B0FA` | 정보·레이아웃·AI 추천 |
| `.sb-jewel-emerald` | `#1A7F37` | `#56D4A8` | 완료·검증 통과·정상 |
| `.sb-jewel-amber` | `#9A6700` | `#E6C875` | 보통 위험·주의·확인 필요 |
| `.sb-jewel-rose` | `#B4232C` | `#F28799` | 높은 위험·오류·삭제 경고 |
| `.sb-jewel-amethyst` | `#6D28D9` | `#C596F8` | 템플릿·브랜드·스타일 추출 |
| `.sb-jewel-indigo` | `#4338CA` | `#8B96F8` | 차트·데이터·분석 |
| `.sb-jewel-gold` | `#9A6700` | `#E6C875` | 주요 강조·프리미엄 프리셋 |
| `.sb-jewel-slate` | `#52525B` | `#94A3B8` | 권장/낮음·기본 폴백 |

- `.sb-jewel-dot`: `6px × 6px` 원형 정적 식별 도트 (장식성 `animate-pulse` 금지).
- `.sb-jewel-label`: 박스 캡슐 없는 인라인 시맨틱 텍스트.
- `.sb-jewel-card`: `::after` `1px` 방향성 마스크 그라데이션 링(`145deg`), `:hover` / `:focus-within` 시 `opacity`만 `150ms cubic-bezier(0.16, 1, 0.3, 1)`로 전환.

---

### 4. 타이포그래피 & 스케일

- **UI 기본 서체 (`--font-sans`)**: `Plus Jakarta Sans`, `Pretendard Variable`, `Pretendard`, `-apple-system`, `BlinkMacSystemFont`, `sans-serif`
- **에디토리얼 세리프 (`.font-editorial`, 슬라이드/브랜드 키트 전용)**: `Playfair Display`, `Noto Serif KR`, `Georgia`, `serif`
- **고정폭 서체 (`.font-mono`)**: `JetBrains Mono`, `ui-monospace`, `SFMono-Regular`, `monospace`
- **OpenType & 숫자 정렬**:
  - `body`: `font-feature-settings: "cv02", "cv03", "cv04", "cv11"`, 자간 `-0.011em`
  - 슬라이드 번호, 감사 점수, 차트 수치, 단축키 카운터, 발표 타이머는 `.tnum` (`tabular-nums`) 필수 적용
  - 제목 줄바꿈 균형: `.text-balance` (`text-wrap: balance`)
- **UI 한글 가독성 최소 보정** (`.slide-brand-scope` 외부 편집기 UI에만 적용):
  - `.text-[10px]` → 실제 `11.5px / 1.4`
  - `.text-[11px]` → 실제 `12px / 1.45`
- **컨트롤 높이 규격**:
  - 컴팩트 칩 / 필: `h-7` (`28px`)
  - 기본 입력 / 셀렉트 / 보조 버튼: `h-8` (`32px`)
  - 주요 액션 버튼(Primary CTA): `h-9` (`36px`)
- **iOS 자동 확대 방지**: 모바일 터치(`max-width: 767px and pointer: coarse`)에서 일반 텍스트 입력 요소는 `font-size: 16px !important`.

---

### 5. 핵심 컴포넌트 규격

- **버튼 (`src/components/ui/Button.tsx`)**:
  - `primary`: Blue Solid (`#2563EB`) — 주요 실행·확정 CTA 전용
  - `secondary` / `subtle` / `ghost` / `accent` / `danger`
  - 모바일 터치 히트박스 보장 (`IconButton`: 모바일 `min-w-9 min-h-9`, 데스크톱 `sm:w-6/7/8 sm:h-6/7/8`).
- **팝오버 (`src/components/ui/PopoverSurface.tsx`)**: `.sb-glass-popover` 적용, `1px` 헤어라인 경계, 내부 `PopoverSectionLabel` / `PopoverMenuItem` / `PopoverDivider` 규격 통일.
- **모달 (`src/components/ui/ModalShell.tsx`)**:
  - 상단 고정 앵커(`pt-[6vh] sm:pt-[7vh]`)로 탭 전환 시 헤더 흔들림 방지
  - `.sb-glass-modal` 표면, 고정 헤더/푸터 + 독립 스크롤 본문(`max-h-[84vh]`)
  - `Escape` 키 및 배경 클릭 닫기 기본 지원.
- **상단 내비게이션 (`Navbar.tsx`)**: 좌측 메뉴(`파일`, `편집`, `AI 도구`, `도움말`) + 우측 최소 유틸리티 + 단일 Primary CTA(`발표`). 장식성 컬러 상태 점 금지.
- **아이콘**: `lucide-react` `1.5px` 단색 선형 아이콘으로 통일하며, 기능에 직결되는 명확한 아이콘을 우선합니다.

---

### 6. 반응형, 모션, 접근성 & 인쇄

- **뷰포트 & Safe Area**: `100dvh`, `env(safe-area-inset-*)`, `overflow-x: clip; overscroll-behavior-x: none;`.
- **스크롤바**: `5–6px` `.custom-scrollbar`, 가로 탭 스트립은 `.hide-scrollbar`.
- **모션**: `.animate-fadeIn` (`150ms`), `.animate-slideDown` (`180ms`), `.sb-jewel-card::after` (`150ms` opacity 전용), `prefers-reduced-motion: reduce` 완벽 대응.
- **접근성**: 비입력 인터랙티브 요소 전역 `:focus-visible` 아웃라인, `meta[name="theme-color"]` 부트스트랩(`index.html`) + 런타임(`src/utils/uiTheme.ts`) 동기화 (`#fafafa` 라이트 / `#0a0c10` 다크).
- **16:9 슬라이드 & 인쇄 보호**: `@media print`에서 `.no-print` 숨김, 흰 배경/검정 잉크 기본 보호, `.slide-brand-scope`로 UI 폰트/다크 변수 침범 차단.

---

### 7. 유지보수 체크리스트 (Do / Don't)

- **Do**: 신규 편집기 UI는 반드시 `var(--bg-*)`, `var(--text-*)`, `var(--border-*)`, `var(--accent-*)` 시맨틱 토큰을 사용하세요.
- **Do**: 모든 수치·슬라이드 번호·점수·타이머에 `.tnum` (`tabular-nums`)을 적용하세요.
- **Do**: 긴 영어·다국어 레이블이 줄바꿈으로 깨지지 않도록 버튼·탭에 `whitespace-nowrap shrink-0`을 유지하세요.
- **Don't**: 편집 중인 16:9 슬라이드 캔버스·테이블·썸네일 도크에 `backdrop-filter: blur(...)`를 적용하지 마세요.
- **Don't**: 카드 좌측에 두꺼운 원색 컬러 바(`border-l-4`)나 정적 항목 옆 `animate-pulse` 장식 점을 추가하지 마세요.
- **Don't**: 한글 최소 가독성 보정 규칙을 `.slide-brand-scope` 내부 16:9 슬라이드에 적용하지 마세요.

---

## English

### 1. Design Philosophy

AI Slide Builder combines a **light-default presentation studio, Cool Obsidian dark family, restrained floating glass, and strict 16:9 canvas isolation**. Adapted from `Project-K`'s dual-theme discipline and `VibeCalendar`'s precision control ergonomics:

- **Dual-Theme Discipline**: Defaults to **Crisp Neutral Light (`#FAFAFA` / `#FFFFFF`)** for accurate color judging and switches to **Cool Obsidian Dark (`#0A0C10`–`#151822`)** for extended editing sessions.
- **Restrained Jewel Dots**: Avoids heavy colored card fills and thick left bars (`border-l-4`). Statuses, audit severities, and categories use a **static `6px` dot (`.sb-jewel-dot`)**, **quiet inline label (`.sb-jewel-label`)**, and **`1px` directional masked hover ring (`.sb-jewel-card`)**.
- **Layered Glass Restraint**: Translucent blur (`.sb-glass-popover`, `.sb-glass-modal`) is reserved **strictly for floating layers** (menus, modals, `⌘K` AI prompt bar). The 16:9 slide stage, tables, and thumbnail dock remain razor-sharp opaque surfaces.
- **16:9 Canvas & Print Isolation**: `.slide-brand-scope`, `PrintView`, PDF exports, and published decks follow **only the slide's theme & Brand Kit**, never leaking editor dark-mode tokens.
- **Keyboard-First & Functional Icons**: Concise header navigation, `⌘K` floating command bar, `⌘Z` undo, and uniform `1.5px` monochrome `lucide-react` icons.

---

### 2. Core Tokens (`src/index.css`)

| Token | Light (Default) | Cool Obsidian Dark (`.dark`) | Usage |
| --- | --- | --- | --- |
| `--bg-canvas` | `#FAFAFA` | `#0A0C10` | App stage backdrop |
| `--bg-surface` | `#FFFFFF` | `#0E1017` | Panels, cards, toolbars |
| `--bg-subtle` | `#F4F4F5` | `#0C0E13` | Secondary strips, wells |
| `--bg-elevated` | `#FFFFFF` | `#151822` | Modals, popovers, floating bar |
| `--text-primary` | `#18181B` | `#F4F6FA` | Headings and primary copy |
| `--text-secondary` | `#52525B` | `#A1ABBF` | Descriptions and labels |
| `--text-muted` | `#71717A` | `#7C879C` | Metadata and hints |
| `--border-hairline` | `#E5E7EB` | `rgba(255, 255, 255, 0.08)` | Default 1px dividers |
| `--border-strong` | `#D4D4D8` | `rgba(255, 255, 255, 0.16)` | Hover/emphasized borders |
| `--accent-solid` | `#2563EB` | `#2563EB` (hover `#3B82F6`) | Primary CTAs only |
| `--accent-ink` | `#0051C3` | `#73B0FA` | Links, active accents |

Floating glass utilities: `.sb-glass-popover` (`blur(14px)`) and `.sb-glass-modal` (`blur(16px)`).

---

### 3. Typography, Controls & Craft

- **UI Sans**: `Plus Jakarta Sans`, `Pretendard Variable`, `Pretendard`, system fallbacks with OpenType `"cv02", "cv03", "cv04", "cv11"`.
- **Editorial Serif** (slides/Brand Kits only): `Playfair Display`, `Noto Serif KR`.
- **Mono**: `JetBrains Mono`.
- **Tabular Numerals**: `.tnum` (`tabular-nums`) for slide indices, audit scores, chart labels, and presenter timers.
- **Korean Readability Floor** (editor UI only, excluded inside `.slide-brand-scope`): `.text-[10px]` → `11.5px / 1.4`, `.text-[11px]` → `12px / 1.45`.
- **Control Heights**: `h-7` (compact chips), `h-8` (inputs/secondary buttons), `h-9` (primary CTAs).
- **Mobile & Accessibility**: `100dvh`, `env(safe-area-inset-*)`, `overflow-x: clip`, `16px` mobile input zoom guard, generous mobile touch hit areas on `IconButton`, `prefers-reduced-motion`, visible `:focus-visible` outlines, and synchronized `meta[name="theme-color"]` (`#fafafa` light / `#0a0c10` dark).
