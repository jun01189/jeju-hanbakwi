// 테마 칩 가로 줄. 고른 테마는 주황색으로 채워지고, 누르면 onSelect 로 알려 줍니다.
import { chip } from "./ui";

export function ThemeChips({
  themes,
  selected,
  onSelect,
}: {
  themes: string[];
  selected?: string;
  onSelect?: (theme: string) => void;
}) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="테마">
      {themes.map((theme) => (
        <button
          key={theme}
          type="button"
          aria-pressed={theme === selected}
          onClick={() => onSelect?.(theme)}
          className={chip(theme === selected)}
        >
          {theme}
        </button>
      ))}
    </div>
  );
}
