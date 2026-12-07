import { fail, json, sameOrigin } from "@/lib/admin/http";
import { endSession } from "@/lib/admin/session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  await endSession();
  return json({ ok: true });
}
