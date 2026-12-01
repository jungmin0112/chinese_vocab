import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

// 1단계: 로그인 확인용 홈. 5단계에서 홈·퀴즈·단어 탭으로 바뀐다.
export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = (data?.claims?.email as string | undefined) ?? "";
  return (
    <main className="page">
      <h1>중국어 단어장</h1>
      <p>{email}로 로그인했어요.</p>
      <LogoutButton />
    </main>
  );
}
