"use client";

import { useEffect, useRef } from "react";
import { sendFunnelEvent } from "@/lib/funnel";

/** O caminho no formato que o evento aceita (a-z, 0-9 e hífen, até 40): "/" vira "home". */
function pageKey(pathname: string): string {
  return pathname.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "") || "home";
}

/**
 * Conta a visita (uma vez por carregamento) e os cliques em qualquer elemento com data-cta,
 * assim os links da página continuam sendo HTML do servidor.
 */
export function WaitlistTracker() {
  const sent = useRef(false);
  useEffect(() => {
    if (!sent.current) {
      sent.current = true;
      // a página vai no detalhe ("guides-blank-white-screen-after-deploy"): mostra quais páginas o ChatGPT e o Google trazem
      sendFunnelEvent("page_view", pageKey(window.location.pathname));
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("[data-cta]") : null;
      const cta = target?.getAttribute("data-cta");
      if (cta) sendFunnelEvent("cta_click", cta);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
