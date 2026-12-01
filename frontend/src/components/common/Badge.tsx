import React from 'react';

export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
}) => {
  const variantStyles: Record<BadgeVariant, string> = {
    primary: 'bg-[#EFF6FF] text-[#173B68] border-[#DBEAFE]',
    secondary: 'bg-slate-100 text-[#172033] border-slate-200',
    success: 'bg-emerald-50 text-[#15803D] border-emerald-200',
    warning: 'bg-[#DBEAFE] text-[#173B68] border-[#BFDBFE]',
    danger: 'bg-red-50 text-[#DC2626] border-red-200',
    info: 'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE]',
    neutral: 'bg-slate-100 text-[#64748B] border-slate-200',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-0.5',
    lg: 'text-sm px-3 py-1',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};
