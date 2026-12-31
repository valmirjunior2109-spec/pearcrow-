"use client";

import { useEffect, useState } from "react";

/** As notas do app de demonstração: pede uma API que responde 401, como uma chave do Supabase que ficou de fora. */
export function DemoNotes() {
  const [state, setState] = useState("Loading notes…");
  useEffect(() => {
    fetch("/api/demo/notes")
      .then((response) => setState(response.ok ? "Your notes" : "Couldn't load your notes."))
      .catch(() => setState("Couldn't load your notes."));
  }, []);
  return <p className="mt-8 rounded-md border border-line bg-card p-4 text-muted">{state}</p>;
}
