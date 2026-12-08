import { type ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
  block?: boolean;
};

export function Button({
  variant = 'primary',
  block = false,
  type = 'button',
  className,
  ...props
}: Props) {
  const classes = ['ui-button', `ui-button--${variant}`, block && 'ui-button--block', className]
    .filter(Boolean)
    .join(' ');
  return <button type={type} className={classes} {...props} />;
}
