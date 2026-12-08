import { z } from 'zod';

import { currencyCodeSchema, decimalString } from '@/shared/lib/money';

/** 서버 `DepositRequest`: `@Positive @Digits(integer = 15, fraction = 0)` — 원 단위 양의 정수 */
export const DEPOSIT_MAX_DIGITS = 15;

export const depositFormSchema = z.object({
  amount: z
    .string()
    .min(1, '충전할 금액을 입력해 주세요.')
    .regex(/^[1-9]\d*$/, '1원 이상 원 단위로 입력해 주세요.')
    .max(DEPOSIT_MAX_DIGITS, `최대 ${DEPOSIT_MAX_DIGITS}자리까지 입력할 수 있습니다.`),
});

export type DepositFormValues = z.infer<typeof depositFormSchema>;

/** 서버 `DepositRequest` 바디. 금액은 문자열로 보낸다(서버가 BigDecimal 로 받는다). */
export type DepositRequest = DepositFormValues;

/** 서버 `DepositResponse` */
export const depositResponseSchema = z.object({
  txGroupId: z.string(),
  currency: currencyCodeSchema,
  amount: decimalString,
  balance: decimalString,
});

export type DepositResponse = z.infer<typeof depositResponseSchema>;
