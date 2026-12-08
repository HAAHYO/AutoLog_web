import { type CurrencyCode } from './currency';

/** `"1234567.5"` → `"1,234,567.5"`. 금액 문자열을 number 로 바꾸지 않고 정수부에 쉼표만 넣는다. */
export function groupDigits(value: string): string {
  const negative = value.startsWith('-');
  const [intPart = '0', fracPart] = (negative ? value.slice(1) : value).split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const body = fracPart === undefined ? grouped : `${grouped}.${fracPart}`;
  return negative ? `-${body}` : body;
}

/** `formatAmount('50000', 'KRW')` → `"50,000원"`, `formatAmount('99.37', 'USD')` → `"99.37 USD"` */
export function formatAmount(value: string, currency: CurrencyCode): string {
  return currency === 'KRW' ? `${groupDigits(value)}원` : `${groupDigits(value)} ${currency}`;
}
