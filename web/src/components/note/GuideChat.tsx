"use client";

// 술길 안내 챗봇 — 모든 화면 오른쪽 아래 버튼으로 여는 대화창.
// 답은 서버(POST /note/guide)가 노트 자료만으로 만들고, 화면은 그 답을 말풍선 · 작은 카드로 보여 주기만 합니다.
// 술 정보라 성인 확인에 '예'라고 답한 사람에게만 보입니다.
import { useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  X,
} from "lucide-react";
import { useGeolocation } from "@/hooks/useGeolocation";
import {
  type GuideMessage,
  useGuideChat,
  useGuideDrink,
  useGuideInfo,
} from "@/hooks/useGuide";
import { useAdult } from "@/hooks/useNote";
import { useT } from "@/hooks/useI18n";
import { kakaoToUrl } from "@/lib/note/pure";
import type {
  NoteGuideBrewery,
  NoteGuideReply,
  NoteGuideSpot,
  NoteSeller,
} from "@/lib/types";

const pill =
  "inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-semibold";

function PlaceActions({
  place,
}: {
  place: { name: string; lat: number; lng: number; phone: string | null };
}) {
  const t = useT();
  return (
    <span className="mt-1.5 flex gap-1.5">
      {place.phone && (
        <a
          href={`tel:${place.phone.replace(/[^0-9]/g, "")}`}
          aria-label={t.guide.phoneLabel(place.name, place.phone)}
          className={`${pill} border border-line hover:border-primary`}
        >
          <Phone size={11} aria-hidden="true" /> {t.guide.call}
        </a>
      )}
      <a
        href={kakaoToUrl(place)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${pill} bg-olive text-white hover:bg-olive-dark`}
      >
        <Navigation size={11} aria-hidden="true" /> {t.guide.directions}
      </a>
    </span>
  );
}

function BreweryItem({ b }: { b: NoteGuideBrewery }) {
  const t = useT();
  return (
    <li className="rounded-card border border-line bg-surface p-3">
      <p className="flex items-baseline justify-between gap-2">
        <span className="truncate font-bold">{b.name}</span>
        {b.travel_min !== null && (
          <span className="shrink-0 text-xs text-primary">
            {t.guide.driveAbout(t.trip.duration(Math.floor(b.travel_min / 60), b.travel_min % 60))}
          </span>
        )}
      </p>
      <p className="truncate text-xs text-muted">
        {b.area} ·{" "}
        {b.activities.length ? b.activities.join(" · ") : t.guide.noActivity}
        {b.can_buy && ` · ${t.guide.canBuy}`}
      </p>
      <PlaceActions place={b} />
    </li>
  );
}

function SpotItem({ s }: { s: NoteGuideSpot }) {
  const t = useT();
  return (
    <li className="rounded-card border border-line bg-surface p-3">
      <p className="flex items-baseline justify-between gap-2">
        <span className="truncate font-bold">{s.name}</span>
        {s.travel_min !== null && (
          <span className="shrink-0 text-xs text-primary">
            {t.guide.spotFrom(s.from_name ?? "", t.trip.duration(Math.floor(s.travel_min / 60), s.travel_min % 60))}
          </span>
        )}
      </p>
      <p className="truncate text-xs text-muted">
        {s.area} · {s.intro}
      </p>
      <PlaceActions place={{ ...s, phone: null }} />
    </li>
  );
}

function SellerItem({ s }: { s: NoteSeller }) {
  const t = useT();
  return (
    <li className="rounded-card border border-line bg-surface p-3">
      <p className="flex items-baseline justify-between gap-2">
        <span className="truncate font-bold">{s.name}</span>
        <span className="shrink-0 text-xs text-primary">
          {t.guide.driveAbout(t.trip.duration(Math.floor(s.travel_min / 60), s.travel_min % 60))}
        </span>
      </p>
      <p className="truncate text-xs text-muted">
        {t.guide.sellerKind[s.kind]} · {s.area}
      </p>
      <PlaceActions place={s} />
    </li>
  );
}

function BotReply({
  reply,
  onAsk,
}: {
  reply: NoteGuideReply;
  onAsk: (q: string) => void;
}) {
  const t = useT();
  return (
    <div className="space-y-2">
      <p className="rounded-card rounded-tl-none bg-sand px-3 py-2 text-sm leading-relaxed">
        {reply.reply}
      </p>
      {/* AI 답인지 알려 줍니다. 카드는 어느 쪽이든 서버가 노트 자료로 다시 만든 것 */}
      <p className="text-[0.625rem] text-muted">
        {reply.mode === "ai"
          ? t.guide.aiNote
          : t.guide.searchNote}
      </p>
      {reply.breweries.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-semibold text-muted">{t.guide.breweries}</p>
          <ul className="space-y-1.5">
            {reply.breweries.map((b) => (
              <BreweryItem key={b.id} b={b} />
            ))}
          </ul>
        </div>
      )}
      {reply.sellers.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-semibold text-muted">
            {t.guide.nearSellers(reply.origin?.label ?? t.guide.myLocation)}
          </p>
          <ul className="space-y-1.5">
            {reply.sellers.map((s) => (
              <SellerItem key={s.id} s={s} />
            ))}
          </ul>
        </div>
      )}
      {reply.spots.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-semibold text-muted">{t.guide.spots}</p>
          <ul className="space-y-1.5">
            {reply.spots.map((s) => (
              <SpotItem key={s.id} s={s} />
            ))}
          </ul>
        </div>
      )}
      {(reply.breweries.length > 0 || reply.sellers.length > 0) && (
        <p className="text-[0.6875rem] text-muted">{reply.notice}</p>
      )}
      {reply.suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {reply.suggestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onAsk(q)}
              className={`${pill} border border-primary/40 text-left text-primary hover:bg-primary hover:text-white`}
            >
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageItem({
  m,
  onAsk,
}: {
  m: GuideMessage;
  onAsk: (q: string) => void;
}) {
  if (m.role === "user")
    return (
      <p className="ml-auto w-fit max-w-[85%] rounded-card rounded-tr-none bg-primary px-3 py-2 text-sm text-white">
        {m.text}
      </p>
    );
  if (m.role === "error")
    return (
      <p className="rounded-card bg-sand px-3 py-2 text-sm text-primary-dark">
        {m.text}
      </p>
    );
  return <BotReply reply={m.reply} onAsk={onAsk} />;
}

function GuidePanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const info = useGuideInfo();
  const drink = useGuideDrink();
  const { messages, sending, send } = useGuideChat();
  const { state: geo, locate } = useGeolocation();
  const [useLocation, setUseLocation] = useState(false);
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  // 새 말풍선이 생기면 맨 아래로
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length, sending]);

  const located = useLocation && geo.status === "ok";
  const ask = (q: string) => {
    if (sending) return;
    send(q, { drink, ...(located ? { lat: geo.lat, lng: geo.lng } : {}) });
    setText("");
  };
  const starters = drink
    ? t.guide.drinkStarters(drink)
    : (info.data?.examples ?? []);

  return (
    <div
      role="dialog"
      aria-label={t.guide.name}
      className="fixed inset-x-0 bottom-0 z-40 flex h-[80vh] flex-col rounded-t-card border border-line bg-surface shadow-xl sm:inset-x-auto sm:bottom-20 sm:right-4 sm:h-[34rem] sm:max-h-[calc(100vh-7rem)] sm:w-[23rem] sm:rounded-card"
    >
      <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <p className="font-bold">{t.guide.name}</p>
          <p className="text-xs text-muted">{t.guide.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="rounded-pill p-1 text-muted hover:text-ink"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div
        className="flex-1 space-y-3 overflow-y-auto px-4 py-3"
        aria-live="polite"
      >
        {info.loading && <p className="text-sm text-muted">{t.common.loading}</p>}
        {info.error && (
          <p className="rounded-card bg-sand px-3 py-2 text-sm text-primary-dark">
            {info.error}
          </p>
        )}
        {info.data && (
          <p className="rounded-card rounded-tl-none bg-sand px-3 py-2 text-sm leading-relaxed">
            {info.data.greeting}
          </p>
        )}
        {messages.length === 0 && starters.length > 0 && (
          <div className="space-y-1.5">
            {drink && (
              <p className="text-xs text-muted">{t.guide.currentDrink(drink)}</p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {starters.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => ask(q)}
                  className={`${pill} border border-primary/40 text-left text-primary hover:bg-primary hover:text-white`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <MessageItem key={m.id} m={m} onAsk={ask} />
        ))}
        {sending && <p className="text-sm text-muted">{t.guide.thinking}</p>}
        <div ref={bottom} />
      </div>

      <div className="space-y-2 border-t border-line px-4 py-3">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            aria-pressed={useLocation}
            onClick={() => {
              const next = !useLocation;
              setUseLocation(next);
              if (next && geo.status !== "ok") locate();
            }}
            className={`${pill} ${useLocation ? "bg-secondary text-white" : "border border-line text-muted"}`}
          >
            <LocateFixed size={11} aria-hidden="true" />
            {geo.status === "locating"
              ? t.guide.locating
              : located
                ? t.guide.located
                : t.guide.locate}
          </button>
          {useLocation && "message" in geo && (
            <span className="truncate text-primary-dark">{geo.message}</span>
          )}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(text);
          }}
          className="flex gap-2"
        >
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={200}
            placeholder={t.guide.placeholder}
            aria-label={t.guide.question}
            className="min-w-0 flex-1 rounded-pill border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label={t.guide.send}
            className="rounded-pill bg-primary px-3 text-white hover:bg-primary-dark disabled:opacity-50"
          >
            <Send size={16} aria-hidden="true" />
          </button>
        </form>
        {info.data && (
          <p className="text-[0.625rem] text-muted">{info.data.privacy}</p>
        )}
      </div>
    </div>
  );
}

export function GuideChat() {
  const t = useT();
  const adult = useAdult();
  const [open, setOpen] = useState(false);

  // Esc 로 닫기
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) =>
      event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  if (adult !== "yes") return null;
  return (
    <>
      {open && <GuidePanel onClose={() => setOpen(false)} />}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`fixed bottom-4 right-4 z-40 items-center gap-2 rounded-pill bg-primary px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-primary-dark ${open ? "hidden sm:inline-flex" : "inline-flex"}`}
      >
        {open ? (
          <X size={18} aria-hidden="true" />
        ) : (
          <MessageCircle size={18} aria-hidden="true" />
        )}
        {open ? t.common.close : t.guide.name}
      </button>
    </>
  );
}
