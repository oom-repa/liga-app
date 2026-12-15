"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { regenerateDemoData } from "@/lib/demo-reset";

/** „Přegenerovat demo data“: jen organizátor (i demo organizátor, mění se jen ukázková liga a demo účty). */
export async function regenerateDemo() {
  await requireAdmin();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = h.get("origin") ?? (host ? `https://${host}` : undefined);
  const result = await regenerateDemoData({ origin });
  revalidatePath("/", "layout");
  return result;
}
