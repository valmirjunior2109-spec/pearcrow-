"use client";

import * as React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { motion, MotionConfig } from "motion/react";
import { ChevronDown, ScanSearch, Wrench } from "lucide-react";

/**
 * O hero em forma de fluxo: à esquerda, o que entra (as páginas e requisições do app); no meio, o cartão com o
 * resultado; à direita, para onde a evidência vai (o agente de código, o link do relatório). Adaptado do bloco
 * "RevOps pipeline hero" do 21st.dev para os tokens do site (tailwind.config.ts): sem a paleta padrão do Tailwind
 * e sem os tokens do shadcn, por isso as cores aqui são bg, ink, muted, line, card, surface, accent e critical.
 *
 * Movimento: os pulsos correm pelas linhas ativas por menos de 5 s e param (WCAG 2.2.2). Voltam a correr quando a
 * pessoa troca o exemplo ou passa o mouse num nó. "Reduzir movimento" desliga tudo (MotionConfig reducedMotion).
 */

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface PipelineNode {
  id: string;
  name: string;
  role: "source" | "destination";
  status: string;
  category: string;
  icon: React.ReactNode;
}

/** Um achado no cartão do meio: um erro (vermelho) ou uma página que passou (verde). */
export interface PipelineFinding {
  id: string;
  label: string;
  kind: "error" | "ok";
  dimmed?: boolean;
}

export interface QuerySegment {
  text: string;
  bold?: boolean;
}

/** Um exemplo: a frase da barra, os achados e quais linhas acendem. */
export interface PipelinePreset {
  id: string;
  label: string;
  summary: string;
  segments: QuerySegment[];
  findings: PipelineFinding[];
  activeSourceIds: string[];
  activeDestinationIds: string[];
}

export interface PipelineHeroProps {
  /** A etiqueta acima do título. */
  tag?: React.ReactNode;
  headline: React.ReactNode;
  headlineId?: string;
  subtitle?: React.ReactNode;
  /** A ação do hero (o formulário do teste grátis). */
  action?: React.ReactNode;
  checkLabel: string;
  fixLabel: string;
  presets: PipelinePreset[];
  sources: PipelineNode[];
  destinations: PipelineNode[];
  /** O selo no pé do cartão do meio (a pera). */
  badge?: React.ReactNode;
  /** Rótulos acessíveis do diagrama. */
  labels: { diagram: string; choosePreset: string; presetList: string; switchPreset: string; source: string; destination: string };
  /** O aviso de que o exemplo é inventado. */
  caption?: string;
  stripLabel?: string;
  stripItems?: string[];
  animatePulses?: boolean;
  onPresetChange?: (preset: PipelinePreset) => void;
  onNodeSelect?: (node: PipelineNode | null) => void;
  className?: string;
}

interface PathSpec {
  id: string;
  d: string;
  nodeIds: string[];
  side: "left" | "right";
}

const LEFT_PATH_SPECS: PathSpec[] = [
  { id: "left-top", d: "M 0 44 L 164 44 Q 178 44 188 54 L 284 150 Q 294 160 308 160 L 315 160", nodeIds: ["s1", "s2"], side: "left" },
  { id: "left-mid", d: "M 0 160 L 315 160", nodeIds: ["s3"], side: "left" },
  { id: "left-bottom", d: "M 0 276 L 164 276 Q 178 276 188 266 L 284 170 Q 294 160 308 160 L 315 160", nodeIds: ["s4", "s5"], side: "left" },
];

const CENTER_BRIDGE_LEFT = "M 315 160 L 408 160";
const CENTER_BRIDGE_RIGHT = "M 792 160 L 885 160";

const RIGHT_PATH_SPECS: PathSpec[] = [
  { id: "right-1", d: "M 885 160 L 936 160 Q 956 160 956 140 L 956 60 Q 956 40 976 40 L 1200 40", nodeIds: ["d1"], side: "right" },
  { id: "right-2", d: "M 885 160 L 936 160 Q 956 160 956 140 L 956 136 Q 956 120 972 120 L 1200 120", nodeIds: ["d2"], side: "right" },
  { id: "right-3", d: "M 885 160 L 936 160 Q 956 160 956 180 L 956 184 Q 956 200 972 200 L 1200 200", nodeIds: ["d3"], side: "right" },
  { id: "right-4", d: "M 885 160 L 936 160 Q 956 160 956 180 L 956 260 Q 956 280 976 280 L 1200 280", nodeIds: ["d4"], side: "right" },
];

// as posições pela ordem dos nós (as linhas acima usam s1..s5 e d1..d4)
const LEFT_COORDS = [
  { left: "11%", top: "13.75%" },
  { left: "19.67%", top: "31.875%" },
  { left: "15.33%", top: "50%" },
  { left: "19.67%", top: "68.125%" },
  { left: "11%", top: "86.25%" },
];
const RIGHT_COORDS = [
  { left: "87%", top: "12.5%" },
  { left: "87%", top: "37.5%" },
  { left: "87%", top: "62.5%" },
  { left: "87%", top: "87.5%" },
];

const CARD_SHADOW = "shadow-[0_12px_36px_-18px_hsl(var(--shadow-color)/0.22)]";
const BAR_SHADOW = "shadow-[0_10px_28px_-10px_hsl(var(--shadow-color)/0.2)]";
const NODE =
  "flex h-10 w-10 items-center justify-center rounded-full border bg-card text-ink shadow-card transition-[opacity,border-color,box-shadow] duration-200";

function PipelineTrack({
  d,
  highlighted,
  pulse,
  pulseKey,
  dashArray = "28 240",
  dashSpan = 268,
  duration = 2.4,
  repeat = 1,
}: {
  d: string;
  highlighted: boolean;
  pulse: boolean;
  pulseKey: number;
  dashArray?: string;
  dashSpan?: number;
  duration?: number;
  repeat?: number;
}) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeWidth={highlighted ? 1.5 : 1}
        className={cn("transition-[stroke] duration-300", highlighted ? "stroke-line-strong" : "stroke-line")}
      />
      {pulse && highlighted && (
        <motion.path
          key={pulseKey}
          d={d}
          fill="none"
          vectorEffect="non-scaling-stroke"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray={dashArray}
          initial={{ strokeDashoffset: dashSpan, opacity: 0 }}
          animate={{ strokeDashoffset: 0, opacity: [0, 1, 1, 0] }}
          transition={{ duration, repeat, ease: "linear" }}
          className="stroke-[color:var(--brand-green)]"
        />
      )}
    </g>
  );
}

function FindingPill({ finding }: { finding: PipelineFinding }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border bg-card px-2 py-1 font-mono text-[11.5px] font-medium",
        finding.dimmed ? "border-line text-muted" : "border-line text-ink shadow-card",
      )}
    >
      <span aria-hidden="true" className={cn("h-1.5 w-1.5 shrink-0 rounded-full", finding.kind === "error" ? "bg-[color:var(--brand-red)]" : "bg-[color:var(--brand-green)]")} />
      {finding.label}
    </div>
  );
}

export function PipelineHero({
  tag,
  headline,
  headlineId = "hero-heading",
  subtitle,
  action,
  checkLabel,
  fixLabel,
  presets,
  sources,
  destinations,
  badge,
  labels,
  caption,
  stripLabel,
  stripItems = [],
  animatePulses = true,
  onPresetChange,
  onNodeSelect,
  className,
}: PipelineHeroProps) {
  const [activePresetId, setActivePresetId] = React.useState(presets[0]?.id);
  const [presetMenuOpen, setPresetMenuOpen] = React.useState(false);
  const [hoveredNodeId, setHoveredNodeId] = React.useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
  const [hoveredStage, setHoveredStage] = React.useState<"check" | "fix" | null>(null);
  // cada interação recomeça os pulsos uma vez
  const [pulseKey, setPulseKey] = React.useState(0);
  const replay = () => setPulseKey((k) => k + 1);

  const activePreset = presets.find((p) => p.id === activePresetId) ?? presets[0];
  const presetIndex = presets.indexOf(activePreset);

  // os nós recebem ids de posição (s1..s5, d1..d4) para casar com as linhas do desenho
  const left = sources.slice(0, 5).map((node, i) => ({ node, slot: `s${i + 1}`, coord: LEFT_COORDS[i] }));
  const right = destinations.slice(0, 4).map((node, i) => ({ node, slot: `d${i + 1}`, coord: RIGHT_COORDS[i] }));
  const slotOf = (id: string) => [...left, ...right].find((x) => x.node.id === id)?.slot;

  const focusedNodeId = hoveredNodeId ?? selectedNodeId;
  const focusedNode = [...sources, ...destinations].find((n) => n.id === focusedNodeId) ?? null;
  const focusedSlot = focusedNodeId ? slotOf(focusedNodeId) : undefined;

  const selectPreset = (preset: PipelinePreset) => {
    setActivePresetId(preset.id);
    setPresetMenuOpen(false);
    replay();
    onPresetChange?.(preset);
  };
  const cyclePreset = () => selectPreset(presets[(presetIndex + 1) % presets.length]);

  const clickNode = (node: PipelineNode) => {
    const next = selectedNodeId === node.id ? null : node.id;
    setSelectedNodeId(next);
    replay();
    onNodeSelect?.(next ? node : null);
  };
  const hoverNode = (id: string | null) => {
    setHoveredNodeId(id);
    if (id) replay();
  };
  const hoverStage = (stage: "check" | "fix" | null) => {
    setHoveredStage(stage);
    if (stage) replay();
  };

  const activeSlots = new Set(
    [...activePreset.activeSourceIds, ...activePreset.activeDestinationIds].map(slotOf).filter((s): s is string => Boolean(s)),
  );

  const isPathHighlighted = (spec: PathSpec) => {
    if (hoveredStage === "check") return spec.side === "left";
    if (hoveredStage === "fix") return spec.side === "right";
    if (focusedSlot) return spec.nodeIds.includes(focusedSlot);
    return spec.nodeIds.some((slot) => activeSlots.has(slot));
  };
  const isNodeActive = (node: PipelineNode, slot: string) => {
    if (hoveredStage === "check" && node.role === "source") return true;
    if (hoveredStage === "fix" && node.role === "destination") return true;
    if (focusedNodeId === node.id) return true;
    return activeSlots.has(slot);
  };

  const presetText = activePreset.segments.map((segment, index) => (
    <span key={index} className={segment.bold ? "font-semibold text-ink" : "text-muted"}>
      {segment.text}
    </span>
  ));

  const errors = activePreset.findings.filter((f) => !f.dimmed);
  const dimmed = activePreset.findings.filter((f) => f.dimmed);

  const nodeButton = ({ node, slot, coord }: { node: PipelineNode; slot: string; coord: { left: string; top: string } }) => {
    const active = isNodeActive(node, slot);
    const selected = selectedNodeId === node.id;
    return (
      <button
        key={node.id}
        type="button"
        aria-pressed={selected}
        aria-label={`${node.name}, ${node.role === "source" ? labels.source : labels.destination}: ${node.status}`}
        onClick={() => clickNode(node)}
        onMouseEnter={() => hoverNode(node.id)}
        onMouseLeave={() => hoverNode(null)}
        style={{ left: coord.left, top: coord.top }}
        className={cn(
          NODE,
          "absolute z-20 -translate-x-1/2 -translate-y-1/2 hover:border-line-strong hover:shadow-raised",
          selected ? "border-2 border-accent" : "border-line",
          active || selected ? "opacity-100" : "opacity-50 hover:opacity-100",
        )}
      >
        {node.icon}
      </button>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <section aria-labelledby={headlineId} className={cn("relative w-full overflow-x-clip bg-bg text-ink", className)}>
        {/* as linhas finas de arquitetura no topo, decorativas */}
        <svg
          viewBox="0 0 1440 280"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-56 w-full text-line"
          aria-hidden="true"
        >
          <path d="M 0 198 L 368 198 Q 392 198 392 174 L 392 0" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path
            d="M 852 0 L 852 54 Q 852 78 876 78 L 1168 78 Q 1192 78 1192 102 L 1192 132 Q 1192 156 1216 156 L 1440 156"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* o texto e a ação */}
        <div className="relative z-10 mx-auto max-w-4xl px-4 pt-10 text-center sm:px-6 sm:pt-16 lg:pt-20">
          {tag && <div className="hidden justify-center sm:flex">{tag}</div>}
          <h1
            id={headlineId}
            className="mx-auto mt-5 max-w-[17ch] text-[2.3rem] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-[3.4rem] lg:text-[4rem]"
          >
            {headline}
          </h1>
          {subtitle && <p className="mx-auto mt-5 max-w-[56ch] text-base leading-relaxed text-muted sm:text-lg">{subtitle}</p>}
          {action && <div className="mx-auto mt-8 max-w-xl text-left">{action}</div>}
        </div>

        {/* o diagrama, no desktop */}
        <div className="relative mx-auto mt-14 hidden h-[320px] w-full max-w-screen-2xl lg:block" role="group" aria-label={labels.diagram}>
          <svg
            viewBox="0 0 1200 320"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
            aria-hidden="true"
          >
            {LEFT_PATH_SPECS.map((spec) => (
              <PipelineTrack key={spec.id} d={spec.d} highlighted={isPathHighlighted(spec)} pulse={animatePulses} pulseKey={pulseKey} />
            ))}
            <PipelineTrack d={CENTER_BRIDGE_LEFT} highlighted pulse={animatePulses} pulseKey={pulseKey} dashArray="20 96" dashSpan={116} duration={1.6} repeat={2} />
            <PipelineTrack d={CENTER_BRIDGE_RIGHT} highlighted pulse={animatePulses} pulseKey={pulseKey} dashArray="20 96" dashSpan={116} duration={1.6} repeat={2} />
            {RIGHT_PATH_SPECS.map((spec) => (
              <PipelineTrack key={spec.id} d={spec.d} highlighted={isPathHighlighted(spec)} pulse={animatePulses} pulseKey={pulseKey} />
            ))}
          </svg>

          {left.map(nodeButton)}

          <button
            type="button"
            onMouseEnter={() => hoverStage("check")}
            onMouseLeave={() => hoverStage(null)}
            onClick={() => hoverStage(hoveredStage === "check" ? null : "check")}
            style={{ left: "26.25%", top: "50%" }}
            className="absolute z-20 inline-flex min-h-8 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-bg shadow-card transition-transform duration-150 active:scale-95"
          >
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            {checkLabel}
          </button>

          {/* o cartão do meio: o exemplo e o que ele achou */}
          <div style={{ left: "34%", width: "32%", top: "44px", height: "220px" }} className={cn("absolute z-10 rounded-2xl border border-line bg-card", CARD_SHADOW)}>
            <div aria-live="polite" className="relative z-10 flex h-full flex-col items-center justify-start gap-2 px-3 pb-6 pt-[86px]">
              <p className="sr-only">{activePreset.summary}</p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {errors.slice(0, 3).map((f) => (
                  <FindingPill key={f.id} finding={f} />
                ))}
              </div>
              {dimmed.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 opacity-70">
                  {dimmed.slice(0, 2).map((f) => (
                    <FindingPill key={f.id} finding={f} />
                  ))}
                </div>
              )}
            </div>

            {/* o sonar saindo da pera */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden="true">
              {["h-16 w-16 bg-surface", "h-28 w-28", "h-40 w-40", "h-52 w-52"].map((size, i) => (
                <div
                  key={size}
                  style={{ opacity: 1 - i * 0.22 }}
                  className={cn("absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full border border-line", size)}
                />
              ))}
            </div>

            {/* a barra com o exemplo: clica para o próximo, ou escolhe na lista */}
            <div className="absolute left-1/2 top-[28px] z-30 w-[116%] max-w-xl -translate-x-1/2">
              <div className={cn("relative flex items-center justify-between gap-2 rounded-xl border border-line bg-card px-3.5 py-2.5", BAR_SHADOW)}>
                <button
                  type="button"
                  onClick={cyclePreset}
                  title={labels.switchPreset}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left text-[12.5px] leading-snug"
                >
                  <ScanSearch className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span className="truncate">{presetText}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPresetMenuOpen((open) => !open)}
                  aria-haspopup="listbox"
                  aria-expanded={presetMenuOpen}
                  aria-label={labels.choosePreset}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-1.5 text-[11px] font-medium tabular-nums text-muted hover:text-ink"
                >
                  {presetIndex + 1}/{presets.length}
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </button>
                {presetMenuOpen && (
                  <div role="listbox" aria-label={labels.presetList} className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-line bg-card p-1.5 shadow-raised">
                    {presets.map((preset) => {
                      const current = preset.id === activePreset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="option"
                          aria-selected={current}
                          onClick={() => selectPreset(preset)}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs",
                            current ? "bg-surface font-semibold text-ink" : "text-muted hover:bg-surface hover:text-ink",
                          )}
                        >
                          <span className="truncate font-mono">{preset.label}</span>
                          <span className="shrink-0 text-[11px] tabular-nums text-muted">{preset.findings.filter((f) => f.kind === "error").length} ✗</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {badge && (
              <div className="absolute bottom-0 left-1/2 z-20 flex h-12 w-12 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border border-line bg-card shadow-raised">
                {badge}
              </div>
            )}

            {focusedNode && (
              <div
                aria-live="polite"
                className="absolute -bottom-12 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-card px-3 py-1 text-[11px] font-medium shadow-card"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[color:var(--brand-green)]" />
                <span>{focusedNode.name}</span>
                <span className="text-muted">{focusedNode.category}</span>
                <span className="tabular-nums text-muted">{focusedNode.status}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onMouseEnter={() => hoverStage("fix")}
            onMouseLeave={() => hoverStage(null)}
            onClick={() => hoverStage(hoveredStage === "fix" ? null : "fix")}
            style={{ left: "73.75%", top: "50%" }}
            className="absolute z-20 inline-flex min-h-8 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-bg shadow-card transition-transform duration-150 active:scale-95"
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            {fixLabel}
          </button>

          {right.map(nodeButton)}
        </div>

        {/* o diagrama no celular e no tablet: empilhado */}
        <div className="mx-auto mt-12 flex max-w-lg flex-col items-center px-4 lg:hidden" role="group" aria-label={labels.diagram}>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {left.map(({ node }) => (
              <button
                key={node.id}
                type="button"
                aria-pressed={selectedNodeId === node.id}
                aria-label={`${node.name}, ${labels.source}: ${node.status}`}
                onClick={() => clickNode(node)}
                className={cn(NODE, selectedNodeId === node.id ? "border-2 border-accent" : "border-line")}
              >
                {node.icon}
              </button>
            ))}
          </div>
          <div className="h-5 w-px bg-line" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-bg">
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            {checkLabel}
          </span>
          <div className="h-5 w-px bg-line" aria-hidden="true" />

          <div className={cn("relative w-full rounded-2xl border border-line bg-card p-4 pb-9", CARD_SHADOW)}>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2.5">
              <button type="button" onClick={cyclePreset} title={labels.switchPreset} className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs leading-snug">
                <ScanSearch className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>{presetText}</span>
              </button>
              <span className="shrink-0 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted">
                {presetIndex + 1}/{presets.length}
              </span>
            </div>
            <div aria-live="polite" className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <p className="sr-only">{activePreset.summary}</p>
              {activePreset.findings.slice(0, 3).map((f) => (
                <FindingPill key={f.id} finding={f} />
              ))}
            </div>
            {badge && (
              <div className="absolute bottom-0 left-1/2 flex h-11 w-11 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border border-line bg-card shadow-raised">
                {badge}
              </div>
            )}
          </div>

          <div className="mt-6 h-5 w-px bg-line" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-bg">
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            {fixLabel}
          </span>
          <div className="h-5 w-px bg-line" aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {right.map(({ node }) => (
              <button
                key={node.id}
                type="button"
                aria-pressed={selectedNodeId === node.id}
                aria-label={`${node.name}, ${labels.destination}: ${node.status}`}
                onClick={() => clickNode(node)}
                className={cn(NODE, selectedNodeId === node.id ? "border-2 border-accent" : "border-line")}
              >
                {node.icon}
              </button>
            ))}
          </div>
          {focusedNode && (
            <p aria-live="polite" className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs shadow-card">
              <span className="font-semibold">{focusedNode.name}</span>
              <span className="text-muted">{focusedNode.status}</span>
            </p>
          )}
        </div>

        {caption && <p className="mx-auto mt-10 max-w-xl px-4 text-center text-[13px] text-muted lg:mt-14">{caption}</p>}

        {/* para quem é: as ferramentas de quem constrói com IA, em texto, sem logos de terceiros */}
        {stripItems.length > 0 && (
          <div className="mx-auto mt-10 max-w-6xl px-4 pb-14 text-center sm:px-6 lg:px-8">
            {stripLabel && <p className="text-[13px] font-medium text-muted">{stripLabel}</p>}
            <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-9 gap-y-3 font-display text-[19px] font-bold tracking-[-0.01em] text-muted sm:gap-x-12">
              {stripItems.map((name) => (
                <li key={name} className="transition-colors hover:text-ink">
                  {name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </MotionConfig>
  );
}

export default PipelineHero;
