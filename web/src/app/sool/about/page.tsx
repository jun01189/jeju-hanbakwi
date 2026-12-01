// 1. 전통주 정의 — 공공 출처(법령)를 기준으로 설명하고, 제주 술 이야기를 덧붙입니다.
import type { Metadata } from "next";
import { SourceLink } from "@/components/sool/SourceLink";
import { JEJU_SOOL_STORY, SOOL_DEFINITION, SOOL_DEFINITION_SOURCE, SOOL_KINDS } from "@/lib/sool/data";

export const metadata: Metadata = { title: "전통주란" };

export default function SoolAboutPage() {
  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h1 className="text-2xl font-extrabold md:text-3xl">전통주란 무엇일까요?</h1>
        <p className="max-w-2xl text-muted">
          법에서는 전통주를 크게 두 가지로 나눕니다. 오래된 방식을 지키는 술, 그리고 그 지역 농산물로 빚는 술입니다.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {SOOL_DEFINITION.map((item) => (
            <article key={item.title} className="rounded-card border border-line bg-surface p-5">
              <h2 className="text-lg font-bold text-secondary">{item.title}</h2>
              <p className="mt-2 text-sm">{item.body}</p>
            </article>
          ))}
        </div>
        <SourceLink source={SOOL_DEFINITION_SOURCE} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">빚는 방법에 따른 종류</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SOOL_KINDS.map((kind) => (
            <article key={kind.name} className="rounded-card border border-line bg-surface p-5">
              <h3 className="font-bold">{kind.name}</h3>
              <p className="mt-2 text-sm text-muted">{kind.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">제주 술 이야기</h2>
        <ol className="space-y-3">
          {JEJU_SOOL_STORY.map((story, index) => (
            <li key={story.title} className="flex gap-4 rounded-card border border-line bg-surface p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-primary font-bold text-white">
                {index + 1}
              </span>
              <div>
                <h3 className="font-bold">{story.title}</h3>
                <p className="mt-1 text-sm">{story.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
