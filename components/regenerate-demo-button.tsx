"use client";

import { useState } from "react";
import { regenerateDemo } from "@/app/demo-actions";

/** Klíče rozepsaných zápisů v tomto prohlížeči (components/recorder.tsx). */
const LOCAL_PREFIXES = ["zapis:"];

/** Tlačítko „Přegenerovat demo data“ s potvrzením (administrace a stránka O tomto demu). */
export function RegenerateDemoButton() {
  const [state, setState] = useState<"idle" | "pending" | "done" | "error">("idle");

  async function run() {
    if (!confirm("Smazat všechna demo data (zápasy, zápisy, sestavy, změny soupisek a rolí) a nahrát výchozí ukázkovou sadu?")) return;
    setState("pending");
    try {
      await regenerateDemo();
      // Rozepsané zápisy v tomto telefonu by k novým datům nepatřily.
      for (const key of Object.keys(localStorage)) if (LOCAL_PREFIXES.some((p) => key.startsWith(p))) localStorage.removeItem(key);
      setState("done");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="grid gap-1">
      <button type="button" onClick={run} disabled={state === "pending"} className="btn">
        {state === "pending" ? "Přegenerovávám…" : "Přegenerovat demo data"}
      </button>
      <p className="text-xs text-slate-500">
        {state === "done"
          ? "Hotovo: demo je ve výchozím stavu (2. kolo se hraje dnes)."
          : state === "error"
            ? "Nepovedlo se, zkuste to prosím znovu."
            : "Vrátí ukázkovou ligu do výchozího stavu s daty podle dneška, včetně demo účtů všech rolí."}
      </p>
    </div>
  );
}
