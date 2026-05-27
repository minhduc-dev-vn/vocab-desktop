import type { ColorPaletteOption, FontFamilyOption, PublicSettings, ThemeMode } from "../../shared/api";

interface PaletteOption {
  value: ColorPaletteOption;
  label: string;
  swatches: [string, string];
}

interface PaletteVariables {
  bg: string;
  panel: string;
  panel2: string;
  text: string;
  muted: string;
  line: string;
  brand: string;
  brand2: string;
  danger: string;
  sidebarGrad1: string;
  sidebarGrad2: string;
  sidebarGrad3: string;
  sidebarText: string;
  sidebarMuted: string;
  sidebarFooter: string;
  navBtnBg: string;
  navBtnText: string;
  navBtnHoverBorder: string;
  activeNavStart: string;
  activeNavEnd: string;
  activeNavText: string;
  accentSky: string;
  accentMint: string;
  accentAmber: string;
  accentRose: string;
  tableHeaderBg: string;
  userBubbleStart: string;
  userBubbleEnd: string;
  toastBg: string;
  shadow: string;
}

const DEFAULT_PALETTE: ColorPaletteOption = "sky-cream";

export const COLOR_PALETTE_OPTIONS: PaletteOption[] = [
  { value: "sky-cream", label: "Sky + Cream", swatches: ["#B0E1FA", "#FBF0EA"] },
  { value: "pink-mint", label: "Pink + Mint", swatches: ["#FBD6E3", "#A9EDE9"] },
  { value: "aqua-lilac", label: "Aqua + Lilac", swatches: ["#5ED1E1", "#E8BDDB"] },
  { value: "green-peach", label: "Green + Peach", swatches: ["#CAFDBF", "#FEB2BE"] },
  { value: "ice-sun", label: "Ice + Sun", swatches: ["#D3FBFB", "#FBDD97"] }
];

const PALETTE_MAP: Record<ColorPaletteOption, PaletteVariables> = {
  "sky-cream": {
    bg: "#EAF5FD",
    panel: "#FFFFFF",
    panel2: "#F8FCFF",
    text: "#10233A",
    muted: "#5D7791",
    line: "#D7E7F4",
    brand: "#2A8FD1",
    brand2: "#5EAFDF",
    danger: "#B43A38",
    sidebarGrad1: "#1A3555",
    sidebarGrad2: "#27507A",
    sidebarGrad3: "#3973A7",
    sidebarText: "#E8F4FF",
    sidebarMuted: "#BDD6ED",
    sidebarFooter: "#B5D6F2",
    navBtnBg: "rgba(255, 255, 255, 0.08)",
    navBtnText: "#DDEFFF",
    navBtnHoverBorder: "rgba(198, 227, 249, 0.7)",
    activeNavStart: "#7CC4EE",
    activeNavEnd: "#A0D8F8",
    activeNavText: "#113251",
    accentSky: "#67A8D8",
    accentMint: "#6ECAC3",
    accentAmber: "#E5B476",
    accentRose: "#E08FA7",
    tableHeaderBg: "#F1F8FF",
    userBubbleStart: "#2A8FD1",
    userBubbleEnd: "#5EAFDF",
    toastBg: "#224E77",
    shadow: "0 20px 35px rgba(35, 72, 111, 0.14)"
  },
  "pink-mint": {
    bg: "#FAEFF3",
    panel: "#FFFFFF",
    panel2: "#FFF8FB",
    text: "#2A2633",
    muted: "#756B81",
    line: "#EADCE5",
    brand: "#D67AA0",
    brand2: "#86CDC8",
    danger: "#B2455B",
    sidebarGrad1: "#51365A",
    sidebarGrad2: "#735174",
    sidebarGrad3: "#9A6E93",
    sidebarText: "#FFF1F7",
    sidebarMuted: "#F4CFE1",
    sidebarFooter: "#EFC8DA",
    navBtnBg: "rgba(255, 255, 255, 0.1)",
    navBtnText: "#FFE8F1",
    navBtnHoverBorder: "rgba(255, 214, 227, 0.85)",
    activeNavStart: "#F4BAD0",
    activeNavEnd: "#BEEDE7",
    activeNavText: "#4C2F4F",
    accentSky: "#89BDE3",
    accentMint: "#8CD5CF",
    accentAmber: "#EBC49A",
    accentRose: "#E79BB6",
    tableHeaderBg: "#FFF2F8",
    userBubbleStart: "#D67AA0",
    userBubbleEnd: "#86CDC8",
    toastBg: "#6D456E",
    shadow: "0 20px 35px rgba(109, 69, 110, 0.16)"
  },
  "aqua-lilac": {
    bg: "#EAF7FA",
    panel: "#FFFFFF",
    panel2: "#F5FCFD",
    text: "#1D2B36",
    muted: "#647A8A",
    line: "#D3E6EC",
    brand: "#46B5C8",
    brand2: "#C392C1",
    danger: "#B8456D",
    sidebarGrad1: "#1E4960",
    sidebarGrad2: "#356980",
    sidebarGrad3: "#5A7EA4",
    sidebarText: "#E8F9FC",
    sidebarMuted: "#BFE4EC",
    sidebarFooter: "#B3DBE5",
    navBtnBg: "rgba(255, 255, 255, 0.09)",
    navBtnText: "#DDF6FA",
    navBtnHoverBorder: "rgba(177, 224, 233, 0.75)",
    activeNavStart: "#7DD8E3",
    activeNavEnd: "#D8B4D5",
    activeNavText: "#1F475D",
    accentSky: "#6AB1D7",
    accentMint: "#67C8BE",
    accentAmber: "#D7AF86",
    accentRose: "#CE8AB4",
    tableHeaderBg: "#EEF9FC",
    userBubbleStart: "#46B5C8",
    userBubbleEnd: "#C392C1",
    toastBg: "#2D5F75",
    shadow: "0 20px 35px rgba(45, 95, 117, 0.15)"
  },
  "green-peach": {
    bg: "#EFF9EE",
    panel: "#FFFFFF",
    panel2: "#F7FDF6",
    text: "#1E2D25",
    muted: "#62776D",
    line: "#D7EAD7",
    brand: "#6EBC8D",
    brand2: "#E9A7B2",
    danger: "#B44B57",
    sidebarGrad1: "#214B3D",
    sidebarGrad2: "#366A53",
    sidebarGrad3: "#58937B",
    sidebarText: "#ECFAEF",
    sidebarMuted: "#C8E7CF",
    sidebarFooter: "#BFE2C7",
    navBtnBg: "rgba(255, 255, 255, 0.1)",
    navBtnText: "#E7F8EC",
    navBtnHoverBorder: "rgba(206, 236, 211, 0.85)",
    activeNavStart: "#AEE7B0",
    activeNavEnd: "#F5B8C2",
    activeNavText: "#264D3C",
    accentSky: "#84B7D8",
    accentMint: "#6CBF98",
    accentAmber: "#E5B385",
    accentRose: "#E093A6",
    tableHeaderBg: "#F2FBF1",
    userBubbleStart: "#6EBC8D",
    userBubbleEnd: "#E9A7B2",
    toastBg: "#35614E",
    shadow: "0 20px 35px rgba(53, 97, 78, 0.15)"
  },
  "ice-sun": {
    bg: "#F1FCFC",
    panel: "#FFFFFF",
    panel2: "#FAFEFE",
    text: "#23303A",
    muted: "#697782",
    line: "#DCEEEF",
    brand: "#7FC8D4",
    brand2: "#E8C270",
    danger: "#BC5A50",
    sidebarGrad1: "#2A4B5C",
    sidebarGrad2: "#3F677C",
    sidebarGrad3: "#5A839A",
    sidebarText: "#EBFAFB",
    sidebarMuted: "#CAE8EC",
    sidebarFooter: "#C3E1E6",
    navBtnBg: "rgba(255, 255, 255, 0.1)",
    navBtnText: "#E8FAFB",
    navBtnHoverBorder: "rgba(211, 251, 251, 0.85)",
    activeNavStart: "#B9EBEF",
    activeNavEnd: "#F5D68C",
    activeNavText: "#2A4E60",
    accentSky: "#80B4D5",
    accentMint: "#8BCBBE",
    accentAmber: "#E4BB6D",
    accentRose: "#D59BA3",
    tableHeaderBg: "#F3FCFD",
    userBubbleStart: "#7FC8D4",
    userBubbleEnd: "#E8C270",
    toastBg: "#3B5F73",
    shadow: "0 20px 35px rgba(59, 95, 115, 0.15)"
  }
};

export const applyAppearanceSettings = (
  settings: Pick<PublicSettings, "fontFamily" | "fontWeight" | "fontSizePx" | "colorPalette" | "theme">
) => {
  const root = document.documentElement;
  const resolvedTheme = resolveThemeMode(settings.theme);
  applyTypography(root, settings);
  applyPalette(root, settings.colorPalette, resolvedTheme);
};

const applyTypography = (
  root: HTMLElement,
  settings: Pick<PublicSettings, "fontFamily" | "fontWeight" | "fontSizePx">
) => {
  root.style.setProperty("--app-font-family", mapFontFamily(settings.fontFamily));
  root.style.setProperty("--app-font-weight", String(settings.fontWeight));
  root.style.setProperty("--app-font-size", `${settings.fontSizePx}px`);
};

const applyPalette = (root: HTMLElement, paletteId: ColorPaletteOption, theme: "light" | "dark") => {
  const palette = PALETTE_MAP[paletteId] ?? PALETTE_MAP[DEFAULT_PALETTE];

  root.style.setProperty("--bg", palette.bg);
  root.style.setProperty("--panel", palette.panel);
  root.style.setProperty("--panel-2", palette.panel2);
  root.style.setProperty("--text", palette.text);
  root.style.setProperty("--muted", palette.muted);
  root.style.setProperty("--line", palette.line);
  root.style.setProperty("--brand", palette.brand);
  root.style.setProperty("--brand-2", palette.brand2);
  root.style.setProperty("--danger", palette.danger);
  root.style.setProperty("--sidebar-grad-1", palette.sidebarGrad1);
  root.style.setProperty("--sidebar-grad-2", palette.sidebarGrad2);
  root.style.setProperty("--sidebar-grad-3", palette.sidebarGrad3);
  root.style.setProperty("--sidebar-text", palette.sidebarText);
  root.style.setProperty("--sidebar-muted", palette.sidebarMuted);
  root.style.setProperty("--sidebar-footer", palette.sidebarFooter);
  root.style.setProperty("--nav-btn-bg", palette.navBtnBg);
  root.style.setProperty("--nav-btn-text", palette.navBtnText);
  root.style.setProperty("--nav-btn-hover-border", palette.navBtnHoverBorder);
  root.style.setProperty("--active-nav-start", palette.activeNavStart);
  root.style.setProperty("--active-nav-end", palette.activeNavEnd);
  root.style.setProperty("--active-nav-text", palette.activeNavText);
  root.style.setProperty("--accent-sky", palette.accentSky);
  root.style.setProperty("--accent-mint", palette.accentMint);
  root.style.setProperty("--accent-amber", palette.accentAmber);
  root.style.setProperty("--accent-rose", palette.accentRose);
  root.style.setProperty("--table-header-bg", palette.tableHeaderBg);
  root.style.setProperty("--user-bubble-start", palette.userBubbleStart);
  root.style.setProperty("--user-bubble-end", palette.userBubbleEnd);
  root.style.setProperty("--toast-bg", palette.toastBg);
  root.style.setProperty("--shadow", palette.shadow);

  if (theme === "dark") {
    applyDarkThemeOverrides(root);
    return;
  }

  applyLightThemeOverrides(root);
};

const applyLightThemeOverrides = (root: HTMLElement) => {
  root.style.setProperty("--field-bg", "#ffffff");
  root.style.setProperty("--control-bg", "#ffffff");
  root.style.setProperty("--danger-soft-bg", "#fff4f3");
  root.style.setProperty("--danger-soft-line", "#f2c2bf");
  root.style.setProperty("--row-active-bg", "#e7f2ff");
  root.style.setProperty("--soft-bg", "#f8fcff");
  root.style.setProperty("--code-bg", "#f2f8ff");
  root.style.setProperty("--code-border", "#d2e4f8");
  root.style.setProperty("--practice-bg", "#fcfeff");
  root.style.setProperty("--practice-border", "#dbe9f8");
  root.style.setProperty("--answer-bg", "#eef6ff");
  root.style.setProperty("--answer-border", "#9dc1e6");
  root.style.setProperty("--selected-bg", "#e8f3ff");
  root.style.setProperty("--pill-bg", "#f4f9ff");
};

const applyDarkThemeOverrides = (root: HTMLElement) => {
  root.style.setProperty("--bg", "#0f1728");
  root.style.setProperty("--panel", "#17233a");
  root.style.setProperty("--panel-2", "#1d2c46");
  root.style.setProperty("--text", "#e8effc");
  root.style.setProperty("--muted", "#a7b4c8");
  root.style.setProperty("--line", "#2f4365");
  root.style.setProperty("--table-header-bg", "#1a2942");
  root.style.setProperty("--toast-bg", "#1e314b");
  root.style.setProperty("--shadow", "0 22px 36px rgba(0, 0, 0, 0.36)");

  root.style.setProperty("--field-bg", "#111b2e");
  root.style.setProperty("--control-bg", "#16233a");
  root.style.setProperty("--danger-soft-bg", "#3f2329");
  root.style.setProperty("--danger-soft-line", "#8f4454");
  root.style.setProperty("--row-active-bg", "#243b5a");
  root.style.setProperty("--soft-bg", "#131f35");
  root.style.setProperty("--code-bg", "#0f1a2c");
  root.style.setProperty("--code-border", "#31486d");
  root.style.setProperty("--practice-bg", "#122034");
  root.style.setProperty("--practice-border", "#334a70");
  root.style.setProperty("--answer-bg", "#1b2e4b");
  root.style.setProperty("--answer-border", "#4d6f9a");
  root.style.setProperty("--selected-bg", "#28436a");
  root.style.setProperty("--pill-bg", "#1d3150");
};

const resolveThemeMode = (theme: ThemeMode): "light" | "dark" => {
  if (theme === "light") {
    return "light";
  }
  if (theme === "dark") {
    return "dark";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const mapFontFamily = (value: FontFamilyOption): string => {
  if (value === "segoe-ui") {
    return "\"Segoe UI\", \"Segoe UI Variable\", Tahoma, sans-serif";
  }
  if (value === "ibm-plex-sans") {
    return "\"IBM Plex Sans\", \"Segoe UI\", sans-serif";
  }
  if (value === "georgia") {
    return "Georgia, \"Times New Roman\", serif";
  }
  return "\"Space Grotesk\", \"Segoe UI Variable\", sans-serif";
};
