"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

import datetime as dt  # 필드 이름 date 와 겹치지 않게 dt 로 부릅니다
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class Spot(BaseModel):
    id: int
    title: str
    category: str
    area: str
    address: str = ""
    lat: float | None = None
    lng: float | None = None
    image_url: str | None = None
    image_credit: str | None = None       # 사진 출처 표시 (저작자 · 라이선스)
    image_source_url: str | None = None   # 사진 원본 설명 쪽 주소
    overview: str = ""
    one_liner: str = ""
    theme_tags: list[str] = []
    indoor: bool = False


class NearbySpot(Spot):
    """가까운 곳 한 건. 기준이 된 곳에서의 직선 거리가 붙습니다."""
    distance_km: float


class SpotList(BaseModel):
    """관광지 한 묶음. next_cursor 를 다음 요청의 cursor 로 보내면 이어지는 묶음을 받습니다."""
    items: list[Spot]
    next_cursor: int | None = None   # None 이면 끝
    total: int | None = None         # 조건에 맞는 전체 개수. 첫 묶음에서만 셉니다
    size: int


class Meta(BaseModel):
    themes: list[str]
    areas: list[str]
    categories: list[str]
    place_categories: list[str] = []  # 편의 시설 분류(숙소 · 병원 · 약국 …). 골랐을 때만 목록에 나옵니다
    food_categories: list[str] = []   # 추천 식당 분류(한식 · 해산물 …). 골랐을 때만 목록에 나옵니다


class WeatherDay(BaseModel):
    date: dt.date
    label: str
    icon: Literal["sun", "cloud", "rain", "snow", "fog"]
    temp_min: float | None = None
    temp_max: float | None = None
    rain_prob: int | None = None


class WeatherArea(BaseModel):
    area: str
    days: list[WeatherDay]


class Weather(BaseModel):
    rainy_today: bool
    message: str
    areas: list[WeatherArea]


class PlanRequest(BaseModel):
    message: str = Field(min_length=1, max_length=500)
    days: int = Field(default=2, ge=1, le=3)
    companions: str | None = Field(default=None, max_length=20)
    start_date: dt.date | None = None


class PlanItem(BaseModel):
    time: Literal["오전", "점심", "오후", "저녁"]
    spot_id: int
    title: str
    reason: str = ""


class PlanDay(BaseModel):
    day: int
    date: dt.date | None = None
    weather: str | None = None
    items: list[PlanItem]


class SavedTrip(BaseModel):
    """자동 저장된 일정을 가리키는 값."""

    id: int
    title: str


class PlanResponse(BaseModel):
    mode: Literal["ai", "rule"]
    answer: str
    itinerary: list[PlanDay]
    sources: list[Spot]
    # 사용자가 보낸 자기 AI 키로 일정을 받지 못해 다른 방식으로 대신했을 때만 안내 글이 옵니다.
    notice: str | None = None
    # 로그인한 채로 불렀으면 "내 여행"에 자동 저장하고 그 일정의 번호와 제목을 돌려줍니다. 아니면 None.
    saved_trip: SavedTrip | None = None


class KeyCheck(BaseModel):
    """POST /agent/key-check 응답. 키 값은 담지 않습니다."""

    ok: bool
    message: str


class User(BaseModel):
    id: str
    email: str | None = None


class Me(User):
    """GET /me 응답. 화면이 관리자 메뉴와 이용 정지 안내를 보여 줄지 정하는 데 씁니다."""
    is_admin: bool = False
    suspended: bool = False


class FavoriteIn(BaseModel):
    spot_id: int


class TripIn(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    itinerary: list[PlanDay] = Field(min_length=1, max_length=3)


class Trip(BaseModel):
    id: int
    title: str
    itinerary: list[PlanDay]
    created_at: str


class FavoritePage(BaseModel):
    items: list[Spot]
    next_cursor: int | None = None


class TripPage(BaseModel):
    items: list[Trip]
    next_cursor: int | None = None


# ---------------------------------------------------------------- 관리자

class AdminUser(BaseModel):
    id: str
    email: str | None = None
    suspended: bool
    created_at: str
    favorite_count: int
    trip_count: int


class AdminUserPage(BaseModel):
    items: list[AdminUser]
    next_cursor: int | None = None


class AdminUserPatch(BaseModel):
    suspended: bool


class AdminSpot(Spot):
    hidden: bool = False
    source: str = ""


class AdminSpotPage(BaseModel):
    items: list[AdminSpot]
    next_cursor: int | None = None
    total: int | None = None


# 사진 주소: 바깥 사진(https://...) 이거나, 이 서버의 사진 폴더 안 파일(/photos/S001.jpg)만 받습니다.
# 폴더 이름 칸에 점(.)을 못 쓰게 해서 /photos/../ 처럼 폴더 밖으로 나가는 주소를 막습니다.
PHOTO_URL = r"^(https://\S+|/photos/[\w-]+(/[\w-]+)*\.(jpg|jpeg|png|webp))$"


class SpotCreate(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    category: str
    area: str
    address: str = Field(default="", max_length=120)
    one_liner: str = Field(default="", max_length=120)
    overview: str = Field(default="", max_length=2000)
    theme_tags: list[str] = Field(default=[], max_length=5)
    indoor: bool = False
    lat: float | None = Field(default=None, ge=32.5, le=34.5)    # 제주 근처만
    lng: float | None = Field(default=None, ge=125.5, le=127.5)
    image_url: str | None = Field(default=None, max_length=300, pattern=PHOTO_URL)
    image_credit: str | None = Field(default=None, max_length=200)     # 저작자 · 라이선스
    image_source_url: str | None = Field(default=None, max_length=300, pattern=r"^https://")


class SpotPatch(BaseModel):
    """보낸 칸만 고칩니다. 숨김(hidden)도 여기로 바꿉니다."""
    title: str | None = Field(default=None, min_length=1, max_length=60)
    category: str | None = None
    area: str | None = None
    address: str | None = Field(default=None, max_length=120)
    one_liner: str | None = Field(default=None, max_length=120)
    overview: str | None = Field(default=None, max_length=2000)
    theme_tags: list[str] | None = Field(default=None, max_length=5)
    indoor: bool | None = None
    hidden: bool | None = None
    # 사진도 바꿀 수 있습니다. 여러 곳이 같은 사진을 쓰고 있을 때 한 곳씩 다른 사진으로 고치는 용도입니다.
    image_url: str | None = Field(default=None, max_length=300, pattern=PHOTO_URL)
    # 출처 두 칸은 빈 글자("")로 보내면 지워집니다. 사진을 바꿀 때 옛 사진의 출처가 남지 않게 하려는 것입니다.
    image_credit: str | None = Field(default=None, max_length=200)
    image_source_url: str | None = Field(default=None, max_length=300, pattern=r"^(https://\S+)?$")


class UsageSummary(BaseModel):
    """AI 사용량을 더한 값. server_tokens_total 은 서버 키로 쓴 토큰(서비스가 내는 몫)입니다."""

    requests: int
    ai_requests: int
    rule_requests: int
    user_key_requests: int
    server_key_requests: int
    tokens_in: int
    tokens_out: int
    tokens_total: int
    server_tokens_total: int


class UsageDay(UsageSummary):
    date: str


class UsageUser(UsageSummary):
    user_id: str | None = None   # 로그인하지 않은 요청은 None 한 줄로 묶임
    email: str | None = None


class UsageReport(BaseModel):
    days: int
    total: UsageSummary
    today: UsageSummary
    by_day: list[UsageDay]
    by_user: list[UsageUser] | None = None   # 관리자 주소에만 있음
    truncated: bool = False


class AdminCount(BaseModel):
    label: str
    value: int


class AdminIssue(BaseModel):
    """노트 자료에서 손봐야 할 곳 하나. section = 술 · 양조장 · 판매처 · 명소"""

    section: str
    item_id: str
    name: str
    problem: str


class AdminPlace(BaseModel):
    """사이트에 보이는 장소 한 곳(note.json). problems 는 상태판의 '손봐야 할 곳'과 같은 문장."""
    section: str            # 양조장 · 판매처 · 명소
    id: str
    name: str
    area: str = ""
    address: str = ""
    phone: str = ""
    lat: float | None = None
    lng: float | None = None
    description: str = ""
    photo_url: str | None = None
    photo_credit: str | None = None
    problems: list[str] = []
    edited: list[str] = []  # 관리자가 고친 칸(phone · address …)


class AdminPlaces(BaseModel):
    counts: list[AdminCount]
    items: list[AdminPlace]


class NoteEditIn(BaseModel):
    """관리자가 '적용'을 눌러 한 곳의 한 칸을 고칠 때 보내는 것. 값 검사는 services/note_edits.validate."""
    section: str = Field(max_length=10)
    id: str = Field(min_length=1, max_length=60)
    field: str = Field(max_length=20)
    value: str | float


class NoteEdit(BaseModel):
    section: str
    id: str
    name: str
    field: str
    field_label: str
    original: str | float | None = None   # note.json 의 원래 값
    value: str | float
    updated_at: str | None = None


class NoteEditSource(BaseModel):
    label: str
    url: str | None = None


class NoteEditProposal(BaseModel):
    """AI 도우미가 제안한 고치기(아직 저장 전). source 는 서버가 찾아온 값의 출처(예: 카카오맵)."""
    section: str
    id: str
    name: str
    field: str
    field_label: str
    current: str | float | None = None
    value: str | float
    source: NoteEditSource | None = None


class AdminChatTurn(BaseModel):
    role: Literal["user", "bot"]
    text: str = Field(min_length=1, max_length=1000)


class AdminAssistantQuery(BaseModel):
    message: str = Field(min_length=1, max_length=500)
    history: list[AdminChatTurn] = Field(default_factory=list, max_length=8)


class AdminAssistantReply(BaseModel):
    mode: Literal["ai", "rule"]
    reply: str
    edits: list[NoteEditProposal] = []
    notices: list[str] = []      # 서버가 뺀 제안의 까닭(예: 알려 주지 않은 전화번호)
    suggestions: list[str] = []


class AdminOverview(BaseModel):
    """관리자 상태판(GET /admin/overview). DB 없이도 채워집니다."""

    system: "Status"
    admins: int  # 서버에 등록된 관리자 수(이메일은 내보내지 않음)
    counts: list[AdminCount]
    issues: list[AdminIssue]


class Status(BaseModel):
    """운영 확인용 응답. 키 값은 담지 않고 "있다/없다"만 담습니다."""

    database: Literal["ok", "error"]
    spots: int | None = None
    ai: Literal["ai", "rule"]
    login: Literal["on", "off"]
    photos: int
    kakao: Literal["on", "off"] = "off"   # 카카오 REST 키가 있는지(관리자 도우미의 전화번호 찾기)


# ---------- 기업 주제 (routers/topics.py) ----------
class TopicBrief(BaseModel):
    """기업이 과제 소개에서 내건 조건. 화면은 주제 화면 맨 위에 접어 두고 보여 줍니다."""
    scope: str            # 범위
    target: str           # 대상
    format: str           # 형식
    story: str            # 이 샘플이 담은 제주 이야기
    rules: list[str]      # 만들 때 지킬 것
    present: list[str]    # 발표에서 보여 줄 것(심사에서 보는 것)
    notice: str           # "학습용 결과물" 표시


class Topic(BaseModel):
    """기업이 낸 주제 하나와, 그것을 푼 샘플 기능의 이름."""
    id: Literal["coast", "global", "local"]
    company: str
    field: str
    question: str
    title: str
    summary: str
    brief: TopicBrief


class CoastSpot(Spot):
    kind: Literal["포구 · 항", "해변", "해안 명소"]
    section: Literal["north", "east", "south", "west"]


class CoastSection(BaseModel):
    id: Literal["north", "east", "south", "west"]
    label: str
    count: int


class CoastWord(BaseModel):
    word: str
    meaning: str


class CoastStory(BaseModel):
    """해안 화면이 담은 제주 이야기 — 해녀의 바다 낱말."""
    title: str
    intro: str
    words: list[CoastWord]


class OfficialLink(BaseModel):
    label: str
    what: str     # 그 사이트에서 확인할 것
    url: str


class CoastOfficial(BaseModel):
    """운항 시간 · 요금 · 개방 여부는 적지 않고 공식 안내로 보냅니다."""
    note: str
    links: list[OfficialLink]


class CoastTour(BaseModel):
    """해안 한 바퀴. items 는 북쪽에서 시작해 시계 방향 순서입니다."""
    sections: list[CoastSection]
    kinds: list[str]
    items: list[CoastSpot]
    story: CoastStory
    manners: list[str]        # 보기만 할 곳 안내
    official: CoastOfficial


class GuideText(BaseModel):
    title: str
    body: str


class GuideLang(BaseModel):
    code: str
    label: str


class GuidePick(BaseModel):
    theme: str
    name: str
    blurb: str
    korean: str                # 우리말 이름 — 택시 · 식당에서 보여 줄 수 있게
    seogwipo: bool             # 서귀포시에 있는 곳인지
    maps_url: str | None = None   # 구글 지도에서 여는 주소. 위치를 모르면 None
    spot: Spot | None = None   # DB 에서 같은 이름을 못 찾았으면 None (글만 보여 줍니다)


class MenuCard(BaseModel):
    """번역 앱이 틀리는 제주 음식 한 가지."""
    korean: str
    roman: str
    wrong: str | None = None   # 번역 앱이 내놓는 틀린 이름. 없으면 None
    name: str                  # 그 말로 된 알맞은 이름
    what: str                  # 무엇인지 한두 문장


class GuideLink(BaseModel):
    label: str
    url: str


class QuizOption(BaseModel):
    theme: str
    label: str


class QuizQuestion(BaseModel):
    id: str
    text: str
    options: list[QuizOption]


class GlobalGuide(BaseModel):
    """외국인용 소개 한 벌. 모든 글이 lang 으로 되어 있습니다."""
    lang: str
    langs: list[GuideLang]
    labels: dict[str, str]    # 화면의 제목 · 단추 글자
    hero: GuideText
    reasons: list[GuideText]
    tips: list[GuideText]
    themes: dict[str, str]    # 우리말 테마 → 그 말로 된 이름
    picks: list[GuidePick]
    menu: list[MenuCard]
    links: list[GuideLink]    # 공식 사이트 — 바뀌는 정보는 여기서 확인
    quiz: list[QuizQuestion]


class LocalDrink(BaseModel):
    id: str
    name: str
    kind: str
    strength: str
    story: str
    taste: str
    pairing: list[str]


class LocalProduct(BaseModel):
    id: str
    name: str
    kind: str
    area: str
    months: list[int]
    note: str
    in_season: bool


class Brewery(BaseModel):
    id: str
    name: str
    area: str
    town: str
    lat: float
    lng: float
    drinks: list[str]
    note: str


class LocalLineup(BaseModel):
    group: str
    items: list[str]


class LocalCompany(BaseModel):
    """주제를 낸 양조장 소개. 과제 소개 영상에 나온 것만 담습니다."""
    name: str
    where: str
    name_story: str
    history: list[str]
    lineup: list[LocalLineup]
    source: str
    confirm: str    # 여기 적지 않은 것(도수 · 원료 · 판매처)은 회사에 확인하라는 안내


class LocalFlower(BaseModel):
    id: str
    name: str
    months: list[int]
    story: str
    in_bloom: bool


class LocalGuide(BaseModel):
    month: int
    notice: str
    company: LocalCompany
    flowers: list[LocalFlower]
    drinks: list[LocalDrink]
    products: list[LocalProduct]   # 제철인 것이 앞에 옵니다
    breweries: list[Brewery]


# ---------- 제주 전통주 (/sool) ----------
class SoolSource(BaseModel):
    label: str
    url: str | None = None  # 없으면 화면은 출처 이름만 보여 줍니다


class SoolNotice(BaseModel):
    learning: str
    adult: str
    health: str


class SoolText(BaseModel):
    title: str
    body: str


class SoolKind(BaseModel):
    name: str
    body: str


class SoolGuide(BaseModel):
    notice: SoolNotice
    definition: list[SoolText]
    definition_source: SoolSource
    kinds: list[SoolKind]
    stories: list[SoolText]


class SoolEvent(BaseModel):
    id: str
    name: str
    period: str
    end_date: str | None = None
    place: str
    summary: str
    source: SoolSource
    status: Literal["upcoming", "ended", "unknown"]


class SoolPlace(BaseModel):
    id: str
    name: str
    address: str | None = None  # 모르면 null — 화면은 "주소 확인 필요"로 보여 줍니다
    phone: str | None = None
    tags: list[str]
    summary: str
    caution: str | None = None
    source: SoolSource


class SoolQuestion(BaseModel):
    key: Literal["sweet", "sour", "aroma", "body"]
    question: str
    low: str
    high: str


class SoolFinderInfo(BaseModel):
    questions: list[SoolQuestion]


class SoolTaste(BaseModel):
    sweet: int = Field(ge=0, le=5)
    sour: int = Field(ge=0, le=5)
    aroma: int = Field(ge=0, le=5)
    body: int = Field(ge=0, le=5)


class SoolFinderAnswer(SoolTaste):
    """나만의 술 찾기에서 고른 맛. 각 0~5."""


class SoolFinderResult(BaseModel):
    id: str
    name: str
    taste: SoolTaste
    description: str
    jeju_story: str
    pairing: str
    match: int  # 0~100 일치율


# ---------- 제주 술 이야기 노트 (/note) ----------
class NoteNotice(BaseModel):
    learning: str
    health: str
    source: str
    brand_use: str
    adult: str


class NoteHero(BaseModel):
    title: str
    poem: list[str]
    poem_note: str


class NoteSoolKind(BaseModel):
    """첫 화면 '제주 술의 세 갈래' 한 칸 — 만드는 방법에 따라 나뉘는 술(탁주 · 약주 · 증류주).
    examples 는 제주 술 도감(wine_finder)에 실제로 있는 술 이름만."""
    id: str
    name: str
    label: str  # 작은 영문 꼬리표
    story: str
    examples: list[str]


class NoteHome(BaseModel):
    notice: NoteNotice
    hero: NoteHero
    sool_kinds: list[NoteSoolKind]


class NoteProductTags(BaseModel):
    flower: str | None = None
    season: str | None = None
    situation: list[str]
    story: str


class NoteProductSummary(BaseModel):
    id: str
    series: Literal["꽃술", "푸드페어링"]
    name: str
    tags: NoteProductTags
    poem: str
    headline: str


class NoteTaste(BaseModel):
    """5축 맛 프로필(0~5). 기업이 값을 주기 전까지는 모두 null."""
    sweet: float | None = None
    sour: float | None = None
    aroma: float | None = None
    body: float | None = None
    finish: float | None = None


class NoteAromaNotes(BaseModel):
    first: str | None = None
    palate: str | None = None
    finish: str | None = None


class NoteServing(BaseModel):
    temperature: str | None = None
    glass: str | None = None
    storage: str | None = None


class NoteProductDetail(NoteProductSummary):
    story: str
    kind: str | None = None          # 주종 — 아래 칸은 모두 기업 확인 전이면 null
    abv: str | None = None
    ingredients: str | None = None
    origin: str | None = None
    volume: str | None = None
    taste: NoteTaste
    notes: NoteAromaNotes
    pairing: str | None = None
    serving: NoteServing
    checked_at: str | None = None


class NoteOption(BaseModel):
    value: str
    label: str


class NoteQuestion(BaseModel):
    key: str
    question: str
    options: list[NoteOption]


class NoteFilter(BaseModel):
    axis: str
    label: str
    values: list[str]


class NoteAxis(BaseModel):
    key: Literal["sweet", "sour", "body", "intensity"]
    label: str
    low: str
    high: str


class NoteAbvLevel(BaseModel):
    level: int
    label: str
    target: int


class NoteFinderProfile(BaseModel):
    sweet: int
    sour: int
    body: int
    intensity: int


class NoteDrinkPhoto(BaseModel):
    """더술닷컴에 같은 이름 · 같은 도수로 등록된 제품의 사진과 제품 정보 쪽 주소.
    url 은 웹에 저장한 복사본(/drinks/PR….jpg) — 더술닷컴이 다른 사이트에서 사진을 바로 불러오는 것을 막아서."""
    url: str
    product_id: str
    product_url: str
    listed_name: str  # 더술닷컴에 적힌 제품명
    credit: str


class NoteDrinkFacts(BaseModel):
    """더술닷컴 제품 정보에 적힌 사실만 (모르면 null)."""
    kind: str | None = None
    ingredients: str | None = None
    volume: str | None = None


class NoteDrink(BaseModel):
    no: int
    id: str
    name: str
    abv: int | None = None  # 도수(%). 미확인이면 null
    maker: str | None = None  # 제조사 (더술닷컴 기준, 못 찾으면 null)
    photo: NoteDrinkPhoto | None = None  # 이름이 맞는 제품 사진. 못 찾으면 null — 다른 술 사진으로 대신하지 않음
    photo_missing: str | None = None  # 사진이 없는 까닭
    facts: NoteDrinkFacts | None = None  # 종류 · 원재료 · 용량


class NoteCategoryPhoto(BaseModel):
    """취향 분류의 대표 이미지(실제 제품 사진 아님). 공개 라이선스 사진이라 저작자 · 원본을 함께 보여 줍니다."""
    url: str
    alt: str
    credit: str
    source: str


class NoteTasteCategory(BaseModel):
    id: str
    name: str
    like: str
    profile: NoteFinderProfile | None = None  # 맛 정보가 부족한 분류는 null
    aroma: str | None = None
    photo: NoteCategoryPhoto | None = None
    drinks: list[NoteDrink]


class NoteTasteInfo(BaseModel):
    rule: list[str]
    axes: list[NoteAxis]
    abv_levels: list[NoteAbvLevel]
    aroma_types: list[str]
    categories: list[NoteTasteCategory]
    note: str
    photo_note: str
    drink_photo_note: str
    filters: list[NoteFilter]


class NoteTasteAnswer(BaseModel):
    """와인처럼 고르는 취향. 맛은 각 0~5, 도수는 1(낮게)~5(높게) 단계, 향의 결은 하나."""
    sweet: int = Field(ge=0, le=5)
    sour: int = Field(ge=0, le=5)
    body: int = Field(ge=0, le=5)
    intensity: int = Field(ge=0, le=5)
    abv: int = Field(ge=1, le=5)
    aroma: Literal["상관없음", "과일·꽃", "곡물·누룩", "허브·약초·커피", "깔끔"] = "상관없음"


class NoteDrinkMatch(NoteDrink):
    category_id: str
    category_name: str
    category_rank: int  # 몇 번째로 잘 맞는 분류에 속하는지
    match: int  # 0~100 맛 구조 일치율 (분류 기준)
    abv_fit: str  # "도수 딱 맞음" · "도수 가까움" · "도수 차이 있음" · "도수 미확인"


class NoteCategoryRank(BaseModel):
    id: str
    name: str
    match: int


class NoteTasteBest(BaseModel):
    """가장 잘 맞는 술이 속한 취향 분류 (술 목록은 빼고)."""
    id: str
    name: str
    like: str
    profile: NoteFinderProfile
    aroma: str
    photo: NoteCategoryPhoto | None = None


class NoteTasteResult(BaseModel):
    category: NoteTasteBest
    category_match: int
    ranking: list[NoteCategoryRank]  # 맛 정보가 있는 분류 7가지의 순위
    drinks: list[NoteDrinkMatch]
    rule: list[str]
    note: str
    photo_note: str
    drink_photo_note: str


class NoteSource(BaseModel):
    label: str
    url: str | None = None


class NoteShop(BaseModel):
    id: str
    name: str
    region: str
    type: str
    address: str | None = None
    phone: str | None = None
    hours: str | None = None
    items: str | None = None
    checked_at: str | None = None
    source: NoteSource


class NoteGift(BaseModel):
    title: str
    body: str
    items: list[str] | None = None
    price: str | None = None


class NoteStartPoint(BaseModel):
    id: str
    label: str
    lat: float
    lng: float


class NoteNearbyPlace(BaseModel):
    """제주 양조장 한 곳 (더술닷컴 주소 · 연락처). 직접 구매 · 방문 가능 여부는 전화로 확인."""
    id: str
    name: str
    address: str
    address_note: str | None = None
    phone: str
    lat: float
    lng: float
    precision: Literal["building", "road", "village"]  # 위치 정확도 — building 만 정확, 나머지는 대략
    area: str
    visiting: bool  # 정부 선정 '찾아가는 양조장'
    drinks: list[str]  # 우리 목록(취향 찾기 33종) 가운데 이곳에서 빚는 술
    source_label: str
    source_url: str
    # 방문 정보 — 출처가 있는 것만 적고, 모르는 곳은 비워 둡니다(화면은 "전화 확인"으로 안내)
    activities: list[Literal["tasting", "class", "tour", "shop"]] = []
    closed_days: list[Literal["월", "화", "수", "목", "금", "토", "일"]] = []
    visit_source: NoteSource | None = None


class NoteNearbyInfo(BaseModel):
    """판매처 찾기 — GPS 를 쓰지 못할 때 고를 수 있는 출발점과 안내 문구."""
    start_points: list[NoteStartPoint]
    kind_labels: dict[str, str]
    notice: str
    source_note: str
    privacy: str
    total: int  # 추천 후보(전통주 가게 · 양조장 직판) 수
    picks: list[dict[str, str]]  # 추천 후보 이름 · 지역 · 종류 {id, name, area, kind}


class NoteNearbyQuery(BaseModel):
    """내 위치 + 취향 결과 술. 위치는 URL 에 남지 않도록 본문으로 받습니다(접속 기록에 위치가 찍히지 않게)."""
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    limit: int = Field(default=3, ge=1, le=10)
    label: str | None = Field(default=None, max_length=30)  # 출발점을 골랐을 때 그 이름
    drinks: list[str] = Field(default=[], max_length=6)  # 취향으로 찾기 결과 술 이름


class NoteSeller(BaseModel):
    """술을 살 수 있는 곳. 마트 · 술집은 넣지 않습니다. 재고는 전화로 확인."""
    id: str
    name: str
    kind: Literal["brewery", "sool", "bottle"]  # 양조장 직판 · 전통주 가게 · 바틀샵(와인샵)
    area: str
    address: str
    phone: str | None = None
    lat: float
    lng: float
    jeju_sool: bool  # 제주 전통주가 있다고 확인된 곳만 true
    note: str
    drinks: list[str] = []  # 양조장 직판이면 그곳에서 빚는 술
    kakao_url: str | None = None
    source: NoteSource


class NoteSellerWithTravel(NoteSeller):
    distance_km: float
    travel_min: int
    matched: list[str]  # 취향 술 가운데 이곳에서 빚는 술
    reasons: list[str]


class NoteNearbyOrigin(BaseModel):
    lat: float
    lng: float
    label: str | None = None


class NoteNearbyResult(BaseModel):
    origin: NoteNearbyOrigin
    outside_jeju: bool  # 제주에서 멀리 있으면 true — 화면이 안내 문구를 보여 줌
    sellers: list[NoteSellerWithTravel]
    total: int
    kind_labels: dict[str, str]
    notice: str
    source_note: str


class NoteShops(BaseModel):
    official: list[NoteShop]          # 기업이 준 공식 판매처. 비어 있으면 '준비 중'
    official_status: str
    online_notice: str
    regions: list[str]
    types: list[str]
    gift: NoteGift
    reference_note: str
    reference: list[NoteShop]         # 탐라아라길 판매처가 아닌 참고 정보 (출처 있음)


class NoteWordMeaning(BaseModel):
    word: str
    meaning: str


class NoteTimeline(BaseModel):
    era: str
    title: str
    body: str


class NoteStep(BaseModel):
    step: str
    body: str


class NoteVideo(BaseModel):
    """양조장 이야기 영상. 영상이 아직 없으면 url 은 null — 화면은 빈 영상 칸을 보여 줍니다."""
    url: str | None = None
    title: str
    note: str


class NoteBrewery(BaseModel):
    """양조장 이야기 — 한 기업이 아니라 제주 증류주의 역사와 그 길을 잇는 제주 양조장 전체의 이야기.
    name_story 는 제주 술 낱말(오메기 · 고소리)과 뜻. 사이트 취지(제주 이야기로 읽는 전통주)에 맞게 간략하게.
    (기업 정보 · 방문 정보 · 기획 제안 체험은 확인된 내용이 없거나 취지와 멀어 뺐습니다)"""
    name_story: list[NoteWordMeaning]
    about: str
    timeline: list[NoteTimeline]
    video: NoteVideo
    process: list[NoteStep]
    process_note: str


class NoteTripInfo(BaseModel):
    questions: list[NoteQuestion]
    notice: str
    source: NoteSource


class NoteTripAnswer(BaseModel):
    style: Literal["자연", "문화·역사", "음식"]
    companion: Literal["혼자", "친구", "연인", "가족(성인)"]
    season: Literal["봄", "여름", "가을", "겨울"]


class NoteStop(BaseModel):
    name: str
    note: str
    spot: Spot | None = None  # DB 에 있는 관광지면 사진 · 좌표 · 주소가 함께 옵니다


class NoteCourse(BaseModel):
    id: str
    title: str
    ip: str
    poem: str
    jeju_word: NoteWordMeaning
    products: str
    duration: str
    stops: list[NoteStop]


class NoteTripResult(BaseModel):
    best: NoteCourse
    others: list[NoteCourse]
    tip: str
    notice: str


# ---- 양조장 여행 코스 (양조장을 찾는 손님 기준 문항 → 운영 확인된 양조장으로 짠 동선) ----


class NoteBreweryTripQuestion(NoteQuestion):
    hint: str | None = None


class NoteBreweryTripInfo(BaseModel):
    questions: list[NoteBreweryTripQuestion]
    start_points: list[NoteStartPoint]  # GPS 를 못 쓸 때 고를 출발점
    activity_labels: dict[str, str]
    drink_type_labels: dict[str, str]
    notice: str
    total: int  # 코스에 쓰는 양조장 수


class NoteBreweryTripAnswer(BaseModel):
    """어디에서 찾을지: 내 위치(gps) 또는 지역. 내 위치면 lat, lng(화면이 약 100m 단위로 줄여 보냄, 저장 안 함)
    또는 GPS 를 못 쓸 때 고른 출발점 id 중 하나가 필요합니다. 지역이면 위치를 받지 않습니다."""
    where: Literal["gps", "jeju-city", "east", "west", "south"]
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    start: str | None = Field(default=None, min_length=1, max_length=30)
    purpose: Literal["class", "tour", "any"]  # 술 사 오기는 '내 위치로 찾기'가 맡아 여기서는 묻지 않음
    drink: Literal["takju", "yakju", "spirit", "fruit", "any"]

    @model_validator(mode="after")
    def need_origin(self):
        has_gps = self.lat is not None and self.lng is not None
        if self.where == "gps" and not has_gps and not self.start:
            raise ValueError("내 위치(lat, lng)나 출발점(start) 중 하나가 필요해요")
        return self


class NoteTripBrewery(NoteNearbyPlace):
    drink_types: list[Literal["takju", "yakju", "spirit", "fruit"]]


class NoteBreweryTripVisit(BaseModel):
    place: NoteTripBrewery
    travel_km: float | None  # 출발지에서 어림 도로 거리. 지역으로 찾으면 손님 위치를 몰라 null
    travel_min: int | None
    stay_min: int  # 머무는 시간 어림(클래스면 2시간)
    reasons: list[str]  # 이 양조장을 고른 까닭


class NoteSpotPhoto(BaseModel):
    url: str  # 웹이 내주는 경로(/spots/…jpg)
    credit: str  # 찍은 사람
    license: str  # CC BY 2.0 · CC BY-SA 4.0 · CC0 · Public domain …
    source_url: str  # 위키미디어 공용 파일 문서


class NoteTripSpot(BaseModel):
    """양조장에 들른 뒤 가볼 만한 명소."""
    id: str
    name: str
    area: str
    intro: str  # 한두 줄 소개
    lat: float
    lng: float
    photo: NoteSpotPhoto
    travel_km: float  # 추천 양조장에서 어림 도로 거리
    travel_min: int


class NoteBreweryTripPlan(BaseModel):
    title: str
    mode: Literal["gps", "region"]  # region 이면 화면이 거리 · 시간을 보여 주지 않음
    start: NoteStartPoint
    pick: NoteBreweryTripVisit  # 가기 좋은 한 곳
    others: list[NoteBreweryTripVisit]  # 다른 후보(최대 2곳)
    spots: list[NoteTripSpot]  # 추천 양조장에서 가까운 명소(가까운 순). 첫째 사진을 대표 사진으로 씀
    spot_note: str  # 명소 · 사진 출처 안내
    notices: list[str]
    activity_labels: dict[str, str]
    drink_type_labels: dict[str, str]
    unknown_visit: str


# ---------- 술길 안내 챗봇 (docs/api.md '술길 안내 챗봇') ----------

class NoteGuideInfo(BaseModel):
    greeting: str
    examples: list[str]
    notice: str
    privacy: str


class NoteGuideTurn(BaseModel):
    role: Literal["user", "bot"]
    text: str = Field(min_length=1, max_length=400)


class NoteGuideQuery(BaseModel):
    message: str = Field(min_length=1, max_length=200)
    drink: str | None = Field(default=None, max_length=40)  # 지금 보던 술 이름
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    label: str | None = Field(default=None, max_length=30)
    history: list[NoteGuideTurn] = Field(default_factory=list, max_length=6)  # 앞 대화(AI 가 "거기"를 알아듣게)


class NoteGuideBrewery(BaseModel):
    id: str
    name: str
    area: str
    address: str
    phone: str | None = None
    lat: float
    lng: float
    visiting: bool
    activities: list[str]  # 라벨(시음 · 클래스 …)
    closed_days: list[str]
    can_buy: bool
    distance_km: float | None = None
    travel_min: int | None = None
    booking: str
    source: NoteSource


class NoteGuideSpot(BaseModel):
    id: str
    name: str
    area: str
    intro: str
    lat: float
    lng: float
    from_name: str | None  # 이 장소에서
    travel_min: int | None  # 차로 약 몇 분 (기준 장소가 없으면 None)


class NoteGuideReply(BaseModel):
    mode: Literal["ai", "rule"]  # AI(Gemini)가 답했는지, 규칙 방식인지
    reply: str
    drink: str | None
    maker: str | None
    intent: Literal["buy", "visit", "where", "spots"] | None
    origin: NoteNearbyOrigin | None
    breweries: list[NoteGuideBrewery]
    sellers: list[NoteSellerWithTravel]
    spots: list[NoteGuideSpot] = []
    suggestions: list[str]
    notice: str


# ---------- 제주의 축제 (홈 화면 슬라이드) ----------
class NoteFestivalPhoto(BaseModel):
    src: str
    alt: str
    credit: str  # 저작자 · 라이선스 — CC BY-SA 등은 화면에 꼭 보여 줍니다
    source_url: str


class NoteFestival(BaseModel):
    id: str
    name: str
    start_date: str  # YYYY-MM-DD (값으로 쓰는 칸이라 번역하지 않음)
    end_date: str
    status: str  # "now"(열리는 중) · "upcoming"(예정) — 서버가 오늘 날짜로 계산
    period: str  # 화면에 보여 줄 날짜 · 시간 글
    place: str
    summary: str
    url: str  # 공식 안내 주소
    photo: NoteFestivalPhoto


class NoteFestivals(BaseModel):
    note: str
    source: str
    festivals: list[NoteFestival]
