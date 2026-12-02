"use client";

// 여행 코스 카드 — 코스명 + 한 줄 시 + 제주어 한 마디, 정류장, 이동 동선 지도, 예상 소요 시간, 저장 · 공유.
// 정류장 사진 · 좌표는 서버가 DB 관광지에서 이어 붙여 준 것만 씁니다.
import { useState } from "react";
import { Bookmark, Clock, Share2 } from "lucide-react";
import { courseMapUrl, courseShareUrl } from "@/lib/note/pure";
import { saveCourse } from "@/lib/note/storage";
import type { NoteCourse } from "@/lib/types";

export function CourseCard({ course, season, highlight = false }: { course: NoteCourse; season?: string; highlight?: boolean }) {
  const [message, setMessage] = useState<string | null>(null);

  const share = async () => {
    const url = courseShareUrl(window.location.origin, course.id, season);
    try {
      await navigator.clipboard.writeText(url);
      setMessage("코스 주소를 복사했어요.");
    } catch {
      setMessage(url); // 복사를 못 하는 환경이면 주소를 그대로 보여 줍니다
    }
  };

  return (
    <article className={`space-y-4 rounded-card border bg-surface p-5 md:p-6 ${highlight ? "border-primary" : "border-line"}`}>
      <header className="space-y-1">
        <p className="text-xs font-semibold text-secondary">제주 IP · {course.ip}</p>
        <h3 className="text-xl font-extrabold">{course.title}</h3>
        <p className="italic">“{course.poem}”</p>
        <p className="text-sm text-muted">
          제주어 한 마디: <strong className="text-ink">{course.jeju_word.word}</strong> — {course.jeju_word.meaning}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <ol className="space-y-3">
          {course.stops.map((stop, i) => (
            <li key={`${stop.name}-${i}`} className="flex gap-3">
              {stop.spot?.image_url ? (
                // 서버가 준 사진 주소를 그대로 씁니다
                <img src={stop.spot.image_url} alt={stop.name} className="h-16 w-20 shrink-0 rounded-card object-cover" loading="lazy" />
              ) : (
                <span className="flex h-16 w-20 shrink-0 items-center justify-center rounded-card bg-sand text-lg font-bold text-primary">{i + 1}</span>
              )}
              <div>
                <p className="font-semibold">
                  {i + 1}. {stop.name}
                </p>
                <p className="text-sm text-muted">{stop.note}</p>
                {stop.spot?.image_credit && <p className="text-[0.6875rem] text-muted">사진: {stop.spot.image_credit}</p>}
              </div>
            </li>
          ))}
        </ol>
        <div className="overflow-hidden rounded-card border border-line">
          <iframe title={`${course.title} 이동 동선`} src={courseMapUrl(course)} className="h-60 w-full" loading="lazy" />
        </div>
      </div>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-1">
          <Clock size={14} className="text-muted" aria-hidden="true" />
          <dt className="text-muted">예상 소요 시간</dt>
          <dd className="ml-1">{course.duration}</dd>
        </div>
        <div>
          <dt className="inline text-muted">연결 제품 </dt>
          <dd className="inline">{course.products}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            saveCourse({ id: course.id, title: course.title, season });
            setMessage("이 브라우저에 코스를 저장했어요.");
          }}
          className="inline-flex items-center gap-1 rounded-pill border border-line px-4 py-2 text-sm font-semibold hover:border-primary"
        >
          <Bookmark size={14} aria-hidden="true" /> 코스 저장
        </button>
        <button type="button" onClick={share} className="inline-flex items-center gap-1 rounded-pill border border-line px-4 py-2 text-sm font-semibold hover:border-primary">
          <Share2 size={14} aria-hidden="true" /> 공유 주소 복사
        </button>
        {message && (
          <span className="break-all text-xs text-secondary" aria-live="polite">
            {message}
          </span>
        )}
      </div>
    </article>
  );
}
