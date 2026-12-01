"use client";

// 장소 목록 + 화면 안 지도. 목록에서 장소를 누르면 오른쪽(휴대폰은 위쪽) 지도가 그 위치로 바뀝니다.
// 지도는 그림이 아니라 실제 구글 지도(iframe)라서 확대·이동할 수 있습니다.
import { useState } from "react";
import { MapPin, Phone } from "lucide-react";
import { placeQuery } from "@/lib/sool/data";
import type { SoolPlace } from "@/lib/types";
import { mapEmbedUrl } from "@/lib/sool/maps";
import { MapLinks } from "./MapLinks";
import { SourceLink } from "./SourceLink";

export function PlaceMap({ places, mapTitle }: { places: SoolPlace[]; mapTitle: string }) {
  const [selectedId, setSelectedId] = useState(places[0]?.id);
  const selected = places.find((p) => p.id === selectedId);

  if (!selected) {
    return <p className="rounded-card border border-line bg-surface p-6 text-center text-muted">등록된 장소가 없습니다.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="order-2 md:order-1 space-y-3">
        {places.map((place) => {
          const active = place.id === selected.id;
          return (
            <article
              key={place.id}
              className={`rounded-card border bg-surface p-4 transition-colors ${active ? "border-primary" : "border-line"}`}
            >
              <button
                type="button"
                onClick={() => setSelectedId(place.id)}
                aria-pressed={active}
                className="w-full text-left"
              >
                <h3 className="font-bold">{place.name}</h3>
                <p className="mt-1 flex items-start gap-1 text-sm text-muted">
                  <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {place.address ?? "주소 확인 필요"}
                </p>
              </button>
              <div className="mt-2 flex flex-wrap gap-1">
                {place.tags.map((tag) => (
                  <span key={tag} className="rounded-pill bg-sand px-2 py-0.5 text-xs text-secondary">
                    {tag}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-sm">{place.summary}</p>
              {place.phone && (
                <p className="mt-1 flex items-center gap-1 text-sm">
                  <Phone size={14} aria-hidden="true" />
                  <a href={`tel:${place.phone}`} className="underline">
                    {place.phone}
                  </a>
                </p>
              )}
              {place.caution && <p className="mt-2 text-xs text-primary-dark">※ {place.caution}</p>}
              <div className="mt-3 space-y-2">
                <MapLinks query={placeQuery(place)} label={place.name} />
                <SourceLink source={place.source} />
              </div>
            </article>
          );
        })}
      </div>

      <div className="order-1 md:order-2 md:sticky md:top-4 md:self-start">
        <div className="overflow-hidden rounded-card border border-line bg-surface">
          <iframe
            key={selected.id}
            title={`${mapTitle} — ${selected.name} 위치`}
            src={mapEmbedUrl(placeQuery(selected))}
            className="h-72 w-full md:h-[28rem]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <p className="border-t border-line px-4 py-2 text-sm">
            <strong>{selected.name}</strong>
            {!selected.address && <span className="text-muted"> · 주소가 확인되지 않아 이름으로 검색한 위치입니다</span>}
          </p>
        </div>
      </div>
    </div>
  );
}
