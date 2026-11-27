import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { TeamView } from "./view";

export default async function TeamPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!can(user.role, "users:view")) redirect("/customers");
  return <TeamView />;
}
