import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import { getCurrentUser } from "@/lib/session";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <>
      <Sidebar role={user.role} />
      <div className="app">
        <Topbar user={user} />
        <main className="content">
          {user.preview && (
            <div className="setup-banner">
              <span>⚑</span>
              <span>
                Design preview — Supabase isn&apos;t connected yet, so screens
                show seed data. See <strong>SETUP.md</strong> to go live.
              </span>
            </div>
          )}
          {children}
        </main>
      </div>
    </>
  );
}
