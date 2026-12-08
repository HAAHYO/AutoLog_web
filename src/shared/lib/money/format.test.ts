import { describe, expect, it } from 'vitest';

import { formatAmount, groupDigits } from './format';

describe('groupDigits', () => {
  it.each([
    ['0', '0'],
    ['999', '999'],
    ['1000', '1,000'],
    ['1234567.5', '1,234,567.5'],
    ['-863500', '-863,500'],
    // number 로 바꾸면 자릿수가 깨지는 큰 값도 그대로 둔다.
    ['999999999999999', '999,999,999,999,999'],
    ['1373.62500000', '1,373.62500000'],
  ])('%s → %s', (input, expected) => {
    expect(groupDigits(input)).toBe(expected);
  });
});

describe('formatAmount', () => {
  it('원화는 "원"을, 외화는 통화 코드를 붙인다', () => {
    expect(formatAmount('50000', 'KRW')).toBe('50,000원');
    expect(formatAmount('1099.37', 'USD')).toBe('1,099.37 USD');
  });
});
