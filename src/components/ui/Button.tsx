import React, { type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { translateReactNode } from '@/utils/translateNode';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  pill?: boolean;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  pill = false,
  isLoading = false,
  className = '',
  disabled,
  type = 'button',
  ...props
}) => {
  const { t } = useTranslation();

  const base =
    `inline-flex items-center justify-center text-center font-semibold leading-snug ${pill ? 'rounded-full' : 'rounded-lg'} transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:ring-accent disabled:opacity-50 disabled:cursor-not-allowed`;

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-accent text-accent-ink hover:bg-accent-hover',
    secondary: 'bg-cancel-bg text-white hover:opacity-90 border border-transparent',
    outline: 'border border-line bg-surface text-ink hover:bg-elevated hover:border-line-strong',
    danger: 'bg-danger text-white hover:opacity-90',
    ghost: 'text-secondary hover:bg-subtle hover:text-ink',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[34px] px-3 py-1.5 text-[13px] gap-1.5',
    md: 'min-h-[38px] px-4 py-2 text-sm gap-2',
    lg: 'min-h-[42px] px-5 py-2.5 text-sm gap-2',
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
