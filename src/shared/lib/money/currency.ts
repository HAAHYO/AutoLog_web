import { z } from 'zod';

/** 서버 `CurrencyCode` 와 같은 순서 · 값 */
export const CURRENCIES = ['KRW', 'USD', 'JPY', 'EUR'] as const;

export const currencyCodeSchema = z.enum(CURRENCIES);

export type CurrencyCode = z.infer<typeof currencyCodeSchema>;

interface CurrencyMeta {
  /** 최종 금액의 소수 자릿수 (서버 `CurrencyCode.scale`) */
  scale: number;
  /** 환율 고시 단위. JPY 는 100엔당 원화 (서버 `CurrencyCode.rateUnit`) */
  rateUnit: number;
  name: string;
  flag: string;
}

export const CURRENCY_META: Record<CurrencyCode, CurrencyMeta> = {
  KRW: { scale: 0, rateUnit: 1, name: '원화', flag: '🇰🇷' },
  USD: { scale: 2, rateUnit: 1, name: '미국 달러', flag: '🇺🇸' },
  JPY: { scale: 0, rateUnit: 100, name: '일본 엔', flag: '🇯🇵' },
  EUR: { scale: 2, rateUnit: 1, name: '유로', flag: '🇪🇺' },
};
