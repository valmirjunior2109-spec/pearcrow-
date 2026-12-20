import type { Config } from "tailwindcss";

/**
 * Os valores vivem como CSS variables em src/app/globals.css (a identidade 8-bit). Aqui só os nomes.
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
      // o verde dos botões principais (#017A36), sempre com texto creme (5.1:1)
      action: "var(--action)",
      "action-hover": "var(--action-hover)",
      "on-action": "var(--on-action)",
      // a paleta oficial, fixa, para o que não muda com o tema. Os nomes antigos (yellow, purple, night, haze) ficaram
      // para não mexer em cada componente: yellow é o verde-claro dos selos (texto tinta), purple é o verde-pera.
      night: "#0B1F12",
      yellow: "#E3F2DF",
      purple: "#018D3E",
      "purple-light": "#5BE08F",
      green: "#018D3E",
      cream: "#FDF7E6",
      red: "#E71506",
      // o verde como texto: #017A36 no claro, #5BE08F no escuro
      "purple-text": "var(--purple-text)",
      haze: "#9DB3A3",
      card: "var(--card)",
      pop: "var(--pop)",
      mint: "var(--mint)",
      spot: "var(--spot)",
      // o verde-pera claro dos botões principais, com texto tinta (on-pear)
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
      glow: "0 18px 40px -16px color-mix(in srgb, var(--glow-blue) 55%, transparent)",
      // o brilho roxo suave (o nome ficou da fase pixel; usado em botões e cartões em destaque)
      pixel: "0 8px 24px -10px color-mix(in srgb, var(--brand-purple) 70%, transparent)",
      "pixel-lg": "0 18px 44px -16px color-mix(in srgb, var(--brand-purple) 75%, transparent)",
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
