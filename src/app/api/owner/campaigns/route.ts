import { getDb } from "@/server/db/client";
import { BadRequest, bool, handle, readBody, str } from "@/server/http";
import { requireActor } from "@/server/session";
import { sendClinicNotice } from "@/server/store";

/** Owner prepares a clinic notice: {kind: "notice", text, approvedByPractitioner}. */
export async function POST(request: Request) {
  return handle(async () => {
    const actor = await requireActor();
    const body = await readBody(request);
    if (body.kind !== "notice") throw new BadRequest("kind must be notice");
    return sendClinicNotice(await getDb(), actor, str(body, "text", 400), bool(body, "approvedByPractitioner"));
  });
}
