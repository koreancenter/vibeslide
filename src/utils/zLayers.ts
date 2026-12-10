/**
 * Standardized 4-Tier Elevation & Z-Index Layer Scale
 * Prevents arbitrary z-index values (e.g. z-[160]) and guarantees predictable stacking.
 */
export const Z_LAYERS = {
  /** Tier 1: Workspace docks, timelines, and canvas overlays */
  dock: "z-20",
  /** Tier 1b: Canvas insert rail, floating selection toolbars, and resizers */
  floating: "z-30",
  /** Tier 2: Floating command window, welcome header, and top workspace banners */
  floatingWindow: "z-40",
  /** Tier 2b: Top navigation bar, dropdowns, popovers, tooltips, and context menus */
  popover: "z-50",
  /** Tier 3: Standard application modals & fullscreen presentation mode */
  modal: "z-[60]",
  /** Tier 4: Nested dialogs (e.g. legal policy over auth) */
  modalNested: "z-[70]",
  /** Tier 4b: Global toast & export progress notifications above modals */
  toast: "z-[80]",
} as const;
