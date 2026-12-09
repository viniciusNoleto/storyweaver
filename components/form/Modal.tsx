'use client';

import { Modal } from '@mantine/core';
import { cn } from '@/libs/cn';

export interface FormModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  wizard?: boolean;
  contentClassName?: string;
  accentColor?: string;
}

const CONTENT_BASE_CLASS = 'cursor-default! max-w-none! overflow-auto! bg-linear-160/srgb! from-vg-bg3! to-vg-bg2! flex! flex-col!';

const CONTENT_DEFAULT_CLASS = 'max-h-[85dvh]! border! border-[color:var(--modal-accent,--theme(--color-vg-gold-dim))]! rounded-lg! p-3.5! gap-2.5! shadow-[0_0_30px_color-mix(in_srgb,var(--modal-accent,--theme(--color-vg-gold))_30%,transparent),var(--shadow-deep)]!';

const CONTENT_WIZARD_CLASS = 'w-[min(92vw,680px)]! max-h-[88dvh]! border! border-vg-gold-dim! rounded-[10px]! py-6.5! px-7! gap-3! shadow-[0_24px_60px_rgba(0,0,0,.6),0_0_0_1px_rgba(201,162,39,.08)_inset,0_0_40px_rgba(201,162,39,.06)]! animate-[fadeUp_.28s_cubic-bezier(.16,1,.3,1)_both]! relative!';

export function FormModal({
  open,
  onClose,
  children,
  wide = false,
  wizard = false,
  contentClassName = '',
  accentColor,
}: FormModalProps) {
  return (
    <Modal.Root
      opened={open}
      onClose={onClose}
      centered
      size="auto"
      padding={0}
      style={accentColor ? ({ '--modal-accent': accentColor } as React.CSSProperties) : undefined}
    >
      <Modal.Overlay
        className="cursor-pointer"
        color="#060402"
        backgroundOpacity={0.82}
      />

      <Modal.Content
        classNames={{
          content: cn(
            CONTENT_BASE_CLASS,
            wizard ? CONTENT_WIZARD_CLASS : CONTENT_DEFAULT_CLASS,
            !wizard && (wide ? 'w-[min(92vw,420px)]!' : 'w-[min(90vw,340px)]!'),
            contentClassName,
          ),
        }}
      >
        {children}
      </Modal.Content>
    </Modal.Root>
  );
}
