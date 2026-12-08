import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const DEFAULT_USER_ID = 1;

/** 서버 `CurrentUserIdArgumentResolver` 와 같은 조건: 양의 정수 */
export function isValidUserId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

interface CurrentUserState {
  /** 인증(서버 Q8) 전까지 `X-User-Id` 헤더로 보내는 사용자 ID */
  userId: number;
  setUserId: (userId: number) => void;
}

export const useCurrentUserStore = create<CurrentUserState>()(
  persist(
    (set) => ({
      userId: DEFAULT_USER_ID,
      setUserId: (userId) => {
        if (isValidUserId(userId)) set({ userId });
      },
    }),
    {
      name: 'autolog.current-user',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ userId: state.userId }),
      // 저장소 값이 망가져 있으면 기본값을 쓴다.
      merge: (persisted, current) => {
        const userId = (persisted as { userId?: unknown } | undefined)?.userId;
        return isValidUserId(userId) ? { ...current, userId } : current;
      },
    },
  ),
);

export function useCurrentUserId() {
  return useCurrentUserStore((state) => state.userId);
}

/** 컴포넌트 밖(axios 인터셉터 등)에서 읽는다. */
export function getCurrentUserId() {
  return useCurrentUserStore.getState().userId;
}
