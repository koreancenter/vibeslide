export type LegalDocKey = "privacy" | "terms" | "cookies" | "disclaimer" | "licenses";

export interface LegalSection {
  headingKo: string;
  headingEn: string;
  bodyKo: string[];
  bodyEn: string[];
}

export interface LegalDocument {
  key: LegalDocKey;
  titleKo: string;
  titleEn: string;
  updatedAt: string;
  summaryKo: string;
  summaryEn: string;
  sections: LegalSection[];
}

export interface OpenSourcePackage {
  name: string;
  version: string;
  license: string;
  categoryKo: string;
  categoryEn: string;
  purposeKo: string;
  purposeEn: string;
  url: string;
}

export const APP_LICENSE_INFO = {
  appName: "AI Slide Builder",
  licenseName: "MIT License",
  copyright: "Copyright (c) 2026 AI Slide Builder Contributors",
  summaryKo:
    "AI Slide Builder 자체 소스 코드는 MIT 라이선스 조건에 따라 자유로운 사용, 복제, 수정, 병합, 배포가 허용됩니다. 단, 모든 복제본 또는 주요 부분에는 아래의 저작권 고지 및 허가 고지가 포함되어야 합니다.",
  summaryEn:
    "The AI Slide Builder application source code is licensed under the MIT License. Permission is granted to use, copy, modify, merge, publish, and distribute copies of the software subject to including the copyright and permission notice below.",
  fullText: `MIT License

Copyright (c) 2026 AI Slide Builder Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
};

export const OPEN_SOURCE_STACK: OpenSourcePackage[] = [
  {
    name: "react / react-dom",
    version: "^19.0.1",
    license: "MIT",
    categoryKo: "프론트엔드 UI",
    categoryEn: "Frontend UI",
    purposeKo: "선언적 컴포넌트 렌더링 및 16:9 인터랙티브 슬라이드 에디터 상태 관리",
    purposeEn: "Declarative component rendering and interactive 16:9 slide editor state",
    url: "https://react.dev",
  },
  {
    name: "typescript",
    version: "~5.8.2",
    license: "Apache-2.0",
    categoryKo: "언어 및 타입",
    categoryEn: "Language",
    purposeKo: "슬라이드 스키마, AI 응답 및 서버 API 전반의 정적 타입 안전성 보장",
    purposeEn: "Static type safety across slide schemas, AI payloads, and server APIs",
    url: "https://www.typescriptlang.org",
  },
  {
    name: "vite / @vitejs/plugin-react",
    version: "^6.2.3",
    license: "MIT",
    categoryKo: "빌드 도구",
    categoryEn: "Build Tooling",
    purposeKo: "고속 모듈 번들링 및 프로덕션 에셋 최적화",
    purposeEn: "Fast module bundling and production asset optimization",
    url: "https://vite.dev",
  },
  {
    name: "tailwindcss / @tailwindcss/vite",
    version: "^4.1.14",
    license: "MIT",
    categoryKo: "스타일링",
    categoryEn: "Styling",
    purposeKo: "유틸리티 기반 반응형 레이아웃 및 디자인 토큰 시스템",
    purposeEn: "Utility-first responsive layouts and design token system",
    url: "https://tailwindcss.com",
  },
  {
    name: "lucide-react",
    version: "^0.546.0",
    license: "ISC",
    categoryKo: "아이콘",
    categoryEn: "Icons",
    purposeKo: "에디터 툴바 및 슬라이드 내 삽입용 벡터 아이콘 세트",
    purposeEn: "Crisp vector icons for the editor toolbar and slide canvas",
    url: "https://lucide.dev",
  },
  {
    name: "motion",
    version: "^12.23.24",
    license: "MIT",
    categoryKo: "모션 및 전환",
    categoryEn: "Motion",
    purposeKo: "슬라이드 요소 등장 애니메이션 및 프레젠테이션 전환 효과",
    purposeEn: "Slide element build-in choreography and presentation transitions",
    url: "https://motion.dev",
  },
  {
    name: "@google/genai",
    version: "^3.1.0",
    license: "Apache-2.0",
    categoryKo: "AI SDK",
    categoryEn: "AI SDK",
    purposeKo: "Gemini 모델 기반 슬라이드 생성, 자동 레이아웃, 번역 및 RAG 수치 검토",
    purposeEn: "Gemini-powered slide generation, auto-layout, translation, and RAG diffing",
    url: "https://ai.google.dev",
  },
  {
    name: "express / express-rate-limit",
    version: "^4.21.2 / ^8.7.0",
    license: "MIT",
    categoryKo: "백엔드 서버",
    categoryEn: "Backend Server",
    purposeKo: "AI 프록시 API, 로컬 계정 인증 엔드포인트, 웹 게시 및 요청 속도 제한",
    purposeEn: "AI proxy routes, local account auth endpoints, web publishing, and rate limiting",
    url: "https://expressjs.com",
  },
  {
    name: "ws",
    version: "^8.22.2",
    license: "MIT",
    categoryKo: "실시간 협업",
    categoryEn: "Realtime",
    purposeKo: "멀티 유저 커서 공유 및 슬라이드 실시간 동기화용 WebSocket 서버",
    purposeEn: "WebSocket server for live multi-user cursors and slide synchronization",
    url: "https://github.com/websockets/ws",
  },
  {
    name: "pptxgenjs",
    version: "^4.0.1",
    license: "MIT",
    categoryKo: "문서 내보내기",
    categoryEn: "Export",
    purposeKo: "편집된 16:9 슬라이드 덱의 PowerPoint(.pptx) 파일 변환 및 다운로드",
    purposeEn: "Client-side PowerPoint (.pptx) deck generation and export",
    url: "https://gitbrent.github.io/PptxGenJS",
  },
  {
    name: "jspdf / html2canvas",
    version: "^4.2.1 / ^1.4.1",
    license: "MIT",
    categoryKo: "PDF 내보내기",
    categoryEn: "PDF Export",
    purposeKo: "16:9 캔버스 고해상도 래스터화 및 인쇄 품질 PDF 생성",
    purposeEn: "High-fidelity 16:9 canvas capture and printable PDF export",
    url: "https://parall.ax/products/jspdf",
  },
  {
    name: "dotenv / tsx / esbuild",
    version: "^17.2.3 / ^4.21.0 / ^0.25.0",
    license: "BSD-2-Clause / MIT",
    categoryKo: "런타임 유틸리티",
    categoryEn: "Runtime Tooling",
    purposeKo: "환경 변수 로드, TypeScript 서버 실행 및 프로덕션 서버 번들링",
    purposeEn: "Environment loading, TypeScript runtime, and server bundling",
    url: "https://esbuild.github.io",
  },
  {
    name: "Plus Jakarta Sans / Playfair Display / JetBrains Mono",
    version: "Google Fonts",
    license: "OFL-1.1",
    categoryKo: "서체",
    categoryEn: "Typography",
    purposeKo: "UI 본문, 에디토리얼 헤드라인 및 수치/코드 표기를 위한 오픈 폰트",
    purposeEn: "Open-source typefaces for UI copy, editorial headlines, and tabular figures",
    url: "https://fonts.google.com",
  },
];

export const LEGAL_DOCUMENTS: Record<LegalDocKey, LegalDocument> = {
  privacy: {
    key: "privacy",
    titleKo: "개인정보처리방침",
    titleEn: "Privacy Policy",
    updatedAt: "2026-12-09",
    summaryKo:
      "AI Slide Builder가 로컬 계정 정보, 브라우저 작업 데이터, AI 요청 및 외부 연동을 처리하는 기준을 안내합니다.",
    summaryEn:
      "How AI Slide Builder handles local account credentials, workspace slide data, AI prompts, and optional external integrations.",
    sections: [
      {
        headingKo: "1. 수집 및 처리하는 정보",
        headingEn: "1. Information We Collect and Process",
        bodyKo: [
          "로컬 계정 이용 시: 사용자가 직접 입력하는 아이디(사용자명), 이메일, 표시 이름, 선호 테마 설정 및 비밀번호를 처리합니다. 비밀번호는 서버에서 무작위 솔트와 Node.js crypto.scryptSync 단방향 해시로 암호화하여 저장하며 원문 비밀번호는 보관하지 않습니다.",
          "게스트 모드 이용 시: 별도의 회원가입이나 개인 식별 정보 입력 없이 바로 작업할 수 있으며, 슬라이드 덱과 설정은 사용자 브라우저의 로컬 저장소(localStorage)에만 유지됩니다.",
        ],
        bodyEn: [
          "Local Account Mode: When you register a local account, we store your username, email address, display name, preferred theme ID, and a salted scrypt password hash. Plaintext passwords are never stored.",
          "Guest Mode: You can use the editor without submitting personal details. Slides, brand kits, and preferences remain inside your browser's localStorage.",
        ],
      },
      {
        headingKo: "2. 세션 토큰 및 데이터 보관 방식",
        headingEn: "2. Session Tokens and Storage Security",
        bodyKo: [
          "로컬 계정 로그인 후 발급되는 인증 Bearer 토큰은 브라우저의 쿠키나 Web Storage(localStorage, sessionStorage)에 저장하지 않고 실행 중인 애플리케이션 메모리(React 상태)에만 보관됩니다. 브라우저 탭을 닫거나 새로고침하면 메모리 토큰은 즉시 소멸됩니다.",
          "사용자는 '내 계정 관리' 화면에서 언제든지 표시 이름·비밀번호를 변경하거나 '로컬 계정 삭제'를 통해 계정 정보를 영구 삭제할 수 있습니다.",
        ],
        bodyEn: [
          "Authentication bearer tokens for local accounts are held strictly in volatile JavaScript/React memory and are never persisted to cookies or Web Storage. Closing or refreshing the tab clears the session token.",
          "You can update your profile or permanently delete your local account at any time from the My Account panel.",
        ],
      },
      {
        headingKo: "3. AI 처리 및 Google Drive 연동",
        headingEn: "3. AI Processing and Optional Google Drive Sync",
        bodyKo: [
          "AI 레이아웃 추천, 문서 변환, 번역, RAG 수치 비교 기능을 실행하면 해당 요청을 처리하기 위해 선택한 텍스트 또는 문서 내용이 설정된 AI 엔진(서버 측 Google Gemini API 또는 사용자가 지정한 로컬 Ollama 서버)으로 전송됩니다.",
          "Google Drive 동기화는 사용자가 명시적으로 연결한 경우에만 클라이언트 측 OAuth 토큰을 통해 동작하며, 토큰은 외부 마케팅 목적으로 사용되거나 타사에 판매되지 않습니다.",
        ],
        bodyEn: [
          "When you invoke AI features (auto-layout, document import, translation, RAG numeric diff), the relevant slide text or document excerpt is sent to the configured AI provider (server-side Google Gemini API or your self-hosted Ollama endpoint).",
          "Google Drive sync runs only when explicitly initiated by you using client-side OAuth tokens and is never used for advertising or third-party profiling.",
        ],
      },
    ],
  },
  terms: {
    key: "terms",
    titleKo: "이용약관",
    titleEn: "Terms of Service",
    updatedAt: "2026-12-09",
    summaryKo:
      "AI Slide Builder 워크스페이스, 로컬 계정, 게스트 모드 및 AI 보조 기능 이용에 관한 기본 조건입니다.",
    summaryEn:
      "Terms governing the use of the AI Slide Builder workspace, local accounts, guest mode, and AI-assisted authoring tools.",
    sections: [
      {
        headingKo: "1. 서비스 목적 및 제공 범위",
        headingEn: "1. Scope of Service",
        bodyKo: [
          "AI Slide Builder는 16:9 프레젠테이션 작성, AI 기반 레이아웃·테마 추천, 다국어 번역, 실시간 협업 및 PPTX/PDF/웹 게시 내보내기를 지원하는 프레젠테이션 제작 환경입니다.",
          "사용자는 로그인(로컬 계정), 로컬 계정 새로 만들기, 또는 별도 가입 없는 게스트 모드 중 원하는 방식으로 즉시 에디터에 진입할 수 있습니다.",
        ],
        bodyEn: [
          "AI Slide Builder provides a 16:9 presentation authoring workspace featuring AI-assisted layout, bilingual translation, brand kit governance, live collaboration, and PPTX/PDF/HTML export.",
          "You may enter the workspace via an existing local account, by creating a new local account, or immediately via Guest Mode.",
        ],
      },
      {
        headingKo: "2. 콘텐츠 소유권 및 이용자 책임",
        headingEn: "2. Content Ownership and User Responsibilities",
        bodyKo: [
          "사용자가 에디터에 작성·업로드·내보내기한 모든 슬라이드 텍스트, 도표, 이미지, 브랜드 키트 및 템플릿에 대한 권리는 사용자(또는 해당 조직)에게 귀속됩니다.",
          "사용자는 타인의 저작권, 상표권, 개인정보 또는 비밀유지 의무를 침해하는 자료를 무단으로 업로드하거나, 자동화된 과도한 요청으로 서버 가용성을 저해하는 행위를 해서는 안 됩니다.",
        ],
        bodyEn: [
          "You retain full ownership of all slide content, charts, uploaded assets, brand kits, and custom templates you author or export.",
          "You agree not to upload infringing or unlawful material and not to abuse API endpoints or bypass rate limits.",
        ],
      },
      {
        headingKo: "3. 서비스 변경 및 중단",
        headingEn: "3. Modifications and Availability",
        bodyKo: [
          "운영 환경 또는 AI 모델 제공 정책 변화에 따라 일부 AI 엔진 기능, 외부 연동 또는 UI 구성이 예고 없이 업데이트되거나 조정될 수 있습니다.",
        ],
        bodyEn: [
          "Features, supported AI model aliases, and external integrations may be updated or adjusted as underlying dependencies evolve.",
        ],
      },
    ],
  },
  cookies: {
    key: "cookies",
    titleKo: "쿠키 및 로컬 저장소 정책",
    titleEn: "Cookie & Local Storage Policy",
    updatedAt: "2026-12-09",
    summaryKo:
      "광고·추적용 쿠키 미사용 원칙과 에디터 작업 보존을 위해 사용하는 브라우저 저장소 항목을 투명하게 공개합니다.",
    summaryEn:
      "Transparent disclosure of how browser localStorage and third-party scripts operate—without advertising or tracking cookies.",
    sections: [
      {
        headingKo: "1. 광고·행태 추적 쿠키 미사용",
        headingEn: "1. Zero Advertising or Tracking Cookies",
        bodyKo: [
          "AI Slide Builder는 광고 타기팅, 크로스사이트 추적, 제3자 분석 프로파일링을 위한 마케팅 쿠키를 생성하거나 사용하지 않습니다.",
        ],
        bodyEn: [
          "AI Slide Builder does not set advertising, cross-site tracking, or third-party behavioral analytics cookies.",
        ],
      },
      {
        headingKo: "2. 필수 브라우저 로컬 저장소(localStorage) 항목",
        headingEn: "2. Essential Browser Local Storage Keys",
        bodyKo: [
          "슬라이드 작업 자동 저장(kind_2026_slides): 게스트 모드 및 편집 중 새로고침으로 인한 작업 유실을 방지합니다.",
          "화면 언어 및 AI 엔진 설정(ai_slide_lang_pref 등): 한국어/영어/시스템 언어 연동 및 선택한 AI 모델 설정을 기억합니다.",
          "브랜드 키트·커스텀 템플릿·디자인 컨스티튜션·Drive 동기화 설정: 사용자가 직접 저장한 디자인 규칙과 작업 환경을 브라우저 내에 유지합니다.",
        ],
        bodyEn: [
          "Slide Auto-Save (kind_2026_slides): Preserves your active presentation deck across reloads in Guest Mode and regular editing.",
          "Language & AI Preferences (ai_slide_lang_pref, etc.): Remembers your UI language setting and configured AI model provider.",
          "Brand Kits, Templates & Governance: Stores user-created brand kits, personal slide templates, and Drive sync preferences locally.",
        ],
      },
      {
        headingKo: "3. 저장 데이터 관리 및 초기화",
        headingEn: "3. Managing and Clearing Stored Data",
        bodyKo: [
          "브라우저의 사이트 데이터 삭제 기능을 이용하거나 앱 내 '파일 → 기본 덱으로 초기화' 메뉴를 실행하여 저장된 슬라이드 데이터를 언제든지 초기화할 수 있습니다. Google Drive 연동 스크립트(accounts.google.com, apis.google.com)는 Drive 동기화 기능 사용 시에만 인증 목적으로 동작합니다.",
        ],
        bodyEn: [
          "You can clear stored deck data at any time via your browser site-data settings or 'File → Reset to Master Plan' inside the editor. Google Identity/API scripts are used strictly if you initiate Google Drive synchronization.",
        ],
      },
    ],
  },
  disclaimer: {
    key: "disclaimer",
    titleKo: "면책 사항",
    titleEn: "Disclaimer",
    updatedAt: "2026-12-09",
    summaryKo:
      "AI 생성 결과물의 정확성 검증, 브라우저 로컬 저장 데이터 백업 및 소프트웨어 제공 범위에 관한 안내입니다.",
    summaryEn:
      "Important notices regarding AI-generated content verification, local browser persistence, and warranty limitations.",
    sections: [
      {
        headingKo: "1. AI 생성 및 번역 결과물에 대한 면책",
        headingEn: "1. AI-Generated and Translated Content",
        bodyKo: [
          "AI 프롬프트 생성, 자동 레이아웃 추천, 다국어 번역, 사내 RAG 수치 자동 비교(RAG Auto-Pilot) 결과는 확률적 언어 모델에 의해 산출되며 사실 관계, 법률·재무 수치 또는 고유명사의 완전한 정확성을 보증하지 않습니다.",
          "공식 발표, 대외 보고서 및 계약 자료에 활용하기 전 반드시 사용자가 원본 데이터와 대조하여 최종 검증해야 합니다.",
        ],
        bodyEn: [
          "Outputs generated by AI prompts, layout recommendations, batch translation, and RAG numeric diffing are produced by probabilistic models and are not guaranteed to be error-free.",
          "Users must independently verify all facts, figures, and translations before external distribution or official presentations.",
        ],
      },
      {
        headingKo: "2. 로컬 데이터 보존 및 백업 권장",
        headingEn: "2. Local Persistence and Backups",
        bodyKo: [
          "게스트 모드 및 로컬 저장소 기반 작업물은 브라우저 캐시 삭제, 시크릿(프라이빗) 창 종료, 기기 교체 또는 저장 용량 초과 시 소실될 수 있습니다.",
          "중요한 프레젠테이션은 '파일 → JSON 저장 / 백업', 'PowerPoint 내보내기(.pptx)' 또는 'PDF 내보내기'를 통해 주기적으로 별도 보관하시기 바랍니다.",
        ],
        bodyEn: [
          "Work stored in Guest Mode or browser localStorage may be lost if browser site data is cleared, private browsing ends, or storage quotas are exceeded.",
          "Always keep regular backups of critical decks via JSON export, PPTX export, or PDF export.",
        ],
      },
      {
        headingKo: "3. 보증의 부인",
        headingEn: "3. Disclaimer of Warranties",
        bodyKo: [
          "본 소프트웨어는 관련 법령이 허용하는 최대 범위 내에서 '있는 그대로(AS-IS)' 제공되며, 특정 목적에의 적합성이나 무중단 가동에 대한 명시적·묵시적 보증을 제공하지 않습니다.",
        ],
        bodyEn: [
          "To the maximum extent permitted by applicable law, this software is provided 'AS IS' without warranties of any kind, whether express or implied.",
        ],
      },
    ],
  },
  licenses: {
    key: "licenses",
    titleKo: "오픈소스 라이선스",
    titleEn: "Open Source Licenses",
    updatedAt: "2026-12-09",
    summaryKo:
      "AI Slide Builder 자체 소프트웨어 라이선스(MIT)와 애플리케이션을 구성하는 오픈소스 기술 스택 고지입니다.",
    summaryEn:
      "The AI Slide Builder application license (MIT) and third-party open-source libraries used across the stack.",
    sections: [
      {
        headingKo: "1. 우리 앱 자체 라이선스 (AI Slide Builder)",
        headingEn: "1. Application License (AI Slide Builder)",
        bodyKo: [
          "AI Slide Builder의 프론트엔드 에디터, 레이아웃 엔진, PPTX/PDF 내보내기 파이프라인 및 서버 코드는 MIT 라이선스 하에 제공됩니다.",
        ],
        bodyEn: [
          "AI Slide Builder's editor UI, layout engine, export pipelines, and server code are distributed under the MIT License.",
        ],
      },
      {
        headingKo: "2. 사용 오픈소스 스택 및 서드파티 고지",
        headingEn: "2. Open Source Stack & Third-Party Notices",
        bodyKo: [
          "본 애플리케이션은 React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Motion, Google GenAI SDK, Express, ws, PptxGenJS, jsPDF, html2canvas 등 검증된 오픈소스 기술을 기반으로 구축되었습니다. 각 라이브러리의 정확한 버전과 라이선스는 아래 목록에서 확인할 수 있습니다.",
        ],
        bodyEn: [
          "This application is built on React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Motion, Google GenAI SDK, Express, ws, PptxGenJS, jsPDF, and html2canvas. Exact versions and licenses are listed below.",
        ],
      },
    ],
  },
};
