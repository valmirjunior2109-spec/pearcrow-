"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * A curva amarela da marca. "top" continua o cabeçalho amarelo e desce em curva para dentro do hero
 * (mais funda na esquerda); "bottom" sobe da esquerda para a direita e fecha o hero.
 *
 * Movimento: ondulações correm devagar pela borda da curva, como água. Duas camadas: a de trás,
 * roxa, mais larga e na direção contrária, dá profundidade; a da frente é o amarelo cheio.
 * - É contínuo (decisão de marca; exceção à regra dos 5 s do globals.css).
 * - Pausa quando a curva sai da tela e quando a aba fica em segundo plano.
 * - Com "reduzir movimento", fica parada.
 * Decorativa: aria-hidden, sem conteúdo.
 */

const W = 1440;
const VIEW_H = 120;
const STEPS = 48;

type Pt = [number, number];
type Curve = { p0: Pt; c1: Pt; c2: Pt; p3: Pt };

// as curvas paradas (a mesma forma de antes), com folga em cima e embaixo para a onda
const CURVES: Record<"top" | "bottom", Curve> = {
  top: { p0: [W, 22], c1: [1040, 22], c2: [640, 100], p3: [0, 100] },
  bottom: { p0: [0, 98], c1: [520, 98], c2: [1000, 78], p3: [W, 18] },
};

// cada camada: amplitude (unidades do viewBox), comprimento de onda, velocidade (rad/s), sentido
const LAYERS = {
  back: { amp: 11, wave: 620, speed: 0.55, dir: -1, lift: -7 },
  front: { amp: 7, wave: 420, speed: 0.8, dir: 1, lift: 0 },
} as const;

function bez(c: Curve, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
  return [a * c.p0[0] + b * c.c1[0] + d * c.c2[0] + e * c.p3[0], a * c.p0[1] + b * c.c1[1] + d * c.c2[1] + e * c.p3[1]];
}

function path(edge: "top" | "bottom", layer: (typeof LAYERS)[keyof typeof LAYERS], time: number): string {
  const c = CURVES[edge];
  const phase = layer.dir * layer.speed * time;
  // a onda some nas pontas (sen(πt)), então as bordas da curva continuam encostando nos cantos
  const pts: string[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const [x, y] = bez(c, t);
    const fade = 0.35 + 0.65 * Math.sin(Math.PI * t);
    // a camada de trás aparece do lado de fora do amarelo: abaixo da curva de cima, acima da de baixo
    const lift = edge === "top" ? -layer.lift : layer.lift;
    const wy = y + lift + layer.amp * fade * Math.sin((2 * Math.PI * x) / layer.wave + phase);
    pts.push(`${x.toFixed(1)} ${wy.toFixed(2)}`);
  }
  const line = pts.join("L");
  return edge === "top" ? `M0 0H${W}V${pts[0].split(" ")[1]}L${line}Z` : `M0 ${VIEW_H}V${pts[0].split(" ")[1]}L${line}V${VIEW_H}Z`;
}

export function Swoosh({ edge, className }: { edge: "top" | "bottom"; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const back = useRef<SVGPathElement>(null);
  const front = useRef<SVGPathElement>(null);

  useEffect(() => {
    const root = svg.current;
    if (!root || !back.current || !front.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const b = back.current;
    const f = front.current;

    let raf = 0;
    let visible = true;
    const start = performance.now();
    const frame = (now: number) => {
      const time = (now - start) / 1000;
      b.setAttribute("d", path(edge, LAYERS.back, time));
      f.setAttribute("d", path(edge, LAYERS.front, time));
      raf = visible ? requestAnimationFrame(frame) : 0;
    };

    // só anima enquanto a curva está na tela (o requestAnimationFrame já para sozinho em aba escondida)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(root);
    raf = requestAnimationFrame(frame);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [edge]);

  return (
    <svg
      ref={svg}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${W} ${VIEW_H}`}
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-x-0 block h-[clamp(44px,8vw,120px)] w-full", edge === "top" ? "top-0" : "bottom-0", className)}
    >
      <path ref={back} d={path(edge, LAYERS.back, 0)} fill="var(--brand-purple)" />
      <path ref={front} d={path(edge, LAYERS.front, 0)} fill="var(--brand-yellow)" />
    </svg>
  );
}
