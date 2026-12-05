"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ className, children }: { className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={className}>
      {pending ? "Ukládám…" : children}
    </button>
  );
}
