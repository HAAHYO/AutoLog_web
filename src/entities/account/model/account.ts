import { z } from 'zod';

import { currencyCodeSchema, decimalString } from '@/shared/lib/money';

/** 서버 `AccountResponse`. 잔액은 통화 자릿수에 맞춘 문자열 (`"863500"`, `"99.37"`) */
export const accountSchema = z.object({
  accountId: z.number().int(),
  currency: currencyCodeSchema,
  balance: decimalString,
});

/** 서버 `AccountListResponse` */
export const accountListSchema = z.object({ accounts: z.array(accountSchema) });

export type Account = z.infer<typeof accountSchema>;
