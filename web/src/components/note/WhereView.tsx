"use client";

// ③ 내 위치로 찾기 — 기획안 3장(판매처 위치 · 구매 정보)을 "내 위치에서 가까운 곳" 중심으로 바꾼 화면.
// 위: GPS(또는 출발점) 기준 가까운 제주 양조장 추천(NearbyFinder). 아래: 탐라아라길 공식 판매처 상태 · 온라인 구매 안내 · 선물 꾸러미.
import { Gift, Info, ShieldCheck } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { useNoteShops } from "@/hooks/useNote";
import { orPending } from "@/lib/note/pure";
import { NearbyFinder } from "./NearbyFinder";

export function WhereView() {
  const state = useNoteShops();

  return (
    <div className="space-y-10">
      <NearbyFinder />

      <Loadable {...state}>
        {(data) => (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="space-y-3 rounded-card border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">탐라아라길 공식 판매처</h2>
              {data.official.length === 0 ? (
                <p className="flex items-start gap-2 text-sm">
                  <Info size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  {data.official_status}
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {data.official.map((shop) => (
                    <li key={shop.id}>{shop.name}</li>
                  ))}
                </ul>
              )}
              <p className="flex items-start gap-2 border-t border-line pt-3 text-sm">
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
          </div>
        )}
      </Loadable>
    </div>
  );
}
