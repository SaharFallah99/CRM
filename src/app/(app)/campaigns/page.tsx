import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { CampaignsView } from "./view";

export default async function CampaignsPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!can(user.role, "campaigns:view")) redirect("/customers");
  return <CampaignsView />;
}
