// 여행지 추가 · 수정 칸. 화면 없이 테스트하려고 계산(빈 칸 → 처음 값, 점검, 보낼 값 만들기)을 여기 모읍니다.
// 서버가 다시 한 번 점검하지만(422), 여기서 먼저 알려 주면 관리자가 무엇을 고칠지 바로 압니다.
import type { AdminSpot, AdminSpotInput, Meta } from "@/lib/types";

/** 입력 칸 값. 숫자 칸(위도 · 경도)도 입력 중에는 글자로 둡니다 */
export type SpotForm = {
  title: string;
  category: string;
  area: string;
  address: string;
  one_liner: string;
  overview: string;
  theme_tags: string[];
  indoor: boolean;
  lat: string;
  lng: string;
  image_url: string;
  image_credit: string;
  image_source_url: string;
};

export const MAX_THEMES = 5;
// 서버(schemas.py SpotCreate)와 같은 범위 — 제주 근처만
const LAT = [32.5, 34.5];
const LNG = [125.5, 127.5];
const PHOTO_URL = /^(https:\/\/\S+|\/photos\/[\w-]+(\/[\w-]+)*\.(jpg|jpeg|png|webp))$/;

export function emptyForm(meta: Meta | null): SpotForm {
  return {
    title: "",
    category: meta?.categories[0] ?? "관광지",
    area: meta?.areas[0] ?? "제주시",
    address: "",
    one_liner: "",
    overview: "",
    theme_tags: [],
    indoor: false,
    lat: "",
    lng: "",
    image_url: "",
    image_credit: "",
    image_source_url: "",
  };
}

export function formFromSpot(spot: AdminSpot): SpotForm {
  return {
    title: spot.title,
    category: spot.category,
    area: spot.area,
    address: spot.address ?? "",
    one_liner: spot.one_liner ?? "",
    overview: spot.overview ?? "",
    theme_tags: spot.theme_tags,
    indoor: spot.indoor,
    lat: spot.lat === null ? "" : String(spot.lat),
    lng: spot.lng === null ? "" : String(spot.lng),
    image_url: spot.image_url ?? "",
    image_credit: spot.image_credit ?? "",
    image_source_url: spot.image_source_url ?? "",
  };
}

/** 테마 칩을 눌렀을 때: 있으면 빼고, 없으면 더합니다(최대 5개) */
export function toggleTheme(tags: string[], theme: string): string[] {
  if (tags.includes(theme)) return tags.filter((t) => t !== theme);
  return tags.length >= MAX_THEMES ? tags : [...tags, theme];
}

const blankToNull = (text: string) => (text.trim() === "" ? null : text.trim());
const toNumber = (text: string) => (text.trim() === "" ? null : Number(text.trim()));

export function toInput(form: SpotForm): AdminSpotInput {
  return {
    title: form.title.trim(),
    category: form.category,
    area: form.area,
    address: form.address.trim(),
    one_liner: form.one_liner.trim(),
    overview: form.overview.trim(),
    theme_tags: form.theme_tags,
    indoor: form.indoor,
    lat: toNumber(form.lat),
    lng: toNumber(form.lng),
    image_url: blankToNull(form.image_url),
    image_credit: blankToNull(form.image_credit),
    image_source_url: blankToNull(form.image_source_url),
  };
}

/** 고쳐야 할 점을 사람이 읽는 문장으로 돌려줍니다. 빈 배열이면 저장해도 됩니다.
 *  original 을 주면(수정할 때) 서버가 비울 수 없게 막은 칸(좌표 · 사진 주소)을 비웠는지도 봅니다 */
export function checkForm(form: SpotForm, original?: AdminSpot): string[] {
  const problems: string[] = [];
  const input = toInput(form);
  if (!input.title) problems.push("이름을 적어 주세요.");
  if (input.title.length > 60) problems.push("이름은 60자까지 적을 수 있어요.");
  if (input.one_liner.length > 120) problems.push("한 줄 소개는 120자까지예요.");
  if (input.address.length > 120) problems.push("주소는 120자까지예요.");
  if (input.overview.length > 2000) problems.push("소개 글은 2000자까지예요.");

  const { lat, lng } = input;
  if ((lat === null) !== (lng === null)) problems.push("위도와 경도는 둘 다 적거나 둘 다 비워 주세요.");
  if (lat !== null && (Number.isNaN(lat) || lat < LAT[0] || lat > LAT[1])) problems.push("위도는 32.5 ~ 34.5 사이 숫자예요(제주 33.x).");
  if (lng !== null && (Number.isNaN(lng) || lng < LNG[0] || lng > LNG[1])) problems.push("경도는 125.5 ~ 127.5 사이 숫자예요(제주 126.x).");

  if (input.image_url && !PHOTO_URL.test(input.image_url)) problems.push("사진 주소는 https:// 로 시작하거나 /photos/파일.jpg 모양이어야 해요.");
  // 사진은 출처 · 라이선스를 꼭 남깁니다(교재 원칙). 출처 없는 사진은 화면에 쓰지 않습니다
  if (input.image_url && !input.image_credit) problems.push("사진을 넣으면 출처 · 라이선스도 적어 주세요.");
  if (input.image_source_url && !input.image_source_url.startsWith("https://")) problems.push("사진 원본 주소는 https:// 로 시작해야 해요.");

  if (original) {
    if (original.lat !== null && lat === null) problems.push("이미 있는 좌표는 비울 수 없어요. 다른 값으로 바꿔 주세요.");
    if (original.image_url && !input.image_url) problems.push("이미 있는 사진 주소는 비울 수 없어요. 다른 사진으로 바꿔 주세요.");
  }
  return problems;
}

/** 수정할 때 바뀐 칸만 보냅니다. 출처 두 칸은 비우면 ""(서버가 '출처 없음'으로 저장) */
export function changedFields(original: AdminSpot, form: SpotForm): Partial<AdminSpotInput> {
  const next = toInput(form);
  const before = toInput(formFromSpot(original));
  const changes: Record<string, unknown> = {};
  for (const key of Object.keys(next) as (keyof AdminSpotInput)[]) {
    if (JSON.stringify(next[key]) === JSON.stringify(before[key])) continue;
    const value = next[key];
    if (value === null && (key === "image_credit" || key === "image_source_url")) changes[key] = "";
    else if (value !== null) changes[key] = value;
  }
  return changes as Partial<AdminSpotInput>;
}
