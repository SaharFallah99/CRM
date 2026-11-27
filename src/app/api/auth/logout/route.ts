import { ok, guard } from "@/lib/http";
import { destroySession, getSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  return guard(async () => {
    await destroySession();
    return ok({ loggedOut: true });
  });
}

export async function GET() {
  return guard(async () => {
    const user = await getSession();
    return ok({ user });
  });
}
