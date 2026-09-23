'use client';

import { cn } from '@/libs/cn';

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: React.ReactNode;
};

const ICON_BUTTON_CLASS = 'cursor-pointer border-none bg-transparent p-0.5 text-base text-vg-text-faint transition-colors duration-150 ease-in-out hover:text-vg-gold-light';

export function IconButton({ icon, className = '', ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      className={cn(ICON_BUTTON_CLASS, className)}
      {...rest}
    >
      {icon}
    </button>
  );
}
