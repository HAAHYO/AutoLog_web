import { type PropsWithChildren, type ReactNode, useId } from 'react';

type Props = PropsWithChildren<{
  title: string;
  /** 제목 오른쪽에 둘 요소 (새로고침 버튼 등) */
  actions?: ReactNode;
}>;

export function Card({ title, actions, children }: Props) {
  const titleId = useId();
  return (
    <section className="ui-card" aria-labelledby={titleId}>
      <header className="ui-card__header">
        <h2 id={titleId} className="ui-card__title">
          {title}
        </h2>
        {actions}
      </header>
      {children}
    </section>
  );
}
