"use client";

// 전통주란 — 서버(GET /sool)에서 받은 정의 · 종류 · 제주 술 이야기를 그립니다.
import { useSoolGuide } from "@/hooks/useSool";
import { Loadable } from "./Loadable";
import { SourceLink } from "./SourceLink";

export function SoolAbout() {
  const state = useSoolGuide();

  return (
    <Loadable {...state}>
      {(guide) => (
        <div className="space-y-10">
          <section className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              {guide.definition.map((item) => (
                <article key={item.title} className="rounded-card border border-line bg-surface p-5">
                  <h2 className="text-lg font-bold text-secondary">{item.title}</h2>
                  <p className="mt-2 text-sm">{item.body}</p>
                </article>
              ))}
            </div>
            <SourceLink source={guide.definition_source} />
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold">빚는 방법에 따른 종류</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {guide.kinds.map((kind) => (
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
              {guide.stories.map((story, index) => (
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
      )}
    </Loadable>
  );
}
