import Link from "next/link";

export function AdminNav() {
  return (
    <nav className="flex gap-4 text-sm font-semibold">
      <Link href="/admin">Ke schválení a role</Link>
      <Link href="/admin/zapasy">Rozpis a rozhodčí</Link>
      <Link href="/admin/liga">Liga, skupiny, týmy</Link>
    </nav>
  );
}
