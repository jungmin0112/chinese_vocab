/** 로그인·가입 화면의 정보 사용 약관 (12/3 친구 피드백: 보안이 걱정돼 가입을 망설임). */
export default function PrivacyNote() {
  return (
    <section className="privacy-note" aria-labelledby="privacy-title">
      <h2 id="privacy-title">정보 사용 약관</h2>
      <ul>
        <li><b>수집 정보:</b> 이메일, 비밀번호, 등록한 단어 및 학습 기록</li>
        <li><b>활용 범위:</b> 로그인과 단어 학습 기능에만 사용하며, 다른 목적으로 사용하거나 제3자에게 제공하지 않습니다.</li>
        <li><b>비밀번호:</b> Supabase에서 bcrypt 해시 기술로 암호화되어 저장됩니다. 운영자도 원래 비밀번호를 확인할 수 없습니다.</li>
        <li><b>열람 권한:</b> 다른 사용자는 본인의 단어와 기록을 볼 수 없습니다. 운영자는 관리 화면에서 가입 이메일과 학습 기록을 볼 수 있습니다.</li>
        <li><b>저장 위치:</b> Supabase 서울 서버. 모든 통신은 https로 암호화됩니다.</li>
        <li><b>탈퇴:</b> 홈 화면 하단 [탈퇴]를 누르면 계정과 모든 기록이 즉시 삭제됩니다.</li>
      </ul>
    </section>
  );
}
