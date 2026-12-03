/** 로그인 화면의 개인정보 안내 (12/3 친구 피드백: 보안이 걱정돼 가입을 망설임). */
export default function PrivacyNote() {
  return (
    <section className="privacy-note" aria-labelledby="privacy-title">
      <h2 id="privacy-title">내 정보는 이렇게 다뤄요</h2>
      <ul>
        <li><b>모으는 것:</b> 이메일, 비밀번호, 내가 등록한 단어와 학습 기록뿐이에요.</li>
        <li><b>비밀번호:</b> 되돌릴 수 없게 암호화해서 저장해요. 앱을 만든 사람도 볼 수 없어요.</li>
        <li><b>볼 수 있는 사람:</b> 다른 사용자는 내 단어와 기록을 볼 수 없어요. 앱을 만든 사람은 관리 화면에서 가입 이메일과 학습 기록을 볼 수 있지만, 이 앱 말고 다른 데 쓰거나 넘기지 않아요.</li>
        <li><b>저장 위치:</b> Supabase 서울 서버. 주고받는 내용은 https로 암호화돼요.</li>
        <li><b>탈퇴:</b> 홈 맨 아래 [탈퇴]를 누르면 계정과 기록이 모두 바로 지워져요.</li>
      </ul>
    </section>
  );
}
