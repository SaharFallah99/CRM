import { ok, guard } from "@/lib/http";
import { getSession } from "@/lib/auth";
import { permissionsOf } from "@/lib/rbac";

export const runtime = "nodejs";

export async function GET() {
  return guard(async () => {
    const user = await getSession();
    return ok({ user, permissions: user ? permissionsOf(user.role) : [] });
  });
}
