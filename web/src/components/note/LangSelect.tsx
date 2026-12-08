"use client";

// 머리줄의 언어 고르기(한국어 / English / 中文). 고른 언어는 i18n/store.ts 가 브라우저에 기억합니다.
// <html lang> 도 함께 바꿔, 화면 읽기 프로그램 · 번역기 · 글꼴이 맞는 언어로 동작하게 합니다.
import { useEffect } from "react";
import { Languages } from "lucide-react";
import { useLang, useT } from "@/hooks/useI18n";
import { htmlLangOf, isLang, LANGS } from "@/i18n";
import { setLang } from "@/i18n/store";

export function LangSelect({ overPhoto = false, className = "" }: { overPhoto?: boolean; className?: string }) {
  const lang = useLang();
  const t = useT();

  useEffect(() => {
    document.documentElement.lang = htmlLangOf(lang);
  }, [lang]);

  return (
    <label className={`relative inline-flex shrink-0 items-center gap-1 text-xs ${overPhoto ? "text-olive" : "text-muted"} ${className}`}>
      <Languages size={14} aria-hidden="true" />
      <span className="sr-only">{t.lang.label}</span>
      <select
        value={lang}
        onChange={(event) => isLang(event.target.value) && setLang(event.target.value)}
        className="cursor-pointer appearance-none rounded-pill border border-line bg-transparent py-1 pl-2 pr-2 text-xs font-medium text-ink hover:border-gold focus:border-primary focus:outline-none"
      >
        {LANGS.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
