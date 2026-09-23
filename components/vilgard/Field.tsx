'use client';

import { forwardRef } from 'react';
import { NativeSelect, NativeSelectProps, NumberInput, NumberInputProps, Textarea, TextareaProps, TextInput, TextInputProps } from '@mantine/core';

export const Field = forwardRef<HTMLInputElement, TextInputProps>(function Field(props, ref) {
  return (
    <TextInput
      ref={ref}
      {...props}
    />
  );
});

export const FieldNumber = forwardRef<HTMLInputElement, NumberInputProps>(function FieldNumber(props, ref) {
  return (
    <NumberInput
      ref={ref}
      {...props}
    />
  );
});

export const FieldSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(function FieldSelect(props, ref) {
  return (
    <NativeSelect
      ref={ref}
      {...props}
    />
  );
});

export const FieldTextarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function FieldTextarea(props, ref) {
  return (
    <Textarea
      ref={ref}
      {...props}
    />
  );
});
