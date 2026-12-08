import { z } from 'zod';

/**
 * 서버가 JSON 문자열로 보내는 `BigDecimal` (`"863500"`, `"1373.62500000"`).
 * number 로 바꾸지 않고 문자열 그대로 둔다. 계산 규칙은 `fx-money` 스킬.
 */
export const decimalString = z.string().regex(/^-?\d+(\.\d+)?$/, '숫자 문자열이 아닙니다.');
