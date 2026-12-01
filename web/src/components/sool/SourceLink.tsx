// 정보의 출처 한 줄. 정보가 어디서 왔는지 항상 보이게 하려고 만든 작은 부품입니다.
export function SourceLink({ source }: { source: { label: string; url: string | null } }) {
  return (
    <p className="text-xs text-muted">
      출처:{" "}
      {source.url ? (
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-secondary">
          {source.label}
        </a>
      ) : (
        source.label
      )}
    </p>
  );
}
