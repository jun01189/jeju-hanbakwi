import { describe, expect, it } from "vitest";
import { adminLoginUrl, isExpired, readLoginError, readLoginFromHash } from "./session";

describe("관리자 로그인 토큰", () => {
  it("구글 로그인 주소에 돌아올 곳을 붙인다", () => {
    expect(adminLoginUrl("https://abc.supabase.co/", "https://site.app/admin")).toBe(
      "https://abc.supabase.co/auth/v1/authorize?provider=google&redirect_to=https%3A%2F%2Fsite.app%2Fadmin",
    );
  });

  it("돌아온 주소의 # 에서 토큰과 만료 시각을 꺼낸다", () => {
    expect(readLoginFromHash("#access_token=t1&expires_in=60&token_type=bearer", 1000)).toEqual({ token: "t1", expiresAt: 61_000 });
    expect(readLoginFromHash("#access_token=t1&expires_in=abc", 0)?.expiresAt).toBe(3_600_000);
    expect(readLoginFromHash("", 0)).toBeNull();
    expect(readLoginFromHash("#error=access_denied", 0)).toBeNull();
  });

  it("로그인 실패 안내를 읽는다", () => {
    expect(readLoginError("#error=access_denied&error_description=취소함")).toBe("취소함");
    expect(readLoginError("?error=server_error")).toBe("server_error");
    expect(readLoginError("")).toBeNull();
  });

  it("만료 30초 전부터는 끝난 것으로 본다", () => {
    expect(isExpired({ token: "t", expiresAt: 100_000 }, 50_000)).toBe(false);
    expect(isExpired({ token: "t", expiresAt: 100_000 }, 80_000)).toBe(true);
  });
});
