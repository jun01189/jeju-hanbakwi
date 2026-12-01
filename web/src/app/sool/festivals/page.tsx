// 2. 전통주 관련 축제·행사. 일정은 기사·보도자료로 확인한 것만 적고 출처를 함께 보여 줍니다.
import type { Metadata } from "next";
import { CalendarDays, MapPin } from "lucide-react";
import { SourceLink } from "@/components/sool/SourceLink";
import { SOOL_EVENTS } from "@/lib/sool/data";
import { EVENT_STATUS_LABEL, eventStatus, type EventStatus } from "@/lib/sool/events";

export const metadata: Metadata = { title: "축제·행사" };

const BADGE: Record<EventStatus, string> = {
  upcoming: "bg-primary text-white",
  ended: "bg-line text-muted",
  unknown: "bg-sand text-secondary border border-secondary",
};

export default function SoolFestivalsPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">전통주 축제·행사</h1>
        <p className="max-w-2xl text-muted">
          전통주를 직접 보고 배울 수 있는 행사를 모았습니다. 일정은 바뀔 수 있으니 방문 전 출처의 공식 공지를 확인해 주세요.
        </p>
      </section>

      {SOOL_EVENTS.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-6 text-center text-muted">등록된 행사가 없습니다.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {SOOL_EVENTS.map((event) => {
            const status = eventStatus(event.endDate);
            return (
              <article key={event.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-bold">{event.name}</h2>
                  <span className={`shrink-0 rounded-pill px-3 py-1 text-xs font-semibold ${BADGE[status]}`}>
                    {EVENT_STATUS_LABEL[status]}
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
            );
          })}
        </div>
      )}
    </div>
  );
}
