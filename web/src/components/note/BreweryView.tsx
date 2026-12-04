"use client";

// ④ 양조장 이야기 — 자료는 서버(GET /note/brewery).
// 한 기업이 아니라 제주 증류주의 역사 · 제주 양조장 전체의 이야기. 제주 술 낱말과 역사 · 영상 → 술이 만들어지는 과정, 두 덩어리로만 간략하게.
// (방문 정보 · 기업 정보 · 기획 제안 체험은 확인된 내용이 없거나 사이트 취지와 멀어 뺐습니다)
import { PlayCircle } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { useNoteBrewery } from "@/hooks/useNote";
import type { NoteBrewery } from "@/lib/types";

/** 영상 칸. 영상 주소가 아직 없으면 같은 크기(16:9)의 빈 칸을 두어, 나중에 주소만 넣으면 자리가 그대로 채워집니다 */
function VideoSlot({ video }: { video: NoteBrewery["video"] }) {
  // 웹에 함께 둔 영상 파일(web/public/videos/…mp4)은 재생 단추 없이 저절로 돌아가는 배경 영상처럼 보여 줍니다.
  // 브라우저는 소리 없는 영상만 저절로 틀어 주므로 muted, 휴대폰에서 전체 화면으로 튀지 않게 playsInline, 짧은 영상이라 loop
  if (video.url?.endsWith(".mp4")) {
    return (
      <video
        src={video.url}
        title={video.title}
        aria-label={video.title}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="aspect-video w-full rounded-card border border-line bg-black"
      />
    );
  }
  if (video.url) {
    return (
      <iframe
        src={video.url}
        title={video.title}
        className="aspect-video w-full rounded-card border border-line bg-surface"
        loading="lazy"
        allowFullScreen
      />
    );
  }
  return (
    <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line bg-surface text-center text-muted">
      <PlayCircle size={40} strokeWidth={1.5} aria-hidden="true" />
      <p className="text-sm font-semibold">{video.title}</p>
      <p className="text-xs">{video.note}</p>
    </div>
  );
}

export function BreweryView() {
  const state = useNoteBrewery();

  return (
    <Loadable {...state}>
      {(b) => (
        <div className="space-y-10">
          <section className="grid gap-6 md:grid-cols-2 md:items-start">
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-lg">
                  {b.name_story.map((w, i) => (
                    <span key={w.word} className="flex items-center gap-3">
                      {i > 0 && <span className="text-muted">+</span>}
                      <span className="rounded-card border border-line bg-surface px-4 py-2">
                        <strong className="text-primary">{w.word}</strong>
                        <span className="ml-2 text-sm text-muted">{w.meaning}</span>
                      </span>
                    </span>
                  ))}
                </div>
                <p className="text-sm text-muted">{b.about}</p>
              </div>
              <ol className="relative space-y-4 border-l-2 border-primary pl-6">
                {b.timeline.map((t) => (
                  <li key={t.era} className="relative">
                    <span className="absolute -left-[33px] top-1 h-4 w-4 rounded-pill border-2 border-primary bg-surface" aria-hidden="true" />
                    <p className="text-xs font-semibold text-secondary">{t.era}</p>
                    <h3 className="font-bold">{t.title}</h3>
                    <p className="text-sm">{t.body}</p>
                  </li>
                ))}
              </ol>
            </div>
            <VideoSlot video={b.video} />
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold">술이 만들어지는 과정</h2>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {b.process.map((s, i) => (
                <li key={s.step} className="rounded-card border border-line bg-surface p-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-primary text-sm font-bold text-white">{i + 1}</span>
                  <h3 className="mt-2 font-bold">{s.step}</h3>
                  <p className="mt-1 text-sm text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
            <p className="text-xs text-muted">{b.process_note}</p>
          </section>
        </div>
      )}
    </Loadable>
  );
}
