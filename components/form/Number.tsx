import { NumberInput, type NumberInputProps } from '@mantine/core';
import { FormInputPropsOnChange, FormInputPropsOnValidate } from './types';
import { useNotFirstEffect } from '@/utils/hooks';

export type FormNumberInputProps = FormInputPropsOnChange<NumberInputProps, number> & FormInputPropsOnValidate;

export function FormNumberInput({ value, onChange, onValidate, ...props }: FormNumberInputProps) {
  useNotFirstEffect(() => {
    onValidate?.();
  }, [value]);

  return (
    <NumberInput
      {...props}
      value={value}
      onChange={(value) => onChange?.(Number(value) || 0)}
      onBlur={onValidate}
    />
  );
}
