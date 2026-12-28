import { getDb } from "@/server/db/client";
import { BadRequest, handle, readBody } from "@/server/http";
import { requireActor } from "@/server/session";
import { callNext } from "@/server/store";

/** {currentId}: the token the screen shows with the doctor, or null. A repeated tap then changes nothing. */
export async function POST(request: Request, ctx: { params: Promise<{ doctorId: string }> }) {
  return handle(async () => {
    const actor = await requireActor();
    const { doctorId } = await ctx.params;
    const { currentId } = await readBody(request);
    if (currentId !== null && typeof currentId !== "string") throw new BadRequest("currentId must be a token id or null");
    return callNext(await getDb(), actor, doctorId, new Date(), currentId);
  });
}
