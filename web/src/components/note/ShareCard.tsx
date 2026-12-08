"use client";

// 취향 결과 공유 카드 — [결과 카드 만들기]를 누르면 캔버스로 카드를 그려 미리 보여 주고,
// [공유하기](휴대폰 공유 창) · [이미지 저장]을 고를 수 있습니다. 그리는 일은 lib/note/shareCard.ts 가 맡습니다.
import { useEffect, useRef, useState } from "react";
import { Download, ImageIcon, Share2, X } from "lucide-react";
import { useT } from "@/hooks/useI18n";
import { canvasToFile, drawShareCard, type ShareCardData } from "@/lib/note/shareCard";
import { shareCardFileName } from "@/lib/note/pure";

type Status = "making" | "ready" | "error";

function ShareDialog({ data, onClose }: { data: ShareCardData; onClose: () => void }) {
  const t = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>("making");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawShareCard(canvas, data)
      .then(() => canvasToFile(canvas, shareCardFileName(data.name)))
      .then((f) => {
        if (!alive) return;
        made = URL.createObjectURL(f);
        setFile(f);
        setUrl(made);
        setStatus("ready");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [data]);

  // Esc 로 닫기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const canShareFile = !!file && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });
  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: t.taste.share.title, text: t.taste.share.text(data.name) });
    } catch {
      // 사용자가 공유 창을 닫은 경우 — 아무것도 하지 않음
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.taste.share.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-basalt/70 p-4"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-full w-full max-w-sm flex-col gap-4 overflow-y-auto rounded-card bg-surface p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold">{t.taste.share.title}</h2>
          <button type="button" onClick={onClose} aria-label={t.taste.share.close} className="rounded-pill p-1 text-muted hover:text-ink">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* 캔버스는 그리기용으로만 숨겨 두고, 다 그린 이미지를 보여 줍니다 */}
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
        <div className="aspect-[4/5] w-full overflow-hidden rounded-card border border-line bg-sand">
          {status === "ready" && url && (
            <img src={url} alt={t.taste.share.text(data.name)} className="h-full w-full object-contain" />
          )}
          {status === "making" && (
            <p className="flex h-full items-center justify-center gap-2 text-sm text-muted">
              <ImageIcon size={16} aria-hidden="true" /> {t.taste.share.making}
            </p>
          )}
          {status === "error" && (
            <p role="alert" className="flex h-full items-center justify-center p-6 text-center text-sm text-primary">
              {t.taste.share.fail}
            </p>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {canShareFile && (
            <button
              type="button"
              onClick={share}
              className="flex items-center justify-center gap-2 rounded-pill bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              <Share2 size={16} aria-hidden="true" /> {t.taste.share.send}
            </button>
          )}
          {status === "ready" && url && file ? (
            <a
              href={url}
              download={file.name}
              className={`flex items-center justify-center gap-2 rounded-pill border px-4 py-2.5 text-sm font-semibold ${
                canShareFile ? "border-line hover:border-primary hover:text-primary" : "border-primary bg-primary text-white hover:bg-primary-dark sm:col-span-2"
              }`}
            >
              <Download size={16} aria-hidden="true" /> {t.taste.share.save}
            </a>
          ) : null}
        </div>
        <p className="text-center text-xs text-muted">{t.taste.share.hint}</p>
      </div>
    </div>
  );
}

/** 결과 화면의 [결과 카드 만들기] 단추 + 카드 창 */
export function ShareCardButton({ data }: { data: ShareCardData }) {
  const t = useT();
  // 누른 순간의 내용을 붙잡아 둡니다(창이 열린 동안 결과 화면이 다시 그려져도 카드를 다시 그리지 않게)
  const [shown, setShown] = useState<ShareCardData | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => setShown(data)}
        className="inline-flex items-center gap-1.5 rounded-pill border border-primary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
      >
        <Share2 size={14} aria-hidden="true" /> {t.taste.share.button}
      </button>
      {shown && <ShareDialog data={shown} onClose={() => setShown(null)} />}
    </>
  );
}
