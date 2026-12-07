// Figma '제목 없음' 파일의 발표 슬라이드(1280×720)를 PowerPoint 로 옮기고, 목차 · 빠진 화면(첫 화면 · 도감 · 양조장 이야기 · 술길 안내)을 더했습니다.
// 순서는 사이트의 흐름(알다 → 찾다 → 경험하다)을 따릅니다. 모두 12쪽.
// 위치 · 크기 · 글꼴 크기는 Figma 값(px)을 그대로 쓰고, px → 인치(÷96) · 포인트(×0.75)로 바꿉니다.
const pptxgen = require("pptxgenjs");
const path = require("path");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 × 7.5 인치 = 1280 × 720 px
pres.title = "제주 술 이야기 노트";

const I = (px) => px / 96;
const PT = (px) => px * 0.75;
const A = (f) => path.join(__dirname, "assets", f);

const TOTAL = 12;
const SERIF = "Noto Serif KR";
const SANS = "Noto Sans KR";
const LATIN = "Inter";

// 글 상자 하나. size/lead/track 은 Figma px 값
function text(s, str, x, y, w, h, o) {
  s.addText(str, {
    x: I(x), y: I(y), w: I(w), h: I(h),
    fontFace: o.font || SANS, fontSize: PT(o.size), color: o.color,
    bold: !!o.bold, charSpacing: o.track ? PT(o.track) : 0,
    lineSpacing: o.lead ? PT(o.lead) : undefined,
    margin: 0, valign: "top", align: o.align || "left", fit: "none", wrap: true, isTextBox: true,
    hyperlink: o.link ? { url: o.link } : undefined,
  });
}
const line = (s, x, y, w, color, h = 1) =>
  s.addShape(pres.shapes.RECTANGLE, { x: I(x), y: I(y), w: I(w), h: I(h), fill: { color }, line: { type: "none" } });
// 원본 크기(iw×ih)의 비율을 알려 주어 cover(잘라 채우기) · contain(맞춰 넣기)이 바르게 되게 함
const img = (s, f, x, y, w, h, iw, ih, type = "cover") =>
  s.addImage({ path: A(f), x: I(x), y: I(y), w: I(iw), h: I(ih), sizing: { type, w: I(w), h: I(h) }, altText: f });

const eyebrow = (s, str, x, y, color, track = 1.8) => text(s, str, x, y, 600, 16, { font: LATIN, size: 13, bold: true, color, track, lead: 16 });
function footer(s, n, color, lineColor, wide) {
  line(s, 72, 645, wide ? 1136 : 441, lineColor);
  eyebrow(s, "JEJU SOOL NOTE", 72, 666, color);
  text(s, `${String(n).padStart(2, "0")} / ${TOTAL}`, wide ? 1108 : 413, 666, 87, 16, { font: LATIN, size: 13, bold: true, color, track: 1.8, lead: 16, align: "right" });
}

// 실제 서비스 화면(브라우저 틀) — 기능 슬라이드
function browser(s, shots) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: I(480), y: I(124), w: I(728), h: I(451), rectRadius: I(14),
    fill: { color: "FFFDF7" }, line: { color: "CDD1C3", width: 0.75 },
    shadow: { type: "outer", color: "142921", opacity: 0.09, blur: 19, offset: 7, angle: 90 },
  });
  s.addShape(pres.shapes.RECTANGLE, { x: I(481), y: I(125), w: I(726), h: I(41), fill: { color: "EDEBDE" }, line: { type: "none" } });
  [496, 509, 522].forEach((x) => s.addShape(pres.shapes.OVAL, { x: I(x), y: I(141), w: I(6), h: I(6), fill: { color: "A8B7AA" }, line: { type: "none" } }));
  text(s, "Jeju Sool Note", 740, 138, 120, 15, { font: LATIN, size: 11, bold: true, color: "52675D", lead: 15 });
  shots(s);
}
function featureSlide(n, bg, eyebrowText, title, desc, items, caption, link, shots) {
  const s = pres.addSlide();
  s.background = { color: bg };
  eyebrow(s, eyebrowText, 72, 72, "366456", 2);
  text(s, title, 69, 159, 419, 146, { font: SERIF, size: 61, bold: true, color: "142F28", track: -3, lead: 73 });
  text(s, desc, 73, 328, 393, 68, { size: 22, color: "142F28", track: -0.45, lead: 34 });
  items.forEach((t, i) => {
    const y = 450 + i * 49;
    line(s, 72, y, 364, "CDD1C3");
    text(s, `0${i + 1}`, 73, y + 15, 30, 16, { font: LATIN, size: 13, bold: true, color: "366456", track: 2, lead: 16 });
    text(s, t, 113, y + 11, 330, 25, { size: 18, color: "142F28", track: -0.4, lead: 25 });
  });
  browser(s, shots);
  text(s, caption, 481, 592, 700, 20, { size: 14, color: "52675D", track: -0.1, lead: 20, link });
  footer(s, n, "366456", "CDD1C3", true);
}

// 01 표지
{
  const s = pres.addSlide();
  s.background = { color: "F5F0E4" };
  img(s, "s1-cover.png", 584, 0, 696, 720, 1024, 1024);
  eyebrow(s, "PORTFOLIO   /   JEJU SOOL NOTE", 72, 66, "3A665C");
  line(s, 72, 127, 46, "3A665C", 2);
  text(s, "제주 술\n이야기 노트", 68, 152, 505, 170, { font: SERIF, size: 75, bold: true, color: "142F28", track: -3.5, lead: 85 });
  text(s, "내 취향에서 시작하는 제주 전통주 여행", 73, 345, 500, 32, { size: 23, color: "142F28", track: -0.7, lead: 32 });
  [["만든 사람", "임명준"], ["제작 기간", "2026-11-30 ~ 2026-12-09"], ["구성", "웹 프런트엔드 · API 서버"], ["저장소", "https://github.com/jun01189/jeju-hanbakwi"]].forEach(([k, v], i) => {
    const y = 420 + i * 41;
    line(s, 72, y, 441, "CDCCB9");
    text(s, k, 73, y + 9, 100, 21, { size: 15, color: "3A665C", lead: 21 });
    // 저장소 주소는 길어서 조금 작게, 누르면 GitHub 가 열리게
    const url = v.startsWith("https://");
    text(s, v, 180, y + (url ? 8 : 6), 333, 25, { size: url ? 14 : 18, color: "142F28", lead: url ? 21 : 25, link: url ? v : undefined });
  });
  footer(s, 1, "3A665C", "CDCCB9", false);
}

// 02 목차 — 표지처럼 한쪽을 사진으로 채우고(왼쪽 현무암 해안 사진), 오른쪽에 아홉 덩어리와 쪽 번호
{
  const s = pres.addSlide();
  s.background = { color: "F5F0E4" };
  img(s, "s7-coast.png", 0, 0, 440, 720, 1792, 768);
  eyebrow(s, "CONTENTS", 520, 72, "3A665C");
  line(s, 520, 127, 46, "3A665C", 2);
  text(s, "목차", 516, 140, 600, 72, { font: SERIF, size: 59, bold: true, color: "142F28", track: -2.4, lead: 72 });
  [
    ["01", "프로젝트 개요", "알고, 찾고, 경험하다", "03"],
    ["02", "첫 화면", "세 갈래 길 안내", "04"],
    ["03", "제주 술 도감", "알다 · 29종 사진 도감", "05"],
    ["04", "양조장 이야기", "알다 · 증류주의 역사", "06"],
    ["05", "취향으로 찾기", "찾다 · 맛 · 도수로 추천", "07"],
    ["06", "양조장 여행", "경험하다 · 양조장 추천", "08"],
    ["07", "술길 안내", "어디서나 묻는 AI 안내", "09"],
    ["08", "사용자 흐름과 서비스 구조", "기능 흐름 · 배포 구조", "10"],
    ["09", "데이터 출처", "제품 · 사진의 출처", "11"],
  ].forEach(([no, t, d, pg], i) => {
    const y = 236 + i * 44;
    line(s, 520, y, 688, "CDCCB9");
    text(s, no, 520, y + 15, 40, 16, { font: LATIN, size: 13, bold: true, color: "3A665C", track: 1.8, lead: 16 });
    text(s, t, 576, y + 10, 350, 25, { size: 18, color: "142F28", track: -0.4, lead: 25 });
    text(s, d, 930, y + 13, 210, 20, { size: 14, color: "4F645B", track: -0.2, lead: 20 });
    text(s, pg, 1148, y + 15, 60, 16, { font: LATIN, size: 13, bold: true, color: "3A665C", track: 1.8, lead: 16, align: "right" });
  });
  line(s, 520, 645, 688, "CDCCB9");
  eyebrow(s, "JEJU SOOL NOTE", 520, 666, "3A665C");
  text(s, `02 / ${TOTAL}`, 1108, 666, 100, 16, { font: LATIN, size: 13, bold: true, color: "3A665C", track: 1.8, lead: 16, align: "right" });
}

// 02 프로젝트 개요
{
  const s = pres.addSlide();
  s.background = { color: "F5F0E4" };
  img(s, "s2-detail.png", 846, 138, 362, 466, 1024, 1280);
  eyebrow(s, "01   /   PROJECT OVERVIEW", 72, 72, "3A665C");
  text(s, "제주 전통주를\n알고, 찾고, 경험하다", 68, 129, 740, 136, { font: SERIF, size: 56, bold: true, color: "142F28", track: -2.5, lead: 68 });
  text(s, "제주 전통주와 지역 문화를 소개하고, 내 취향에 맞는 술과\n양조장 방문지까지 찾을 수 있는 학습용 웹사이트입니다.", 73, 290, 760, 68, { size: 22, color: "142F28", track: -0.45, lead: 34 });
  [["04–09", "주요 기능", "실제 배포 화면"], ["10", "구조와 흐름", "사용자 여정 · 웹과 API"], ["11", "데이터 출처", "제품·사진의 출처"]].forEach(([no, t, d], i) => {
    const x = 72 + i * 241;
    line(s, x, 439, 212, "CDCCB9");
    text(s, no, x, 459, 100, 16, { font: LATIN, size: 13, bold: true, color: "3A665C", track: 1.8, lead: 16 });
    text(s, t, x, 490, 220, 33, { size: 25, color: "142F28", track: -0.5, lead: 33 });
    text(s, d, x, 531, 230, 24, { size: 17, color: "4F645B", lead: 24 });
  });
  footer(s, 3, "3A665C", "CDCCB9", true);
}

// 11 데이터 출처 (어두운 바탕) — 출처는 발표 끝 무렵에 모아 보여 주려고 함수로 두고 뒤에서 부릅니다
function dataSlide() {
  const s = pres.addSlide();
  s.background = { color: "142F28" };
  img(s, "s3-oreum.png", 704, 108, 504, 510, 1024, 1024);
  eyebrow(s, "09   /   DATA SOURCES", 72, 72, "B3CFC2");
  text(s, "술과 사진의 출처", 68, 135, 632, 72, { font: SERIF, size: 59, bold: true, color: "F5F0E4", track: -2.4, lead: 72 });
  [
    ["제품 정보", "탐라아라길 농업회사법인(주) 제공", "제품별 확인일 표기 · 로고와 제품 사진은 과제용", 21],
    ["도감 보완 자료", "더술닷컴", "도감에 연결된 제품 정보와 사진", 21],
    ["성산일출봉 항공 사진", "Korea.net / Korean Culture and Information Service", "Wikimedia Commons · CC BY-SA 2.0", 19],
    // 공공데이터: 양조장 여행 '가볼 만한 곳' 명소 목록. 이 데이터의 사진 주소는 사라져, 사진은 위키미디어 공용 CC 사진을 씀
    ["양조장 여행 명소", "제주특별자치도 관내 관광지 이미지데이터", "공공데이터포털 · 명소 사진은 위키미디어 공용 CC", 21],
  ].forEach(([k, v, d, size], i) => {
    const y = 241 + i * 96; // 네 줄이 하단 구분선 위에 들어가게 간격을 줄임
    line(s, 72, y, 566, "49665D");
    text(s, k, 73, y + 10, 300, 20, { size: 14, color: "B3CFC2", lead: 20 });
    text(s, v, 73, y + 33, 562, 28, {
      size, color: "F5F0E4", track: -0.3, lead: 28,
      link: i === 2 ? "https://commons.wikimedia.org/wiki/File:Seongsan_Ilchulbong_from_the_air.jpg" : undefined,
    });
    text(s, d, 73, y + 64, 562, 22, { size: 16, color: "B3CFC2", track: -0.2, lead: 22 });
  });
  text(s, "슬라이드 이미지: 제주 오름과 유채꽃을 담은 브랜드 연출 이미지", 705, 623, 503, 18, { size: 13, color: "B3CFC2" });
  footer(s, 11, "B3CFC2", "49665D", true);
}

// 04 ~ 09 기능 화면 — 사이트 흐름대로: 첫 화면 → 알다(도감 · 양조장 이야기) → 찾다(취향) → 경험하다(여행) → 어디서나(술길 안내)
// 캡처(cap-*.png)는 실제 배포 사이트를 1456×819 로 찍은 것이라 화면 틀(726×408)에 꼭 맞습니다
const shot = (f, w = 1456, h = 819) => (s) => img(s, f, 481, 166, 726, 408, w, h, "contain");

featureSlide(4, "F5F0E4", "02   /   HOME", "첫 화면", "제주의 계절 이야기로 문을 열고,\n알다 · 찾다 · 경험하다 세 길로 안내합니다.",
  ["알다 · 찾다 · 경험하다 길 안내", "만 19세 확인 뒤 술 정보 열기"], "실제 서비스 화면  /  첫 화면", "https://jeju-sool-note-web-three.vercel.app/", shot("cap-home.png"));

featureSlide(5, "E8EFEB", "03   /   CATALOG", "제주 술\n도감", "제주에서 빚은 술 29종을\n사진으로 가볍게 둘러봅니다.",
  ["제주 전통주 29종 사진 도감", "맛 유형별로 골라 보기"], "실제 서비스 화면  /  제주 술 도감", "https://jeju-sool-note-web-three.vercel.app/products", shot("cap-products.png"));

featureSlide(6, "F5F0E4", "04   /   STORIES", "양조장\n이야기", "고려에서 오늘까지,\n제주 증류주의 길을 읽습니다.",
  ["오메기 · 고소리와 증류주의 역사", "양조장 영상 · 술이 만들어지는 과정"], "실제 서비스 화면  /  양조장 이야기", "https://jeju-sool-note-web-three.vercel.app/brewery", shot("cap-brewery.png"));

featureSlide(7, "E8EFEB", "05   /   DISCOVER", "취향으로\n찾기", "맛의 네 가지 기준과 도수로\n내 취향에 맞는 제주 술을 찾습니다.",
  ["제주 전통주 29종에서 추천", "내 위치 근처 판매처 찾기"], "실제 서비스 화면  /  취향으로 찾기", "https://jeju-sool-note-web-three.vercel.app/taste",
  shot("s4-taste.png", 1200, 674));

featureSlide(8, "F5F0E4", "06   /   VISIT", "양조장\n여행", "출발지와 하고 싶은 체험을 골라\n가기 좋은 양조장을 찾습니다.",
  ["지역·체험·관심 주종으로 추천", "현재 위치 기준 거리·이동 시간"], "실제 서비스 화면  /  양조장 여행", "https://jeju-sool-note-web-three.vercel.app/trip",
  shot("s6-trip.png", 1200, 674));

featureSlide(9, "E8EFEB", "07   /   GUIDE", "술길 안내", "어느 화면에서나 물어보면\n노트 자료로 답해 줍니다.",
  ["양조장 · 판매처 · 체험을 묻고 답하기", "내 위치 근처 장소와 길찾기"], "실제 서비스 화면  /  술길 안내 (오른쪽 아래 단추)", "https://jeju-sool-note-web-three.vercel.app/taste", shot("cap-guide.png"));

// 10 흐름과 구조 (어두운 바탕)
{
  const s = pres.addSlide();
  s.background = { color: "142F28" };
  img(s, "s7-coast.png", 72, 544, 1136, 74, 1792, 768);
  eyebrow(s, "08   /   FLOW & ARCHITECTURE", 72, 67, "B3CFC2");
  text(s, "사용자 흐름과 서비스 구조", 68, 108, 1120, 61, { font: SERIF, size: 51, bold: true, color: "F5F0E4", track: -2.2, lead: 61 });
  const rows = [
    ["기능의 흐름", 211, [["알다", "술 도감 · 양조장 이야기"], ["찾다", "맛·도수로 추천 · 가까운 판매처"], ["경험하다", "양조장 추천 · 방문 정보"]]],
    ["배포 아키텍처", 361, [["브라우저", "화면 · 위치 · 취향 입력"], ["웹 프런트엔드", "Next.js · Vercel · 카카오 지도"], ["서비스 API", "FastAPI · Vercel · Gemini"]]],
  ];
  rows.forEach(([label, y, cards]) => {
    text(s, label, 74, y + 31, 173, 25, { size: 19, color: "B3CFC2", track: -0.4, lead: 25 });
    cards.forEach(([t, d], i) => {
      const x = 260 + i * 331;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: I(x), y: I(y), w: I(286), h: I(108), rectRadius: I(8), fill: { color: "224237" }, line: { type: "none" } });
      text(s, t, x + 18, y + 19, 252, 29, { size: 22, color: "F5F0E4", track: -0.5, lead: 29 });
      text(s, d, x + 18, y + 57, 260, 21, { size: 15, color: "B3CFC2", track: -0.25, lead: 21 });
      if (i < 2) text(s, "→", x + 298, y + 37, 30, 32, { size: 23, color: "B3CFC2", lead: 32 });
    });
  });
  footer(s, 10, "B3CFC2", "49665D", true);
}

dataSlide();

// 12 마무리
{
  const s = pres.addSlide();
  s.background = { color: "F5F0E4" };
  img(s, "s8-sea.png", 584, 0, 696, 720, 1024, 1024);
  eyebrow(s, "JEJU SOOL NOTE", 72, 66, "3A665C", 2.1);
  line(s, 72, 146, 48, "3A665C", 2);
  text(s, "한 잔에서 시작되는\n제주 여행", 69, 189, 510, 144, { font: SERIF, size: 58, bold: true, color: "142F28", track: -3.5, lead: 72 });
  text(s, "내 취향으로 발견하고,\n제주를 읽고, 직접 만나러 갑니다.", 73, 371, 500, 76, { size: 25, color: "142F28", track: -0.6, lead: 38 });
  text(s, "제주 술 이야기 노트", 73, 530, 300, 30, { size: 22, color: "142F28", lead: 30 });
  footer(s, 12, "3A665C", "CDCCB9", false);
}

// 원본이 PowerPoint 에서 열려 있으면 다른 파일 이름을 인자로 줘서 저장
pres.writeFile({ fileName: path.join(__dirname, process.argv[2] || "제주술이야기노트_발표.pptx") }).then((f) => console.log("saved", f));
