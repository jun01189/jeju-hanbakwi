"use client";

// 축제·행사 목록 (GET /sool/events). compact 면 홈 화면용 한 줄 목록, 아니면 카드로 그립니다.
// 진행 상태(종료·예정)는 서버가 오늘 날짜로 계산해 줍니다.
import { CalendarDays, MapPin } from "lucide-react";
import { useSoolEvents } from "@/hooks/useSool";
import { EVENT_STATUS_LABEL } from "@/lib/sool/data";
import type { SoolEventStatus } from "@/lib/types";
import { Loadable } from "./Loadable";
import { SourceLink } from "./SourceLink";

const BADGE: Record<SoolEventStatus, string> = {
  upcoming: "bg-primary text-white",
  ended: "bg-line text-muted",
  unknown: "bg-sand text-secondary border border-secondary",
};

export function SoolEventList({ compact = false }: { compact?: boolean }) {
  const state = useSoolEvents();

  return (
    <Loadable {...state} empty="등록된 행사가 없습니다.">
      {(events) =>
        compact ? (
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {events.slice(0, 3).map((event) => (
              <li key={event.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium">{event.name}</span>
                <span className="text-sm text-muted">
                  {event.period} · {EVENT_STATUS_LABEL[event.status]}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {events.map((event) => (
              <article key={event.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-bold">{event.name}</h2>
                  <span className={`shrink-0 rounded-pill px-3 py-1 text-xs font-semibold ${BADGE[event.status]}`}>
                    {EVENT_STATUS_LABEL[event.status]}
                  </span>
                </div>
                <p className="flex items-center gap-1 text-sm text-muted">
                  <CalendarDays size={14} aria-hidden="true" /> {event.period}
                </p>
                <p className="flex items-center gap-1 text-sm text-muted">
                  <MapPin size={14} aria-hidden="true" /> {event.place}
                </p>
                <p className="text-sm">{event.summary}</p>
                <div className="mt-auto">
                  <SourceLink source={event.source} />
                </div>
              </article>
            ))}
          </div>
        )
      }
    </Loadable>
  );
}
