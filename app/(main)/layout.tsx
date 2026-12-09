import { createClient } from "@/lib/supabase/server";
import { FAKE_MODE, FAKE_USER } from "@/lib/fake-mode";
import { AppProvider } from "@/components/app-context";
import SettingsGear from "@/components/settings-gear";
import TabBar from "@/components/tab-bar";
import ProfileGate from "@/components/profile-gate";
import "../features.css";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  let user = FAKE_USER;
  if (!FAKE_MODE) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    user = { id: (data?.claims?.sub as string) ?? "", email: (data?.claims?.email as string) ?? "" };
  }
  return (
    <AppProvider userId={user.id} email={user.email}>
      <main className="page with-tabs">
        <SettingsGear />
        {children}
      </main>
      <TabBar />
      <ProfileGate />
    </AppProvider>
  );
}
