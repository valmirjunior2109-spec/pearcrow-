import type { Config } from "tailwindcss";

/**
 * Os valores vivem como CSS variables em src/app/globals.css (pera e corvo). Aqui só os nomes.
 * Todas as cores de texto passam de 4.5:1 nos dois temas, claro e escuro (ver o topo do globals.css).
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      white: "#ffffff",
      black: "#000000",
      bg: "var(--bg)",
      surface: "var(--surface)",
      "surface-strong": "var(--surface-strong)",
      ink: "var(--ink)",
      muted: "var(--muted)",
      line: "var(--line)",
      "line-strong": "var(--line-strong)",
      accent: "var(--accent)",
      "accent-hover": "var(--accent-hover)",
      "accent-soft": "var(--accent-soft)",
      "on-accent": "var(--on-accent)",
      // faixas e botões de ação: corvo no claro, pera no escuro
      action: "var(--action)",
      "action-hover": "var(--action-hover)",
      "on-action": "var(--on-action)",
      card: "var(--card)",
      // o botão principal: pera com texto corvo (e o contrário nos heros cor de pera)
      pear: "var(--pear)",
      "pear-hover": "var(--pear-hover)",
      "on-pear": "var(--on-pear)",
      critical: "var(--critical)",
      "critical-soft": "var(--critical-soft)",
      success: "var(--success)",
      "success-soft": "var(--success-soft)",
      warning: "var(--warning)",
      "warning-soft": "var(--warning-soft)",
    },
    // cantos arredondados e botões em pílula
    borderRadius: {
      none: "0",
      sm: "6px",
      DEFAULT: "8px",
      md: "10px",
      lg: "14px",
      xl: "18px",
      "2xl": "22px",
      "3xl": "28px",
      full: "9999px",
    },
    boxShadow: {
      none: "none",
      // as sombras do hero (2026-12-19): fininhas, longas e claras
      card: "0 1px 2px hsl(var(--shadow-color) / 0.06), 0 12px 36px -18px hsl(var(--shadow-color) / 0.16)",
      raised: "0 1px 3px hsl(var(--shadow-color) / 0.08), 0 14px 36px -12px hsl(var(--shadow-color) / 0.22)",
      glow: "0 18px 40px -16px color-mix(in srgb, var(--glow) 55%, transparent)",
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        // títulos: geométrica e pesada
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
        // os antigos rótulos em pixel agora usam a fonte dos títulos; o pixel ficou só no nome da marca
        pixel: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
        brand: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      maxWidth: {
        page: "1120px",
        prose: "68ch",
      },
    },
  },
  plugins: [],
};

export default config;
