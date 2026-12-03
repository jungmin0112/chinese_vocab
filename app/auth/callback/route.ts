import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { authErrorText } from "@/lib/auth-errors";

/**
 * 가입 확인 메일·비밀번호 재설정 메일의 링크가 돌아오는 곳. 받은 코드로 로그인 세션을 만든다.
 * 재설정 메일이면 새 비밀번호 화면으로 보낸다.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data } = await supabase.auth.getClaims();
      const to = authErrorText.isRecovery(data?.claims) ? "/reset-password" : "/";
      return NextResponse.redirect(new URL(to, request.url));
    }
  }
  return NextResponse.redirect(new URL("/login?error=confirm", request.url));
}
