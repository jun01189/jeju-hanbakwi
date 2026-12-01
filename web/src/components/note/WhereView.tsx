"use client";

// ③ 판매처 위치 및 구매 정보 — 기획안 3장. 자료는 서버(GET /note/shops).
// 기업이 준 공식 판매처만 '공식'으로 올리고, 아직 없으면 "판매처 정보 준비 중"으로 둡니다.
// 참고 구매처는 탐라아라길 판매처가 아니라는 것을 분명히 적고 출처와 확인일을 함께 보여 줍니다.
import { useState } from "react";
import { Gift, Info, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { MapLinks } from "@/components/sool/MapLinks";
import { SourceLink } from "@/components/sool/SourceLink";
import { chip } from "@/components/ui";
import { useNoteShops } from "@/hooks/useNote";
import { filterShops, orPending } from "@/lib/note/pure";
import { mapEmbedUrl } from "@/lib/sool/maps";
import type { NoteShop } from "@/lib/types";

const shopQuery = (shop: NoteShop) => shop.address ?? `제주 ${shop.name}`;

export function WhereView() {
  const state = useNoteShops();
  const [region, setRegion] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <Loadable {...state}>
      {(data) => {
        const shown = filterShops(data.reference, region, type);
        const selected = shown.find((s) => s.id === selectedId) ?? shown[0] ?? null;
        return (
          <div className="space-y-8">
            <section className="space-y-3">
              <h2 className="text-lg font-bold">탐라아라길 공식 판매처</h2>
              {data.official.length === 0 ? (
                <p className="flex items-start gap-2 rounded-card border border-primary bg-surface p-5 text-sm">
                  <Info size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  {data.official_status}
                </p>
              ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                  {data.official.map((shop) => (
                    <li key={shop.id} className="rounded-card border border-line bg-surface p-4">
                      {shop.name}
                    </li>
                  ))}
                </ul>
              )}
              <p className="flex items-start gap-2 rounded-card bg-surface p-4 text-sm">
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
                {data.online_notice}
              </p>
            </section>

            <section className="space-y-3 rounded-card border border-line bg-surface p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Gift size={20} className="text-primary" aria-hidden="true" /> {data.gift.title}
              </h2>
              <p className="text-sm">{data.gift.body}</p>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-muted">구성</dt>
                  <dd className={data.gift.items ? "" : "text-primary-dark"}>{data.gift.items?.join(", ") ?? orPending(null)}</dd>
                </div>
                <div>
                  <dt className="text-muted">가격</dt>
                  <dd className={data.gift.price ? "" : "text-primary-dark"}>{orPending(data.gift.price)}</dd>
                </div>
              </dl>
            </section>

            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold">참고: 제주 전통주 구매처</h2>
                <p className="text-sm text-primary-dark">{data.reference_note}</p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-14 shrink-0 text-sm font-semibold text-muted">지역</span>
                  <button type="button" onClick={() => setRegion(null)} className={chip(region === null)}>
                    전체
                  </button>
                  {data.regions.map((r) => (
                    <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(r)} className={chip(region === r)}>
                      {r}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-14 shrink-0 text-sm font-semibold text-muted">유형</span>
                  <button type="button" onClick={() => setType(null)} className={chip(type === null)}>
                    전체
                  </button>
                  {data.types.map((t) => (
                    <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={chip(type === t)}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {shown.length === 0 ? (
                <p className="rounded-card border border-line bg-surface p-6 text-center text-sm text-muted">
                  이 조건에 맞는 구매처 정보가 아직 없어요.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                  <ul className="order-2 space-y-3 md:order-1">
                    {shown.map((shop) => {
                      const active = selected?.id === shop.id;
                      return (
                        <li key={shop.id} className={`rounded-card border bg-surface p-4 ${active ? "border-primary" : "border-line"}`}>
                          <button type="button" aria-pressed={active} onClick={() => setSelectedId(shop.id)} className="w-full text-left">
                            <span className="text-xs font-semibold text-secondary">
                              {shop.region} · {shop.type}
                            </span>
                            <span className="block font-bold">{shop.name}</span>
                          </button>
                          <dl className="mt-2 space-y-1 text-sm">
                            <div className="flex gap-1">
                              <MapPin size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                              <dd className={shop.address ? "" : "text-primary-dark"}>{shop.address ?? "주소 확인 필요"}</dd>
                            </div>
                            {shop.phone && (
                              <div className="flex gap-1">
                                <Phone size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                                <dd>
                                  <a href={`tel:${shop.phone}`} className="underline">
                                    {shop.phone}
                                  </a>
                                </dd>
                              </div>
                            )}
                            <div className="text-muted">운영시간: {shop.hours ?? "방문 전 확인"}</div>
                            <div className="text-muted">취급: {shop.items ?? "확인 필요"}</div>
                            <div className="text-xs text-muted">정보 확인: {shop.checked_at ?? "확인 필요"}</div>
                          </dl>
                          <div className="mt-3 space-y-2">
                            <MapLinks query={shopQuery(shop)} label={shop.name} />
                            <SourceLink source={shop.source} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {selected && (
                    <div className="order-1 md:order-2 md:sticky md:top-4 md:self-start">
                      <div className="overflow-hidden rounded-card border border-line bg-surface">
                        <iframe
                          key={selected.id}
                          title={`${selected.name} 위치`}
                          src={mapEmbedUrl(shopQuery(selected))}
                          className="h-72 w-full md:h-[26rem]"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                        <p className="border-t border-line px-4 py-2 text-sm font-semibold">{selected.name}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        );
      }}
    </Loadable>
  );
}
