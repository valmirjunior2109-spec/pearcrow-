/**
 * A logo da Pearcrow: uma pera verde-limão em degradê, mordida do lado direito, com o cabinho e a folha.
 * Vetorizada a partir da arte enviada em 2026-12-19, num quadro de 100 × 100. A mordida faz parte do contorno do corpo,
 * então o fundo aparece por ela em qualquer cor.
 *
 * A mesma arte serve ao componente (components/Logo.tsx) e às imagens geradas (favicon, ícone do iPhone, prévias de link).
 */

export const LOGO_COLORS = { pear: "#C8FF48", crow: "#15171C" } as const;

export const LOGO_VIEWBOX = "0 0 100 100";

/** Os três desenhos, já no quadro de 100 × 100. */
export const PEAR = {
  body: "M59.72 97.96C70.97 96.32 80.92 87.89 85.24 76.32C86.91 71.84 87.57 67.53 87.25 63.22C87.03 60.14 87.01 60.09 86.59 60.18C85.83 60.37 83.71 60.42 82.96 60.28C80.92 59.91 78.76 58.22 77.84 56.29C77.36 55.28 76.97 53.87 76.97 53.04C76.97 52.61 76.97 52.59 76.47 52.68C73.41 53.22 70.96 52.55 69.05 50.63C67.66 49.25 66.95 47.76 66.64 45.61C66.57 44.97 66.55 44.97 66.14 45.05C61.18 45.99 56.86 42.93 56.36 38.13C56.3 37.63 56.22 37.37 56.11 37.37C56.01 37.37 55.33 37.43 54.59 37.53C53.58 37.63 52.88 37.63 51.64 37.51C48.54 37.21 46.84 36.49 44.8 34.61C40.74 30.83 36 29.05 31.13 29.47C30.32 29.54 29.12 29.75 28.47 29.93C27.32 30.26 24.7 31.47 24.11 31.95L23.8 32.18L24.93 33.17C25.55 33.7 26.18 34.37 26.33 34.63C26.62 35.21 26.66 36.18 26.39 36.68C26.14 37.17 25.32 37.95 25.16 37.84C25.09 37.8 24.96 37.86 24.87 37.96C24.78 38.07 24.49 38.16 24.22 38.16C23.29 38.16 22.83 37.92 21.66 36.82C20.38 35.63 20.51 35.63 19.88 36.84C18.04 40.38 17.8 44.72 19.21 48.75C19.72 50.21 20.92 52.53 22.07 54.28C24.59 58.12 25.33 60.87 25.66 67.57C25.95 73.55 26.49 76.25 28.17 80.03C32.18 89.04 40.51 95.8 49.93 97.7C52.97 98.32 56.64 98.41 59.72 97.96Z",
  leaf: "M22.34 24.64C30.82 21.82 35.61 14.32 34.61 5.46C34.47 4.37 34.17 2.63 34 2.07C33.91 1.76 33.32 1.84 31.87 2.32C25.92 4.3 21.68 8.41 19.96 13.88C18.93 17.13 18.97 20.45 20.07 24.04L20.41 25.16L20.87 25.07C21.12 25.03 21.79 24.83 22.34 24.64Z",
  stem: "M24.87 37.83C24.96 37.72 25.09 37.67 25.16 37.71C25.32 37.82 26.01 37.16 26.26 36.68C26.51 36.21 26.49 35.16 26.21 34.64C26.09 34.42 25.43 33.74 24.75 33.14C22.08 30.78 19.24 26.74 18.54 24.34C18.45 24.01 18.3 23.66 18.2 23.54C18.11 23.42 18.07 23.3 18.11 23.25C18.14 23.21 18.09 22.79 17.97 22.33C17.86 21.86 17.67 20.68 17.58 19.74C17.38 17.84 17.26 17.55 16.45 17.01C15.37 16.28 13.93 16.55 13.11 17.67C12.46 18.55 12.76 21.59 13.83 25C14.25 26.33 15.26 28.58 15.62 28.96C15.79 29.14 15.89 29.33 15.84 29.37C15.75 29.46 16.61 30.89 17.61 32.3C18.66 33.79 22.57 37.7 23.16 37.87C23.87 38.08 24.68 38.05 24.87 37.83Z",
} as const;

/**
 * Os degradês da arte: o corpo vai do limão (alto, à esquerda) ao verde (baixo, à direita); a folha tem duas metades,
 * clara e escura, separadas pela nervura; o cabinho escurece em direção à pera.
 */
export const PEAR_GRADIENTS = {
  body: { x1: 19.3, y1: 30.4, x2: 86.2, y2: 97.1, stops: [[0, "#C8FF48"], [0.45, "#98E42A"], [1, "#0BAE2A"]] },
  leaf: { x1: 20.4, y1: 9.3, x2: 34.1, y2: 17.2, stops: [[0, "#C2F83A"], [0.5, "#93DD24"], [0.5, "#5EC01F"], [1, "#3A9A14"]] },
  stem: { x1: 14.7, y1: 17.5, x2: 25.3, y2: 37.2, stops: [[0, "#4E9E18"], [1, "#285E0C"]] },
} as const;

type Gradient = (typeof PEAR_GRADIENTS)[keyof typeof PEAR_GRADIENTS];

const gradientSvg = (id: string, g: Gradient) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}">` +
  g.stops.map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`).join("") +
  `</linearGradient>`;

/**
 * A logo como SVG em texto (favicon, imagens de prévia).
 * - tone "color": a arte com os degradês (o padrão);
 * - tone "crow": a pera inteira em quase preto, para fundos cor de pera (as prévias de link).
 * Com background, a logo vai sobre um quadrado dessa cor (radius arredonda os cantos); pad é a margem, em unidades.
 */
export function logoSvg({
  tone = "color",
  background,
  radius = 0,
  pad = 0,
}: { tone?: "color" | "crow"; background?: string; radius?: number; pad?: number } = {}): string {
  const size = 100 + pad * 2;
  const bg = background ? `<rect x="${-pad}" y="${-pad}" width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : "";
  const crow = tone === "crow";
  const defs = crow
    ? ""
    : `<defs>${gradientSvg("pb", PEAR_GRADIENTS.body)}${gradientSvg("pl", PEAR_GRADIENTS.leaf)}${gradientSvg("ps", PEAR_GRADIENTS.stem)}</defs>`;
  const fill = (part: "body" | "leaf" | "stem", id: string) => (crow ? LOGO_COLORS.crow : `url(#${id})`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${size} ${size}">${bg}${defs}` +
    `<path d="${PEAR.body}" fill="${fill("body", "pb")}"/>` +
    `<path d="${PEAR.leaf}" fill="${fill("leaf", "pl")}"/>` +
    `<path d="${PEAR.stem}" fill="${fill("stem", "ps")}"/></svg>`
  );
}
