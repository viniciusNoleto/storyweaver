import { clickIcon, expect, test } from './fixtures';

test('home leva para a lista de mesas', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Storyweaver');
  await expect(page.getByRole('heading', { name: 'Contos e Cantos de Vilgard' })).toBeVisible();

  await page.getByRole('link', { name: 'Iniciar' }).click();

  await expect(page).toHaveURL('/tables');
  await expect(page.getByText('Suas Mesas')).toBeVisible();
});

test('cria uma mesa com nome e abre a Tela do Mestre', async ({ page, request }) => {
  const name = `Mesa ${Date.now()}`;

  await page.goto('/tables');
  await page.getByRole('button', { name: 'Nova mesa' }).click();
  await page.getByPlaceholder('Nome da mesa').fill(name);

  const created = page.waitForResponse((r) => r.url().endsWith('/api/tables') && r.request().method() === 'POST');

  await page.getByRole('button', { name: 'Criar mesa' }).click();

  const { code } = (await (await created).json()).data;
  const tableCard = page.locator('div.animate-fade-up').filter({ has: page.getByRole('heading', { name }) });

  await expect(tableCard).toBeVisible();
  await expect(tableCard.getByText(code)).toBeVisible();
  await expect(page.getByPlaceholder('Nome da mesa')).toHaveCount(0);

  await expect(tableCard.getByRole('link', { name: 'Exibir' })).toHaveAttribute('href', `/tables/${code}/display`);
  await expect(tableCard.getByRole('link', { name: 'Exibir' })).toHaveAttribute('target', '_blank');

  await tableCard.getByRole('link', { name: 'Mestrar' }).click();

  await expect(page).toHaveURL(`/tables/${code}/master`);
  await expect(page.getByText(name)).toBeVisible();
  await expect(page.getByText('Nenhuma ficha aqui')).toBeVisible();

  await page.getByRole('link').first().click();

  await expect(page).toHaveURL('/tables');

  await request.delete(`/api/tables/${code}`);
});

test('mesa sem nome aparece como "Mesa sem nome"; o formulário fecha pelo ✕', async ({ page, request }) => {
  await page.goto('/tables');
  await page.getByRole('button', { name: 'Nova mesa' }).click();
  await page.getByRole('button', { name: 'Nova mesa' }).click();

  await expect(page.getByPlaceholder('Nome da mesa')).toHaveCount(0);

  await page.getByRole('button', { name: 'Nova mesa' }).click();

  const before = await page.getByRole('heading', { name: 'Mesa sem nome' }).count();
  const created = page.waitForResponse((r) => r.url().endsWith('/api/tables') && r.request().method() === 'POST');

  await page.getByRole('button', { name: 'Criar mesa' }).click();

  const { data } = await (await created).json();

  await expect(page.getByRole('heading', { name: 'Mesa sem nome' })).toHaveCount(before + 1);

  await page.getByRole('button', { name: 'Nova mesa' }).click();
  await page.locator('form').getByRole('button').first().click();

  await expect(page.getByPlaceholder('Nome da mesa')).toHaveCount(0);

  await request.delete(`/api/tables/${data.code}`);
});

test('excluir mesa pede confirmação; cancelar mantém', async ({ page, table, request }) => {
  const name = (await table.snapshot()).table.name;

  await page.goto('/tables');

  const tableCard = page.locator('div.animate-fade-up').filter({ has: page.getByRole('heading', { name }) });

  await clickIcon(tableCard.getByTitle('Excluir mesa'));
  await expect(page.getByText(`Excluir ${name}?`)).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await expect(tableCard).toBeVisible();

  await clickIcon(tableCard.getByTitle('Excluir mesa'));
  await page.getByRole('button', { name: 'Excluir', exact: true }).click();

  await expect(page.getByRole('heading', { name })).toHaveCount(0);
  expect((await request.get(`/api/tables/${table.code}`)).status()).toBe(404);
});

test('código de mesa inválido mostra erro nas duas telas', async ({ page }) => {
  await page.goto('/tables/NOPE00/master');
  await expect(page.getByText('Não foi possível carregar esta mesa. Verifique o código e tente novamente.')).toBeVisible();

  await page.goto('/tables/NOPE00/display');
  await expect(page.getByText('Não foi possível carregar esta mesa. Verifique o código e tente novamente.')).toBeVisible();
});
