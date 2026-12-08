// 홈 화면 '제주의 축제' 슬라이드의 넘김 계산. 화면(FestivalSlider) 없이 테스트하려고 순수 함수로 뺐습니다.

/** 자동으로 다음 축제로 넘어가는 간격. 글을 다 읽을 수 있게 넉넉히 */
export const AUTO_PLAY_MS = 6000;

/** 손가락으로 이만큼(px) 넘게 밀어야 넘김으로 봅니다. 그보다 짧으면 누르기(카드 열기)로 둡니다 */
export const SWIPE_MIN_PX = 40;

/** 지금 칸에서 step 만큼(-1 앞 · +1 뒤) 옮긴 칸. 끝에서 넘기면 처음으로, 처음에서 앞으로 가면 끝으로 돕니다 */
export function stepIndex(current: number, step: number, count: number): number {
  if (count <= 0) return 0;
  return (((current + step) % count) + count) % count;
}

/** 자동 넘김을 할지: 두 장 이상이고, 마우스 · 손가락 · 키보드가 머물러 있지 않고, 움직임 줄이기 설정이 꺼져 있을 때만 */
export function shouldAutoPlay({ count, paused, reducedMotion }: { count: number; paused: boolean; reducedMotion: boolean }) {
  return count > 1 && !paused && !reducedMotion;
}

/** 손가락으로 민 거리(끝 x − 시작 x) → 넘길 방향. 왼쪽으로 밀면 다음(+1), 오른쪽으로 밀면 앞(-1), 짧으면 0 */
export function swipeStep(dx: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_MIN_PX) return 0;
  return dx < 0 ? 1 : -1;
}
