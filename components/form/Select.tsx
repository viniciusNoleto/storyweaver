import { NativeSelect, type NativeSelectProps } from '@mantine/core';
import { FormInputPropsOnChange, FormInputPropsOnValidate } from './types';
import { useNotFirstEffect } from '@/utils/hooks';

export type FormSelectProps<T extends string = string> = FormInputPropsOnChange<NativeSelectProps, T> & FormInputPropsOnValidate & {
  data?: { value: T; label: string }[];
};

export function FormSelect<T extends string = string>({ value, onChange, onValidate, data, ...props }: FormSelectProps<T>) {
  useNotFirstEffect(() => {
    onValidate?.();
  }, [value]);

  return (
    <NativeSelect
      {...props}
      value={value}
      data={data}
      onChange={(event) => onChange?.(event.currentTarget.value as T)}
      onBlur={onValidate}
    />
  );
}
