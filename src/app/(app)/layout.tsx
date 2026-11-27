import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { permissionsOf } from "@/lib/rbac";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/Toast";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  if (!user) redirect("/login");

  return (
    <ToastProvider>
      <AppShell user={user} permissions={permissionsOf(user.role)}>
        {children}
      </AppShell>
    </ToastProvider>
  );
}
