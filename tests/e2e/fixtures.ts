import { test as base, expect, type APIRequestContext, type Locator, type Page } from '@playwright/test';

type CharacterBody = {
  name: string;
  type?: 'PC' | 'NPC' | 'Monstro';
  hp_current?: number;
  hp_max?: number;
  extra_hp?: number;
  visible?: boolean;
  has_mana?: boolean;
  mana_current?: number;
  mana_max?: number;
  status_effects?: string[];
};

export type Character = { id: number; zone_id: number } & Required<Pick<CharacterBody, 'name'>>;

// API direta para montar o cenário — o que está sendo testado é a interface, não a criação.
export class TableApi {
  constructor(private request: APIRequestContext, public code: string) {}

  async addCharacter(body: CharacterBody): Promise<Character> {
    const response = await this.request.post(`/api/tables/${this.code}/characters`, { data: { hp_current: body.hp_max ?? 10, hp_max: 10, ...body } });

    expect(response.status()).toBe(201);

    return (await response.json()).data;
  }

  async action(characterId: number, type: string, amount: number) {
    const response = await this.request.post(`/api/tables/${this.code}/characters/${characterId}/actions`, { data: { type, amount } });

    expect(response.ok()).toBe(true);
  }

  async update(characterId: number, data: Record<string, unknown>) {
    expect((await this.request.patch(`/api/tables/${this.code}/characters/${characterId}`, { data })).ok()).toBe(true);
  }

  async snapshot(view?: 'display') {
    return (await (await this.request.get(`/api/tables/${this.code}${view ? '?view=display' : ''}`)).json()).data;
  }
}

export const test = base.extend<{ table: TableApi }>({
  // Sem keep-alive: o Node fecha sockets ociosos após 5s e o cliente às vezes reusa um
  // socket que acabou de ser fechado (ECONNRESET intermitente).
  request: async ({ playwright, baseURL }, provide) => {
    const context = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Connection: 'close' } });

    await provide(context);
    await context.dispose();
  },

  table: async ({ request, page }, provide, testInfo) => {
    const response = await request.post('/api/tables', { data: { name: `E2E ${testInfo.title}`.slice(0, 100) } });
    const { code } = (await response.json()).data;

    await provide(new TableApi(request, code));

    // Fecha a página antes de apagar a mesa, senão o SSE dispara um refetch que dá 404.
    await page.close();
    await request.delete(`/api/tables/${code}`);
  },
});

export { expect };

export function card(page: Page, characterId: number) {
  return page.locator(`[data-character-id="${characterId}"]`).first();
}

export function cardFront(page: Page, characterId: number) {
  return card(page, characterId).locator('div.group\\/front');
}

export function cardBack(page: Page, characterId: number) {
  return card(page, characterId).locator('div.backface-hidden').nth(1);
}

export async function flip(page: Page, characterId: number) {
  await cardFront(page, characterId).click({ position: { x: 110, y: 120 } });
  await expect(cardBack(page, characterId)).toHaveClass(/pointer-events-auto/);
}

// Os atalhos da frente só ficam clicáveis com o mouse sobre a carta (group-hover).
export async function frontShortcut(page: Page, characterId: number, title: string): Promise<Locator> {
  await cardFront(page, characterId).hover();

  return cardFront(page, characterId).getByTitle(title);
}

export function dialog(page: Page) {
  return page.getByRole('dialog');
}

// O `@iconify/react` baixa o SVG da API do Iconify em runtime; até lá um botão só com
// ícone (sem tamanho fixo) mede ~4px e o clique cai fora dele. Espera o ícone carregar.
export async function clickIcon(button: Locator) {
  await expect(button.locator('svg').first()).toBeVisible();
  await button.click();
}
