"use client";

// 제품 카드 한 장 — 이름, 한 줄 시, 태그. 누르면 맛 프로필 상세로 갑니다.
import Link from "next/link";
import { useT } from "@/hooks/useI18n";
import type { NoteProductSummary } from "@/lib/types";

export function ProductCard({ product }: { product: NoteProductSummary }) {
  const t = useT();
  const tags = [product.tags.flower, product.tags.season, ...product.tags.situation, product.tags.story].filter(Boolean);
  return (
    <Link
      href={`/products/${product.id}`}
      className="flex h-full flex-col gap-2 rounded-card border border-line bg-surface p-5 transition-colors hover:border-primary"
    >
      <span className="text-xs font-semibold text-secondary">{t.products.series[product.series]}</span>
      <span className="text-lg font-bold">{product.name}</span>
      <span className="text-sm italic text-muted">“{product.poem}”</span>
      <span className="mt-auto flex flex-wrap gap-1 pt-2">
        {tags.map((tag) => (
          <span key={tag} className="rounded-pill bg-sand px-2 py-0.5 text-xs text-secondary">
            {tag}
          </span>
        ))}
      </span>
    </Link>
  );
}
