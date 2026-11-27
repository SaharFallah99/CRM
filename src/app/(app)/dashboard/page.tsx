import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { DashboardView } from "./view";

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!can(user.role, "dashboard:view")) redirect("/customers");
  return <DashboardView />;
}
