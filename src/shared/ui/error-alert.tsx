import { describeError } from '@/shared/api';

import { Button } from './button';

interface Props {
  error: unknown;
  onRetry?: () => void;
}

/** 서버 에러 코드 · 메시지와 다음 행동 안내를 보여 준다. */
export function ErrorAlert({ error, onRetry }: Props) {
  const { message, hint, code } = describeError(error);
  return (
    <div className="ui-alert ui-alert--error" role="alert">
      <p className="ui-alert__message">
        {message}
        {code && <span className="ui-alert__code">{code}</span>}
      </p>
      {hint && <p className="ui-alert__hint">{hint}</p>}
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          다시 불러오기
        </Button>
      )}
    </div>
  );
}
