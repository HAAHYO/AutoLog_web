import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { useCurrentUserStore } from '@/shared/api';
import { renderWithProviders, server } from '@/shared/lib/test';

import { DepositForm } from './deposit-form';

const DEPOSITS = 'http://localhost:8080/api/v1/accounts/deposits';

interface Captured {
  idempotencyKey: string | null;
  userId: string | null;
  body: unknown;
}

/** 요청마다 헤더 · 바디를 기록하고, responses 를 순서대로 돌려준다. */
function mockDeposits(...responses: (() => Response)[]) {
  const captured: Captured[] = [];
  server.use(
    http.post(DEPOSITS, async ({ request }) => {
      captured.push({
        idempotencyKey: request.headers.get('Idempotency-Key'),
        userId: request.headers.get('X-User-Id'),
        body: await request.json(),
      });
      const respond = responses[Math.min(captured.length, responses.length) - 1];
      return respond!();
    }),
  );
  return captured;
}

const success = () =>
  HttpResponse.json(
    { txGroupId: 'tx-1', currency: 'KRW', amount: '50000', balance: '150000' },
    { status: 201 },
  );

const rejected = (code: string) => () =>
  HttpResponse.json({ code, message: '거절', errors: [] }, { status: 422 });

beforeEach(() => {
  useCurrentUserStore.setState({ userId: 7 });
});

describe('DepositForm', () => {
  it('금액을 문자열로 보내고 결과를 보여 준다', async () => {
    const user = userEvent.setup();
    const captured = mockDeposits(success);
    renderWithProviders(<DepositForm />);

    await user.type(screen.getByLabelText('충전할 금액'), '50000');
    expect(screen.getByLabelText('충전할 금액')).toHaveValue('50,000');
    await user.click(screen.getByRole('button', { name: '원화 충전' }));

    expect(await screen.findByText('충전했습니다')).toBeInTheDocument();
    expect(screen.getByText('150,000원')).toBeInTheDocument();
    expect(screen.getByLabelText('충전할 금액')).toHaveValue('');
    expect(captured).toEqual([
      {
        idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/),
        userId: '7',
        body: { amount: '50000' },
      },
    ]);
  });

  it('빠른 입력 버튼은 금액을 더한다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DepositForm />);

    await user.click(screen.getByRole('button', { name: '+10만' }));
    await user.click(screen.getByRole('button', { name: '+1만' }));

    expect(screen.getByLabelText('충전할 금액')).toHaveValue('110,000');
  });

  it('금액이 비어 있으면 요청하지 않는다', async () => {
    const user = userEvent.setup();
    const captured = mockDeposits(success);
    renderWithProviders(<DepositForm />);

    await user.click(screen.getByRole('button', { name: '원화 충전' }));

    expect(await screen.findByText('충전할 금액을 입력해 주세요.')).toBeInTheDocument();
    expect(captured).toHaveLength(0);
  });

  it('응답을 못 받으면 같은 Idempotency-Key 로 다시 보낸다', async () => {
    const user = userEvent.setup();
    const captured = mockDeposits(() => HttpResponse.error(), success);
    renderWithProviders(<DepositForm />);

    await user.type(screen.getByLabelText('충전할 금액'), '50000');
    await user.click(screen.getByRole('button', { name: '원화 충전' }));
    await user.click(await screen.findByRole('button', { name: '같은 요청으로 다시 시도' }));

    expect(await screen.findByText('충전했습니다')).toBeInTheDocument();
    expect(captured).toHaveLength(2);
    expect(captured[1]!.idempotencyKey).toBe(captured[0]!.idempotencyKey);
  });

  it('응답을 못 받은 뒤 금액을 바꾸면 새 키를 쓴다', async () => {
    const user = userEvent.setup();
    const captured = mockDeposits(() => HttpResponse.error(), success);
    renderWithProviders(<DepositForm />);

    const input = screen.getByLabelText('충전할 금액');
    await user.type(input, '50000');
    await user.click(screen.getByRole('button', { name: '원화 충전' }));
    await screen.findByRole('button', { name: '같은 요청으로 다시 시도' });
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: '원화 충전' }));

    await screen.findByText('충전했습니다');
    expect(captured[1]!.body).toEqual({ amount: '500000' });
    expect(captured[1]!.idempotencyKey).not.toBe(captured[0]!.idempotencyKey);
  });

  it('서버가 거절하면(A005) 안내를 보여 주고 다음 요청은 새 키를 쓴다', async () => {
    const user = userEvent.setup();
    const captured = mockDeposits(rejected('A005'), success);
    renderWithProviders(<DepositForm />);

    await user.type(screen.getByLabelText('충전할 금액'), '50000');
    await user.click(screen.getByRole('button', { name: '원화 충전' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A005');
    expect(screen.getByText('계좌 잔액 한도를 넘습니다. 금액을 줄여 주세요.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '원화 충전' }));
    await screen.findByText('충전했습니다');
    expect(captured[1]!.idempotencyKey).not.toBe(captured[0]!.idempotencyKey);
  });
});
