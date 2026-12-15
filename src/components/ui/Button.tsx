import React, { type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { translateReactNode } from '@/utils/translateNode';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className = '',
  disabled,
  type = 'button',
  ...props
}) => {
  const { t } = useTranslation();

  const base =
    'inline-flex items-center justify-center text-center font-medium leading-snug rounded-xl transition-all active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:ring-accent disabled:opacity-50 disabled:cursor-not-allowed';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-accent text-accent-ink font-semibold shadow-sm hover:bg-accent-hover',
    secondary: 'bg-subtle text-ink hover:bg-line',
    outline: 'border border-line bg-surface text-ink hover:bg-elevated hover:border-line-strong',
    danger: 'bg-rose-600 text-white shadow-sm shadow-rose-600/15 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500',
    ghost: 'text-secondary hover:bg-subtle hover:text-ink',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[36px] md:min-h-0 px-3 py-1.5 text-xs gap-1.5',
    md: 'min-h-[40px] px-4 py-2.5 text-sm gap-2',
    lg: 'min-h-[44px] px-5 py-3 text-sm gap-2',
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
      {translateReactNode(children, t)}
    </button>
  );
};
