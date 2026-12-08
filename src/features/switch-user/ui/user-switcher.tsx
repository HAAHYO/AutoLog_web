import './user-switcher.css';

import { type FormEvent, useState } from 'react';

import { isValidUserId, useCurrentUserStore } from '@/shared/api';
import { Button } from '@/shared/ui';

/**
 * 인증(서버 Q8) 전 임시: `X-User-Id` 로 보낼 사용자 ID 를 바꾼다.
 * 조회 쿼리 키에 userId 가 들어 있어 바꾸면 그 사용자의 데이터를 따로 불러온다.
 */
export function UserSwitcher() {
  const userId = useCurrentUserStore((state) => state.userId);
  const setUserId = useCurrentUserStore((state) => state.setUserId);
  const [draft, setDraft] = useState(() => String(userId));
  const [invalid, setInvalid] = useState(false);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next = Number(draft);
    if (!isValidUserId(next)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setUserId(next);
  };

  return (
    <form className="user-switcher" onSubmit={onSubmit}>
      <label htmlFor="user-switcher-id" className="user-switcher__label">
        사용자 ID
      </label>
      <input
        id="user-switcher-id"
        className="user-switcher__input tabular"
        inputMode="numeric"
        value={draft}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))}
        aria-invalid={invalid}
        title={invalid ? '1 이상의 정수를 입력해 주세요.' : undefined}
      />
      <Button type="submit" variant="secondary" disabled={draft === String(userId)}>
        전환
      </Button>
    </form>
  );
}
