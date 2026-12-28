import { getDb } from "@/server/db/client";
import { consentPatch, handle, readBody } from "@/server/http";
import { requireActor } from "@/server/session";
import { setConsentAtDesk } from "@/server/store";

/** The patient asked at the desk to change their message choices. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const actor = await requireActor();
    const { id } = await ctx.params;
    return { consent: await setConsentAtDesk(await getDb(), actor, id, consentPatch(await readBody(request))) };
  });
}
