# 발표 대본을 문단(장면)마다 사람 목소리에 가까운 음성으로 만듭니다 — Gemini 음성 합성(TTS)
# 실행: api 의 가상환경으로  ..\..\api\.venv\Scripts\python narration.py
# 키는 api/.env 의 GEMINI_API_KEY 를 읽기만 합니다(화면에 찍지 않음). 결과: out/*.wav, out/timeline.json
import array
import json
import sys
import time
import wave
from pathlib import Path

from dotenv import dotenv_values
from google import genai
from google.genai import types

HERE = Path(__file__).parent
OUT = HERE / "out"
MODEL = "gemini-3.8-flash-tts"
VOICE = "Charon"  # 차분하고 믿음직한 남성 목소리. 여성 목소리로 바꾸려면 "Sulafat"(따뜻함) 등
RATE = 24000  # Gemini TTS 출력: 16비트 · 모노 · 24kHz
# 읽는 방식 — 기계 같은 억양 대신 무대에서 청중에게 말하듯
# 말투 지시문은 넣지 않습니다 — 이 모델은 지시문까지 소리 내어 읽습니다. 지시 없이도 사람처럼 자연스럽게 읽습니다

# (장면 id, 읽을 문장, 화면 자막) — 숫자 · 기호는 소리 나는 대로 적어 잘못 읽지 않게 합니다
SCENES = [
    ("cover", "안녕하십니까. 제주 술 이야기 노트 대표입니다.", "안녕하십니까. 「제주 술 이야기 노트」 대표입니다."),
    ("home", "여행객에게 제주 전통주는, 궁금하지만 고르기 어려운 술입니다. 이름은 낯설고, 맛은 짐작할 수 없고, 어디서 사는지도 모릅니다. "
             "저희는 이 막막함을, 고르기, 사기, 가기, 세 단계로 나눠 풀었습니다.",
     "여행객에게 제주 전통주는 궁금하지만 고르기 어려운 술입니다.|이름은 낯설고, 맛은 짐작할 수 없고, 어디서 사는지도 모릅니다.|저희는 이 막막함을 고르기 · 사기 · 가기, 세 단계로 나눠 풀었습니다."),
    ("taste-form", "달다, 드라이하다, 가볍다, 묵직하다처럼 내 입맛을 고르면, 제주 술 스물아홉 종 가운데 나에게 맞는 술 하나를 추천합니다.",
     "달다 · 드라이하다, 가볍다 · 묵직하다처럼 내 입맛을 고르면|제주 술 29종 가운데 나에게 맞는 술 하나를 추천합니다."),
    ("products", "전통주에는 와인처럼 맛을 설명해 주는 정보가 거의 없습니다. 그래서 대부분, 이름이 익숙한 술만 고르게 됩니다.",
     "전통주에는 와인처럼 맛을 설명해 주는 정보가 거의 없습니다.|그래서 대부분 이름이 익숙한 술만 고르게 됩니다."),
    ("taste-result", "이제는 술을 몰라도, 내 입맛만 알면 고를 수 있습니다.", "이제는 술을 몰라도, 내 입맛만 알면 고를 수 있습니다."),
    ("share-card", "추천 결과는 카드 한 장으로 저장해 일행과 나누거나, 선물을 고를 때 기준으로 씁니다.",
     "추천 결과는 카드 한 장으로 저장해|일행과 나누거나, 선물을 고를 때 기준으로 씁니다."),
    ("brewery", "더 알고 싶은 분께는 술 도감과 양조장 이야기가, 술의 배경을 들려줍니다.", "더 알고 싶은 분께는 술 도감과 양조장 이야기가 술의 배경을 들려줍니다."),
    ("sellers", "추천받은 술을, 지금 위치에서 가까운 전통주 가게와 양조장 직판장 세 곳으로 바로 이어 드립니다. "
                "어디서 사는지 모르면, 추천은 거기서 끝납니다. 선택이 구매로 이어지는, 마지막 한 걸음이 필요했습니다.",
     "추천받은 술을 지금 위치에서 가까운|전통주 가게와 양조장 직판장 세 곳으로 바로 이어 드립니다.|어디서 사는지 모르면 추천은 거기서 끝납니다.|선택이 구매로 이어지는 마지막 한 걸음이 필요했습니다."),
    ("sellers-map", "따로 검색하지 않아도 지도에서 바로 길을 찾습니다. 위치는 계산에만 쓰고, 저장하지 않습니다. 편리함과 개인정보 보호를 함께 지켰습니다.",
     "따로 검색하지 않아도 지도에서 바로 길을 찾습니다.|위치는 계산에만 쓰고 저장하지 않습니다.|편리함과 개인정보 보호를 함께 지켰습니다."),
    ("trip", "어디서 출발할지만 정하면, 양조장과 주변 명소를 하루 코스로 묶어 드립니다.", "어디서 출발할지만 정하면|양조장과 주변 명소를 하루 코스로 묶어 드립니다."),
    ("festivals", "지금 열리는 제주 축제도 함께 안내합니다.", "지금 열리는 제주 축제도 함께 안내합니다."),
    ("trip-result", "제주에 양조장만 보러 오는 여행객은 거의 없습니다. 양조장은, 여행 동선 안에 있어야 들를 이유가 생깁니다. "
                    "양조장, 관광지, 축제를 따로 찾지 않고, 한 번에 계획합니다.",
     "제주에 양조장만 보러 오는 여행객은 거의 없습니다.|양조장은 여행 동선 안에 있어야 들를 이유가 생깁니다.|양조장 · 관광지 · 축제를 따로 찾지 않고 한 번에 계획합니다."),
    # 아래(가기 끝 ~ 맺음)는 3분 안에 들도록 최종 대본의 뜻을 살려 짧게 줄인 문장
    ("guide", "계획 없이 오셨다면, 술길 안내 AI에 물어보세요. 실제 자료에 있는 곳만 답합니다.",
     "계획 없이 오셨다면 술길 안내 AI에 물어보세요.|실제 자료에 있는 곳만 답합니다."),
    ("admin", "관리자 화면은 손봐야 할 정보를 스스로 찾고, 운영자가 문장으로 부탁하면 AI가 수정안을 냅니다. 적용 한 번이면 반영됩니다.",
     "관리자 화면은 손봐야 할 정보를 스스로 찾고|운영자가 문장으로 부탁하면 AI가 수정안을 냅니다.|‘적용’ 한 번이면 반영됩니다."),
    ("admin-why", "작은 팀도 개발자 없이 정보를 정확하게 지킬 수 있고, 잘못 고쳐도 되돌릴 수 있습니다.",
     "작은 팀도 개발자 없이 정보를 정확하게 지킬 수 있고|잘못 고쳐도 되돌릴 수 있습니다."),
    ("admin-trust", "전화번호는 카카오맵에서 확인하고, AI가 지어낸 값은 저장하지 않습니다.",
     "전화번호는 카카오맵에서 확인하고, AI가 지어낸 값은 저장하지 않습니다."),
    ("languages", "한국어, 영어, 중국어를 지원해, 외국인 여행객도 함께 씁니다.", "한국어 · 영어 · 중국어를 지원해 외국인 여행객도 함께 씁니다."),
    ("adult", "만 열아홉 세 확인과 건강한 음주 안내도 갖췄습니다. 술을 권하지 않고, 제대로 알고 고르도록 돕기 때문입니다.",
     "만 19세 확인과 건강한 음주 안내도 갖췄습니다.|술을 권하지 않고, 제대로 알고 고르도록 돕기 때문입니다."),
    ("closing", "제주 술 이야기 노트는, 낯선 술을 나의 제주 술로 바꾸는 길잡이가 되겠습니다. 감사합니다.",
     "「제주 술 이야기 노트」는 낯선 술을 ‘나의 제주 술’로 바꾸는 길잡이가 되겠습니다.|감사합니다."),
]


def caption_starts(path, captions):
    """자막 줄마다 시작 시각(초). 글자 수로 어림한 자리에서 가장 가까운 '쉼'(0.25초 이상 조용한 곳)에 맞춥니다."""
    with wave.open(str(path)) as w:
        rate = w.getframerate()
        a = array.array("h", w.readframes(w.getnframes()))
    step = rate // 50  # 20ms 씩 소리 크기를 봅니다
    loud = [max(abs(x) for x in a[i : i + step]) > 600 for i in range(0, len(a), step)]
    gaps, quiet = [], None
    for i, on in enumerate(loud):
        if not on and quiet is None:
            quiet = i
        elif on and quiet is not None:
            if i - quiet >= 13:
                gaps.append((quiet + i) / 2 * 0.02)
            quiet = None
    total = len(a) / rate
    sizes = [len(c) for c in captions]
    starts, done = [0.0], 0
    for k in range(1, len(captions)):
        done += sizes[k - 1]
        guess = total * done / sum(sizes)
        later = [g for g in gaps if g > starts[-1] + 0.8]
        starts.append(round(min(later, key=lambda g: abs(g - guess)) if later else guess, 2))
    return starts


def speak(client, text):
    """한 장면을 읽은 PCM 바이트. 잠깐 붐비면(429 · 503) 쉬었다가 다시 부릅니다."""
    for attempt in range(6):
        try:
            r = client.models.generate_content(
                model=MODEL,
                contents=text,
                config=types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=types.SpeechConfig(
                        voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=VOICE))
                    ),
                ),
            )
            return r.candidates[0].content.parts[0].inline_data.data
        except Exception as e:  # noqa: BLE001 — 오류 내용만 짧게 보여 주고 다시 시도
            print("  다시 시도:", str(e)[:90])
            time.sleep(8 * (attempt + 1))
    raise SystemExit("음성을 만들지 못했습니다: " + text[:30])


def pcm_only(data):
    """응답에 WAV 머리말과 끝의 C2PA 표식이 함께 오는데, 이를 소리로 틀면 '지직' 잡음이 나므로 소리 부분만 남깁니다."""
    if data[:4] == b"RIFF":
        i = data.find(b"data", 12)
        data = data[i + 8 : i + 8 + int.from_bytes(data[i + 4 : i + 8], "little")]
    j = data.find(b"C2PA")
    if j > 0:
        data = data[:j]
    return data[: len(data) // 2 * 2]


def main():
    only = set(sys.argv[1:])  # 장면 id 를 주면 그 장면만 다시 만듭니다
    key = dotenv_values(HERE.parent.parent / "api" / ".env").get("GEMINI_API_KEY")
    client = genai.Client(api_key=key, http_options=types.HttpOptions(api_version="v1beta"))
    OUT.mkdir(exist_ok=True)
    timeline = []
    for sid, speech, caption in SCENES:
        path = OUT / f"{sid}.wav"
        if not path.exists() or sid in only:
            print("만드는 중:", sid)
            pcm = pcm_only(speak(client, speech))
            with wave.open(str(path), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(RATE)
                w.writeframes(pcm)
        with wave.open(str(path)) as w:
            seconds = w.getnframes() / w.getframerate()
        captions = caption.split("|")
        timeline.append({"id": sid, "seconds": round(seconds, 2), "captions": captions, "starts": caption_starts(path, captions)})
    (OUT / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")
    print("합계 %.1f초" % sum(s["seconds"] for s in timeline))


if __name__ == "__main__":
    main()
