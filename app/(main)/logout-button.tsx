"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clearSession } from "@/lib/session-store";
import { FAKE_MODE } from "@/lib/fake-mode";
import { useApp } from "@/components/app-context";

export default function LogoutButton() {
  const router = useRouter();
  const { userId } = useApp();
  return (
    <button
      type="button"
      onClick={async () => {
        clearSession(userId);
        if (!FAKE_MODE) await createClient().auth.signOut();
        router.replace("/login");
        router.refresh();
      }}
    >
      로그아웃
    </button>
  );
}
