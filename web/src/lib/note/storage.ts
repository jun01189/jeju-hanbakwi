// 브라우저에만 남기는 두 가지: 성인 확인 답, 저장한 여행 코스.
// useSyncExternalStore 로 읽어 서버에서 미리 그릴 때와 브라우저에서 그릴 때가 어긋나지 않게 합니다.
// 저장소를 못 쓰는 환경(사생활 보호 창 등)에서도 화면이 죽지 않도록 모든 읽기·쓰기를 try 로 감쌉니다.
import { addSavedCourse, type SavedCourse } from "./pure";

const ADULT_KEY = "jeju-note-adult";
const COURSES_KEY = "jeju-note-courses";
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // 저장하지 못해도 이번 화면에서는 계속 진행합니다
  }
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ── 성인 확인: "yes" | "no" | null(아직 답하지 않음). 서버에서는 "pending" ──
export type AdultAnswer = "yes" | "no" | null | "pending";
export const getAdult = (): AdultAnswer => {
  const value = read(ADULT_KEY);
  return value === "yes" || value === "no" ? value : null;
};
export const getAdultOnServer = (): AdultAnswer => "pending";
export const setAdult = (answer: "yes" | "no" | null) => write(ADULT_KEY, answer);

// ── 저장한 코스 ── (같은 글자를 돌려줘야 다시 그리지 않으므로 글자 그대로 읽고, 화면에서 풉니다)
export const getSavedCoursesRaw = () => read(COURSES_KEY) ?? "[]";
export const getSavedCoursesRawOnServer = () => "[]";

export function parseSavedCourses(raw: string): SavedCourse[] {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveCourse(item: SavedCourse) {
  write(COURSES_KEY, JSON.stringify(addSavedCourse(parseSavedCourses(getSavedCoursesRaw()), item)));
}
