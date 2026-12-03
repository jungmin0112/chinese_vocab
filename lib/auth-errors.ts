/** 로그인·가입 오류를 화면 문구로 바꾼다 (설계문서 14절 로그인). */
export const MIN_PASSWORD = 8;
/** Supabase 설정(12/3 정민 님): 영문자와 숫자를 모두 넣어야 한다 */
export const PASSWORD_RULE = `${MIN_PASSWORD}자 이상, 영문자와 숫자를 모두 넣어 주세요.`;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 입력 확인. 비밀번호 길이는 새 비밀번호(가입·재설정)에만 본다.
 * 12/3 이전에 6~7자로 가입한 사람도 로그인은 되어야 하기 때문이다.
 */
function validate(email: string, password: string, mode: "login" | "signup" = "login"): string | null {
  if (!EMAIL_RE.test(email.trim())) return "이메일 형식이 올바르지 않아요.";
  if (mode === "login" && password.length === 0) return "비밀번호를 입력해 주세요.";
  if (mode === "signup") return validateNewPassword(password);
  return null;
}

function validateEmail(email: string): string | null {
  return EMAIL_RE.test(email.trim()) ? null : "이메일 형식이 올바르지 않아요.";
}

function validateNewPassword(password: string, confirm?: string): string | null {
  if (password.length < MIN_PASSWORD) return `비밀번호는 ${MIN_PASSWORD}자 이상이어야 해요.`;
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return "비밀번호에 영문자와 숫자를 모두 넣어 주세요.";
  if (confirm !== undefined && password !== confirm) return "두 비밀번호가 서로 달라요.";
  return null;
}

function fromSupabase(error: { code?: string; message?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "이메일 또는 비밀번호가 틀렸어요.";
    case "email_not_confirmed":
      return "아직 메일 인증을 하지 않았어요. 받은 메일의 링크를 눌러 주세요.";
    case "user_already_exists":
    case "email_exists":
      return "이미 가입된 이메일이에요. 로그인해 주세요.";
    case "weak_password":
      return `비밀번호가 너무 약해요. ${PASSWORD_RULE}`;
    case "same_password":
      return "지금 쓰는 비밀번호와 다른 비밀번호를 입력해 주세요.";
    case "email_address_invalid":
    case "validation_failed":
      return "이메일 형식이 올바르지 않아요.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.";
    default:
      return "처리하지 못했어요. 다시 시도해 주세요.";
  }
}

/** 메일 링크로 만든 세션이 비밀번호 재설정용인지 (JWT의 amr에 recovery가 있으면 재설정). */
function isRecovery(claims: { amr?: unknown } | null | undefined): boolean {
  const amr = claims?.amr;
  return Array.isArray(amr) && amr.some((a) => a && typeof a === "object" && (a as { method?: string }).method === "recovery");
}

export const authErrorText = { validate, validateEmail, validateNewPassword, fromSupabase, isRecovery };
