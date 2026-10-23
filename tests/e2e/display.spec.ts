import { card, cardFront, expect, test } from './fixtures';

test('mesa vazia mostra a mensagem de espera', async ({ page, table }) => {
  await page.goto(`/tables/${table.code}/display`);

  await expect(page.getByText('Aguardando a Esperança se erguer sobre Vilgard…')).toBeVisible();
});

test('privacidade: nenhum número de vida chega ao navegador da Exibição', async ({ page, table }) => {
  await table.addCharacter({ name: 'Herói', hp_current: 13, hp_max: 37, extra_hp: 4 });
  await table.addCharacter({ name: 'Segredo', visible: false });

  const snapshot = page.waitForResponse((r) => r.url().includes(`/api/tables/${table.code}?view=display`));

  await page.goto(`/tables/${table.code}/display`);

  const body = await (await snapshot).text();

  for (const forbidden of ['hp_current', 'hp_max', 'extra_hp', '"visible"', 'Segredo']) expect(body).not.toContain(forbidden);

  await expect(page.getByText('Herói')).toBeVisible();
  await expect(page.getByText('Segredo')).toHaveCount(0);

  const html = await page.content();

  for (const leak of ['13/37', '>13<', '>37<', 'hp_current', 'Segredo']) expect(html).not.toContain(leak);
});

test('reage em tempo real: ficha nova, dano (cor + animação), ocultar e derrota', async ({ page, table }) => {
  await page.goto(`/tables/${table.code}/display`);
  await expect(page.getByText('Aguardando a Esperança se erguer sobre Vilgard…')).toBeVisible();

  const orc = await table.addCharacter({ name: 'Orc', type: 'Monstro', hp_max: 20 });
  const front = card(page, orc.id).locator('> div').first();

  await expect(card(page, orc.id).getByText('Orc')).toBeVisible();
  await expect(card(page, orc.id).getByText('Monstro')).toBeVisible();
  await expect(front).toHaveCSS('border-color', 'rgb(39, 174, 96)');

  await table.action(orc.id, 'damage', 15);

  await expect(front).toHaveClass(/fxDamage/);
  await expect(front).toHaveCSS('border-color', 'rgb(217, 127, 29)');

  await table.action(orc.id, 'damage', 5);
  await expect(card(page, orc.id).getByRole('img')).toHaveCount(0);
  await expect(front).toHaveCSS('border-color', 'rgb(192, 57, 43)');

  await table.update(orc.id, { status_effects: ['sangrando'] });
  await expect(card(page, orc.id).getByTitle('Sangrando')).toBeVisible();

  await table.update(orc.id, { visible: false });
  await expect(card(page, orc.id)).toHaveCount(0);
  await expect(page.getByText('Aguardando a Esperança se erguer sobre Vilgard…')).toBeVisible();
});

test('ação feita pela Tela do Mestre anima a carta no telão', async ({ browser, table }) => {
  const caster = await table.addCharacter({ name: 'Clériga' });
  const target = await table.addCharacter({ name: 'Ferido', hp_current: 2, hp_max: 10 });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const master = await context.newPage();
  const display = await context.newPage();

  await display.goto(`/tables/${table.code}/display`);
  await master.goto(`/tables/${table.code}/master`);

  await cardFront(master, caster.id).hover();
  await cardFront(master, caster.id).getByTitle('Realizar cura').click();
  await cardFront(master, target.id).click();
  await master.getByPlaceholder('Quantidade').fill('8');
  await master.getByRole('button', { name: 'Aplicar cura' }).click();

  await expect(card(display, caster.id).locator('[class*="castFxFade"]')).toBeVisible();
  await expect(card(display, target.id).locator('> div').first()).toHaveClass(/fxJumpUp/);
  await expect(card(display, target.id).locator('> div').first()).toHaveCSS('border-color', 'rgb(39, 174, 96)');

  await context.close();
});

test('mana e condições aparecem na Exibição; a carta é só leitura', async ({ page, table }) => {
  const mage = await table.addCharacter({ name: 'Maga', has_mana: true, mana_current: 2, mana_max: 5, status_effects: ['atordoado'] });

  await page.goto(`/tables/${table.code}/display`);

  await expect(card(page, mage.id).locator('.group\\/crystal')).toHaveCount(5);
  await expect(card(page, mage.id).getByTitle('Atordoado')).toBeVisible();
  await expect(page.getByTitle('Mover')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Nova divisão' })).toHaveCount(0);

  // Clicar no cristal da Exibição não muda nada.
  await card(page, mage.id).locator('.group\\/crystal').first().click();
  expect((await table.snapshot()).characters[0].mana_current).toBe(2);

  await table.action(mage.id, 'mana-spend', 2);
  await expect(card(page, mage.id).locator('[class*="shardOut"]').first()).toBeAttached();
});
