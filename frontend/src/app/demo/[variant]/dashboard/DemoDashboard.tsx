"use client";

import { useEffect } from "react";

type Account = { plan: { name: string } };

/**
 * O bug de propósito: o painel lê o plano de uma conta que não carregou, e o navegador registra
 * "TypeError: Cannot read properties of undefined (reading 'name')", como um app feito com IA costuma fazer.
 */
export function DemoDashboard() {
  useEffect(() => {
    const account = (window as unknown as { acmeAccount?: Account }).acmeAccount;
    window.setTimeout(() => {
      document.title = `Acme · ${(account as Account).plan.name}`;
    }, 300);
  }, []);
  return <p className="mt-4 text-muted">Loading your workspace…</p>;
}
