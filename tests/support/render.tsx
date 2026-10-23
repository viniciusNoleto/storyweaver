import { render, type RenderOptions } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ICharacterDisplay, ICharacterMaster } from '@/resources/character/models/Character';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
    logger: { log: () => {}, warn: () => {}, error: () => {} },
  });
}

// `env="test"` desliga transições e portais do Mantine, então modais renderizam
// direto no container, de forma síncrona.
export function renderWithProviders(ui: React.ReactElement, { queryClient = createTestQueryClient(), ...options }: RenderOptions & { queryClient?: QueryClient } = {}) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MantineProvider env="test">
          {children}
        </MantineProvider>
      </QueryClientProvider>
    );
  }

  return { queryClient, ...render(ui, { wrapper: Wrapper, ...options }) };
}

// O MantineProvider injeta tags <style> no container; estes helpers as ignoram.
export function rootElement(container: HTMLElement) {
  return container.querySelector<HTMLElement>(':scope > :not(style)');
}

export function renderedNothing(container: HTMLElement) {
  return rootElement(container) === null;
}

export function masterCharacter(overrides: Partial<ICharacterMaster> = {}): ICharacterMaster {
  return {
    id: 1,
    table_id: 1,
    name: 'Aldric',
    image_url: null,
    type: 'PC',
    zone_id: 1,
    status_effects: [],
    created_at: null,
    updated_at: null,
    hp_current: 10,
    hp_max: 10,
    extra_hp: 0,
    visible: true,
    has_mana: false,
    mana_current: 0,
    mana_max: 0,
    ...overrides,
  };
}

export function displayCharacter(overrides: Partial<ICharacterDisplay> = {}): ICharacterDisplay {
  return {
    id: 1,
    table_id: 1,
    name: 'Aldric',
    image_url: null,
    type: 'PC',
    zone_id: 1,
    status_effects: [],
    created_at: null,
    updated_at: null,
    hp_color: '#27ae60',
    is_defeated: false,
    has_mana: false,
    mana_current: 0,
    mana_max: 0,
    ...overrides,
  };
}

export function apiOk<T>(data: T, message = 'ok') {
  return { success: true, message: { 'pt-br': message, 'es-mx': message, 'en-us': message }, data };
}

export function apiError(message: string) {
  return Object.assign(new Error(message), { data: { message: { 'pt-br': message } } });
}
