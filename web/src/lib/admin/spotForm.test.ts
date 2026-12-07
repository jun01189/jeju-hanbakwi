import { describe, expect, it } from "vitest";
import type { AdminSpot } from "@/lib/types";
import { changedFields, checkForm, emptyForm, formFromSpot, toInput, toggleTheme } from "./spotForm";

const meta = { themes: ["바다", "오름"], areas: ["서귀포시", "제주시"], categories: ["관광지", "문화시설"] };
const spot: AdminSpot = {
  id: 7,
  title: "천지연폭포",
  category: "관광지",
  area: "서귀포시",
  address: "서귀포시 남성중로",
  image_url: "https://example.com/a.jpg",
  image_credit: "Korea.net · CC BY-SA 2.0",
  image_source_url: "https://example.com/page",
  one_liner: "밤에도 걷기 좋은 폭포",
  overview: "",
  theme_tags: ["폭포"],
  indoor: false,
  lat: 33.24,
  lng: 126.55,
  hidden: false,
  source: "admin",
};

describe("여행지 입력 칸", () => {
  it("빈 칸은 선택지의 첫 값으로 시작한다", () => {
    expect(emptyForm(meta)).toMatchObject({ category: "관광지", area: "서귀포시", theme_tags: [] });
  });

  it("테마는 눌러서 넣고 빼며 5개까지만", () => {
    expect(toggleTheme(["바다"], "바다")).toEqual([]);
    expect(toggleTheme(["a", "b", "c", "d", "e"], "f")).toHaveLength(5);
  });

  it("이름 · 좌표 · 사진 출처를 점검한다", () => {
    expect(checkForm(emptyForm(meta))).toContain("이름을 적어 주세요.");
    const form = { ...emptyForm(meta), title: "새 곳", lat: "33.4", lng: "" };
    expect(checkForm(form).join()).toContain("둘 다");
    expect(checkForm({ ...form, lng: "200" }).join()).toContain("경도");
    expect(checkForm({ ...form, lng: "126.5", image_url: "https://x.com/a.jpg" })).toEqual(["사진을 넣으면 출처 · 라이선스도 적어 주세요."]);
    expect(checkForm({ ...form, lng: "126.5" })).toEqual([]);
  });

  it("빈 글자는 null, 숫자는 숫자로 바꿔 보낸다", () => {
    const input = toInput({ ...emptyForm(meta), title: " 새 곳 ", lat: "33.1", lng: "126.2" });
    expect(input).toMatchObject({ title: "새 곳", lat: 33.1, lng: 126.2, image_url: null });
  });

  it("수정할 때는 바뀐 칸만, 출처를 비우면 빈 글자로 보낸다", () => {
    const form = formFromSpot(spot);
    expect(changedFields(spot, form)).toEqual({});
    expect(changedFields(spot, { ...form, title: "천지연" })).toEqual({ title: "천지연" });
    expect(changedFields(spot, { ...form, image_source_url: "" })).toEqual({ image_source_url: "" });
  });

  it("이미 있는 좌표 · 사진 주소는 비우지 못하게 알려 준다", () => {
    const problems = checkForm({ ...formFromSpot(spot), lat: "", lng: "", image_url: "" }, spot).join();
    expect(problems).toContain("좌표는 비울 수 없어요");
    expect(problems).toContain("사진 주소는 비울 수 없어요");
  });
});
