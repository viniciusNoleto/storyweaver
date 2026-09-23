import { forwardRef } from 'react';
import { Icon } from '@iconify/react';
import { Button, type ButtonProps, Tooltip } from '@mantine/core';

type NativeButtonProps = Omit<React.HTMLAttributes<HTMLButtonElement | HTMLAnchorElement>, keyof ButtonProps | 'color' | 'type' | 'onClick'>;

type FormButtonBaseProps = ButtonProps & NativeButtonProps & {
  label?: string;
  tooltip?: string;
  icon?: string;
  leftIcon?: string;
  rightIcon?: string;
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
};

export type FormButtonProps = FormButtonBaseProps & (
  {
    link?: false;
    href?: never;
    target?: never;
    rel?: never;
  } | {
    link: true;
    href: string;
    target?: string;
    rel?: string;
  }
);

export const FormButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, FormButtonProps>(function FormButton({ leftIcon, rightIcon, icon, label, tooltip, link, href, target, rel, children, ...props }, ref) {
  const content = children ?? label ?? (icon ? <Icon icon={icon} /> : null);

  const leftSection = leftIcon ? <Icon icon={leftIcon} /> : props.leftSection;
  const rightSection = rightIcon ? <Icon icon={rightIcon} /> : props.rightSection;

  const button = <Button
    {...props}
    ref={ref as any}
    component={link ? "a" :  undefined}
    href={href}
    target={target}
    rel={rel}
    leftSection={leftSection}
    rightSection={rightSection}
  >
    {content}
  </Button>;

  if (!tooltip) return button;

  return (
    <Tooltip
      label={tooltip}
      withArrow
    >
      {button}
    </Tooltip>
  );
});
