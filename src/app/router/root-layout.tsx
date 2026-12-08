import './root-layout.css';

import { NavLink, Outlet } from 'react-router';

import { UserSwitcher } from '@/features/switch-user';

const NAV_ITEMS = [
  { to: '/', label: '홈', end: true },
  { to: '/wallet', label: '지갑', end: false },
];

export function RootLayout() {
  return (
    <>
      <header className="app-header">
        <div className="app-header__inner">
          <NavLink to="/" className="app-header__brand">
            AutoLog
          </NavLink>
          <nav aria-label="주 메뉴" className="app-header__nav">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="app-header__link">
                {item.label}
              </NavLink>
            ))}
          </nav>
          <UserSwitcher />
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </>
  );
}
