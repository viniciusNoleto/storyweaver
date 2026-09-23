'use client';

import { Switch as MantineSwitch } from '@mantine/core';

export function Switch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <MantineSwitch
      checked={checked}
      onChange={onChange}
    />
  );
}
