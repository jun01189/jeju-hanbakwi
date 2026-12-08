"use client";

// ④ 양조장 이야기 — 자료는 서버(GET /note/brewery).
// 한 기업이 아니라 제주 증류주의 역사 · 제주 양조장 전체의 이야기. 제주 술 낱말과 역사 · 영상 → 술이 만들어지는 과정(그림 한 장), 두 덩어리로만 간략하게.
// (방문 정보 · 기업 정보 · 기획 제안 체험은 확인된 내용이 없거나 사이트 취지와 멀어 뺐습니다)
import type { ReactNode } from "react";
import { PlayCircle } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { useLang, useT } from "@/hooks/useI18n";
import { useNoteBrewery } from "@/hooks/useNote";
import type { NoteBrewery } from "@/lib/types";

/** 영상을 담는 틀. 늘 16:9 이상으로 두고, 넓은 화면에서 왼쪽 글이 더 길면 그 높이까지 세로로 늘어납니다 */
const videoFrame = "relative aspect-video w-full overflow-hidden rounded-card border border-line md:h-full";

/** 영상 칸. 영상 주소가 아직 없으면 같은 자리에 빈 칸을 두어, 나중에 주소만 넣으면 자리가 그대로 채워집니다 */
function VideoSlot({ video }: { video: NoteBrewery["video"] }) {
  // 웹에 함께 둔 영상 파일(web/public/videos/…mp4)은 재생 단추 없이 저절로 돌아가는 배경 영상처럼 보여 줍니다.
  // 브라우저는 소리 없는 영상만 저절로 틀어 주므로 muted, 휴대폰에서 전체 화면으로 튀지 않게 playsInline, 짧은 영상이라 loop
  if (video.url?.endsWith(".mp4")) {
    // 틀이 16:9 보다 세로로 길어지면 영상 양옆을 조금 잘라(object-cover) 빈 띠 없이 꽉 채웁니다
    return (
      <div className={`${videoFrame} bg-black`}>
        <video
          src={video.url}
          title={video.title}
          aria-label={video.title}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    );
  }
  if (video.url) {
    return (
      <div className={`${videoFrame} bg-surface`}>
        <iframe src={video.url} title={video.title} className="absolute inset-0 h-full w-full" loading="lazy" allowFullScreen />
      </div>
    );
  }
  return (
    <div className={`${videoFrame} flex flex-col items-center justify-center gap-2 border-dashed bg-surface text-center text-muted`}>
      <PlayCircle size={40} strokeWidth={1.5} aria-hidden="true" />
      <p className="text-sm font-semibold">{video.title}</p>
      <p className="text-xs">{video.note}</p>
    </div>
  );
}

/** intro: 화면 제목과 소개 문구(page.tsx). 영상 옆 왼쪽 칸 맨 위에 두어, 제목부터 연혁 끝까지가 영상과 같은 높이가 됩니다 */
export function BreweryView({ intro }: { intro: ReactNode }) {
  const state = useNoteBrewery();
  const t = useT();
  // 과정 그림은 글자가 그림 안에 있어 언어마다 따로 둡니다(brewery-process-b.en.svg · .zh.svg)
  const lang = useLang();

  // 불러오는 중 · 오류일 때도 제목은 보이게(자료가 오기 전에는 영상 칸이 없으니 제목 아래에 상태 안내)
  if (!state.data) {
    return (
      <div className="space-y-6">
        {intro}
        <Loadable {...state}>{() => null}</Loadable>
      </div>
    );
  }

  return (
    <Loadable {...state}>
      {(b) => (
        <div className="space-y-10">
          {/* 글은 간격을 줄여 짧게, 영상은 그 높이만큼 길게(md:items-stretch) */}
          {/* 영상 칸을 조금 넓게(5:6) 줘서 16:9 영상이 더 길어지고, 글은 그 높이에 맞춰 위아래로 펼칩니다(justify-between) */}
          <section className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-stretch">
            <div className="flex flex-col justify-between gap-4">
              {intro}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {b.name_story.map((w, i) => (
                    <span key={w.word} className="flex items-center gap-2">
                      {i > 0 && <span className="text-muted">+</span>}
                      <span className="rounded-card border border-line bg-surface px-3 py-1.5">
                        <strong className="text-primary">{w.word}</strong>
                        <span className="ml-2 text-sm text-muted">{w.meaning}</span>
                      </span>
                    </span>
                  ))}
                </div>
                <p className="text-sm text-muted">{b.about}</p>
              </div>
              <ol className="relative space-y-3 border-l-2 border-primary pl-6">
                {b.timeline.map((item) => (
                  <li key={item.era} className="relative">
                    <span className="absolute -left-[33px] top-1 h-4 w-4 rounded-pill border-2 border-primary bg-surface" aria-hidden="true" />
                    {/* 시대와 제목을 한 줄에 — 줄 수를 줄여 글 칸을 짧게 */}
                    <h3 className="font-bold">
                      <span className="mr-2 text-xs font-semibold text-secondary">{item.era}</span>
                      {item.title}
                    </h3>
                    <p className="text-sm">{item.body}</p>
                  </li>
                ))}
              </ol>
            </div>
            <VideoSlot video={b.video} />
          </section>

          {/* 과정은 글 카드 대신 그림 한 장으로(web/public/images/brewery-process.svg — 제목 · 다섯 단계 · 안내 문구가 그림 안에 있음).
              좁은 휴대폰에서는 글씨가 너무 작아지지 않게 그림 폭을 지키고 옆으로 밀어 보게 합니다. 대체 글은 서버의 단계 이름으로 */}
          <section className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <img
              src={`/images/brewery-process-b${lang === "ko" ? "" : `.${lang}`}.svg`}
              alt={t.brewery.processAlt(b.process.map((s) => s.step).join(" → "), b.process_note)}
              width={1600}
              height={640}
              loading="lazy"
              className="h-auto w-full min-w-[720px]"
            />
          </section>
        </div>
      )}
    </Loadable>
  );
}
