"use client";

// 여행지 추가 · 수정 칸. 칸을 묶음(기본 · 소개 · 테마 · 위치 · 사진)으로 나눠 길어도 길을 잃지 않게 합니다.
// 저장 전에 lib/admin/spotForm 이 점검하고, 서버 오류(예: 422)는 버튼 위에 그대로 보여 줍니다.
import { useState } from "react";
import { chip } from "@/components/ui";
import { MAX_THEMES, checkForm, changedFields, emptyForm, formFromSpot, toInput, toggleTheme, type SpotForm } from "@/lib/admin/spotForm";
import type { AdminSpot, AdminSpotInput, Meta } from "@/lib/types";

type Result = { ok: true } | { ok: false; message: string };

const input = "w-full rounded-card border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-primary";
const label = "block space-y-1 text-sm";

function Field({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className={label}>
      <span className="font-semibold">{title}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function AdminSpotForm({
  meta,
  original,
  onAdd,
  onUpdate,
  onClose,
}: {
  meta: Meta | null;
  original?: AdminSpot;
  onAdd: (input: AdminSpotInput) => Promise<Result>;
  onUpdate: (id: number, changes: Partial<AdminSpotInput>) => Promise<Result>;
  onClose: (message?: string) => void;
}) {
  const [form, setForm] = useState<SpotForm>(() => (original ? formFromSpot(original) : emptyForm(meta)));
  const [tried, setTried] = useState(false); // 저장을 한 번 눌러 본 뒤부터 고칠 점을 보여 줍니다
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const problems = checkForm(form, original);
  const set = <K extends keyof SpotForm>(key: K, value: SpotForm[K]) => setForm((before) => ({ ...before, [key]: value }));

  const save = async () => {
    setTried(true);
    setServerError(null);
    if (problems.length) return;
    if (original) {
      const changes = changedFields(original, form);
      if (!Object.keys(changes).length) return onClose("바뀐 내용이 없어요.");
      setSaving(true);
      const result = await onUpdate(original.id, changes);
      setSaving(false);
      return result.ok ? onClose(`'${form.title.trim()}' 을(를) 고쳤어요.`) : setServerError(result.message);
    }
    setSaving(true);
    const result = await onAdd(toInput(form));
    setSaving(false);
    return result.ok ? onClose(`'${form.title.trim()}' 을(를) 더했어요. 맨 위에 보여요.`) : setServerError(result.message);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="space-y-5 rounded-card border border-primary/40 bg-surface p-5"
    >
      <p className="font-bold">{original ? `'${original.title}' 고치기` : "새 여행지 더하기"}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field title="이름 *">
          <input className={input} value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={60} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field title="분류">
            <select className={input} value={form.category} onChange={(e) => set("category", e.target.value)}>
              {(meta?.categories ?? [form.category]).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field title="지역">
            <select className={input} value={form.area} onChange={(e) => set("area", e.target.value)}>
              {(meta?.areas ?? [form.area]).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field title="한 줄 소개" hint="목록 카드에 보이는 한 문장">
          <input className={input} value={form.one_liner} onChange={(e) => set("one_liner", e.target.value)} maxLength={120} />
        </Field>
        <Field title="주소">
          <input className={input} value={form.address} onChange={(e) => set("address", e.target.value)} maxLength={120} />
        </Field>
      </div>

      <Field title="소개 글">
        <textarea className={`${input} min-h-24`} value={form.overview} onChange={(e) => set("overview", e.target.value)} maxLength={2000} />
      </Field>

      <div className="space-y-2 text-sm">
        <p className="font-semibold">
          테마 <span className="font-normal text-muted">({form.theme_tags.length}/{MAX_THEMES}, 눌러서 고르기)</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {(meta?.themes ?? []).map((t) => (
            <button key={t} type="button" onClick={() => set("theme_tags", toggleTheme(form.theme_tags, t))} className={chip(form.theme_tags.includes(t))}>
              {t}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.indoor} onChange={(e) => set("indoor", e.target.checked)} />
          실내(비 오는 날 추천에 씀)
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field title="위도" hint="지도 앱에서 복사한 숫자 — 예: 33.2461">
          <input className={input} inputMode="decimal" value={form.lat} onChange={(e) => set("lat", e.target.value)} />
        </Field>
        <Field title="경도" hint="예: 126.5594">
          <input className={input} inputMode="decimal" value={form.lng} onChange={(e) => set("lng", e.target.value)} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field title="사진 주소" hint="https://… 또는 /photos/파일.jpg">
          <input className={input} value={form.image_url} onChange={(e) => set("image_url", e.target.value)} />
        </Field>
        <Field title="사진 출처 · 라이선스" hint="예: Korea.net · CC BY-SA 2.0">
          <input className={input} value={form.image_credit} onChange={(e) => set("image_credit", e.target.value)} maxLength={200} />
        </Field>
        <Field title="사진 원본 페이지" hint="https://…">
          <input className={input} value={form.image_source_url} onChange={(e) => set("image_source_url", e.target.value)} />
        </Field>
      </div>

      {tried && problems.length > 0 && (
        <ul className="list-disc space-y-1 rounded-card bg-sand py-3 pl-8 pr-4 text-sm text-primary-dark">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      {serverError && <p className="rounded-card bg-sand p-3 text-sm text-primary-dark">저장하지 못했어요: {serverError}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={saving} className="rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
          {saving ? "저장하는 중…" : original ? "고친 내용 저장" : "더하기"}
        </button>
        <button type="button" onClick={() => onClose()} className={chip(false)}>
          그만두기
        </button>
      </div>
    </form>
  );
}
