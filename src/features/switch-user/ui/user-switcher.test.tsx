import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { useCurrentUserStore } from '@/shared/api';
import { renderWithProviders } from '@/shared/lib/test';

import { UserSwitcher } from './user-switcher';

beforeEach(() => {
  useCurrentUserStore.setState({ userId: 1 });
});

describe('UserSwitcher', () => {
  it('입력한 ID 로 현재 사용자를 바꾼다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserSwitcher />);

    const input = screen.getByLabelText('사용자 ID');
    await user.clear(input);
    await user.type(input, '2');
    await user.click(screen.getByRole('button', { name: '전환' }));

    expect(useCurrentUserStore.getState().userId).toBe(2);
  });

  it('0 은 받지 않는다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserSwitcher />);

    const input = screen.getByLabelText('사용자 ID');
    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: '전환' }));

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(useCurrentUserStore.getState().userId).toBe(1);
  });
});
