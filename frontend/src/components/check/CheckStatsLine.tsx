"use client";

import { useEffect, useState } from "react";
import { CHECK_LABELS, CHECK_LABELS_PT, STATS_MIN_CHECKS, type CheckStats } from "@/lib/check/types";
import { cn } from "@/lib/cn";

/** A partir de quantos testes o total aparece: abaixo disso, um número pequeno passa a impressão de produto vazio. */
const BIG_SAMPLE = 500;

/**
 * A evidência que vem de quem usa: em quantos apps testados havia algo quebrado ("1 em cada 3"). Só contagens,
 * nada que identifique um app. Some enquanto houver poucos testes (uma amostra pequena não diz nada) ou se o banco
 * não responder.
 */
export function CheckStatsLine({ className, locale = "en" }: { className?: string; locale?: "en" | "pt" }) {
  const [stats, setStats] = useState<CheckStats | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/check/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { stats?: CheckStats | null } | null) => {
        if (alive && body?.stats) setStats(body.stats);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!stats || stats.checked < STATS_MIN_CHECKS) return null;
  const share = stats.withFailure / stats.checked;
  if (share <= 0) return null;
  // "1 em cada 3" lê melhor que uma porcentagem; o total só aparece quando já é um número que dá confiança
  const oneIn = Math.max(2, Math.round(1 / share));
  const showTotal = stats.checked >= BIG_SAMPLE;

  if (locale === "pt")
    return (
      <p className={cn("text-[15px] text-muted", className)}>
        <strong className="font-semibold text-ink">1 em cada {oneIn} apps</strong> que testamos tinha algo quebrado
        {stats.topFailure ? <>; o mais comum: {CHECK_LABELS_PT[stats.topFailure.id]}</> : null}.
        {showTotal ? <> ({stats.checked.toLocaleString("pt-BR")} apps testados.)</> : null}
      </p>
    );
  return (
    <p className={cn("text-[15px] text-muted", className)}>
      <strong className="font-semibold text-ink">1 in {oneIn} apps</strong> we checked had something broken
      {stats.topFailure ? <>; the most common: {CHECK_LABELS[stats.topFailure.id]}</> : null}.
      {showTotal ? <> ({stats.checked.toLocaleString("en-US")} apps checked.)</> : null}
    </p>
  );
}
