/** 로그인·가입 오류를 화면 문구로 바꾼다 (설계문서 14절 로그인). */
export const MIN_PASSWORD = 6;

function validate(email: string, password: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "이메일 형식이 올바르지 않아요.";
  if (password.length < MIN_PASSWORD) return `비밀번호는 ${MIN_PASSWORD}자 이상이어야 해요.`;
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
      return `비밀번호는 ${MIN_PASSWORD}자 이상이어야 해요.`;
    case "email_address_invalid":
    case "validation_failed":
      return "이메일 형식이 올바르지 않아요.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.";
    default:
      return "로그인하지 못했어요. 다시 시도해 주세요.";
  }
}

export const authErrorText = { validate, fromSupabase };
