/** O feedback de dentro do produto: as opções, os limites e os rótulos compartilhados entre o formulário, a API e o /admin. */

export const FEEDBACK_CATEGORIES = [
  { value: "experience", label: "Rate your experience" },
  { value: "problem", label: "Report a problem" },
  { value: "suggestion", label: "Suggest an improvement" },
  { value: "general", label: "General feedback" },
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]["value"];

export const FEEDBACK_SEVERITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
] as const;
export type FeedbackSeverity = (typeof FEEDBACK_SEVERITIES)[number]["value"];

/** A closed list, so the page address (with ids and parameters) never leaves the browser. The sections of earlier products stay for the feedback already saved. */
export const FEEDBACK_AREAS = {
  home: "Home",
  app: "The app",
  check: "Pearcrow Check",
  report: "Check report",
  fix: "Pearcrow Fix",
  monitor: "Pearcrow Monitor",
  billing: "Billing",
  founding: "Founding Customers",
  guides: "Guides",
  other: "Other page",
} as const;
export type FeedbackArea = keyof typeof FEEDBACK_AREAS;

export const FEEDBACK_SCREENS = ["desktop", "mobile"] as const;
export type FeedbackScreen = (typeof FEEDBACK_SCREENS)[number];

export const PRODUCT_MESSAGE_MAX = 4000;
export const PRODUCT_CONTEXT_MAX = 2000;
/** Menos que isso entre abrir o formulário e enviar é robô, não gente. O formulário espera o que faltar antes de enviar. */
export const PRODUCT_MIN_FILL_MS = 1500;

export function feedbackArea(pathname: string): FeedbackArea {
  if (pathname === "/") return "home";
  return /^\/app(?:\/|$)/.test(pathname) ? "app" : "other";
}

/** No button on the owner's page. */
export function feedbackHidden(pathname: string): boolean {
  return /^\/admin(?:\/|$)/.test(pathname);
}
