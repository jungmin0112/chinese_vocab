/** 개발 중 화면 확인용 가짜 저장소 모드. 로컬 개발 서버에서만 켜진다(배포에서는 꺼짐). */
export const FAKE_MODE = process.env.NEXT_PUBLIC_FAKE_DB === "1" && process.env.NODE_ENV !== "production";
export const FAKE_USER = { id: "fake-user", email: "fake@example.com" };
