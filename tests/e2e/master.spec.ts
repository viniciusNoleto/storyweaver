import { rm } from 'node:fs/promises';
import path from 'node:path';
import { card, cardBack, cardFront, clickIcon, dialog, expect, flip, frontShortcut, test } from './fixtures';

test.describe('criar personagens', () => {
  test('Personagem: valida o nome, cria com vida cheia e recusa salvar como molde', async ({ page, table }) => {
    await page.goto(`/tables/${table.code}/master`);

    await page.getByRole('button', { name: 'Adicionar' }).click();
    await dialog(page).getByRole('button', { name: /Personagem/ }).click();
    await dialog(page).getByRole('button', { name: /Criar novo/ }).click();

    await expect(page.getByText('Novo Personagem')).toBeVisible();

    await page.getByRole('button', { name: 'Criar' }).click();
    await expect(page.getByText('Informe o nome do personagem.')).toBeVisible();

    await page.getByPlaceholder('Nome do personagem *').fill('Aldric');
    await page.getByLabel('Vida máxima').fill('12');
    await page.getByLabel('Mana máxima').fill('3');
    await page.getByRole('button', { name: 'Criar' }).click();

    await expect(page.getByText('Salvar para reutilização futura?')).toBeVisible();
    await page.getByRole('button', { name: 'Não, obrigado' }).click();
    await expect(page.getByText('Salvar para reutilização futura?')).toHaveCount(0);

    const [aldric] = (await table.snapshot()).characters;

    expect(aldric).toMatchObject({ name: 'Aldric', type: 'PC', hp_current: 12, hp_max: 12, has_mana: true, mana_current: 3, mana_max: 3 });

    await expect(cardFront(page, aldric.id).getByText('Aldric')).toBeVisible();
    await expect(card(page, aldric.id).locator('.group\\/crystal')).toHaveCount(3);
  });

  test('NPC: nome aleatório, oculto por padrão e fora da Exibição', async ({ page, table }) => {
    await page.goto(`/tables/${table.code}/master`);

    await page.getByRole('button', { name: 'Adicionar' }).click();
    await dialog(page).getByRole('button', { name: /NPC/ }).click();
    await dialog(page).getByRole('button', { name: /Criar novo/ }).click();

    await clickIcon(page.getByTitle('Gerar nome aleatório'));
    await page.getByTitle('Nome masculino').click();

    const name = await page.getByPlaceholder('Nome do NPC *').inputValue();

    expect(name).not.toBe('');

    await page.getByRole('button', { name: 'Criar' }).click();
    await page.getByRole('button', { name: 'Não, obrigado' }).click();

    const [npc] = (await table.snapshot()).characters;

    expect(npc).toMatchObject({ name, type: 'NPC', visible: false });
    await expect(cardFront(page, npc.id).getByText('NPC', { exact: true })).toBeVisible();
    expect((await table.snapshot('display')).characters).toHaveLength(0);
  });

  // Regressão: o campo de nome abre focado e vazio. Clicar no botão de nome aleatório
  // tirava o foco dele, o erro de validação aparecia e empurrava o botão para baixo antes
  // do mouseup — o primeiro clique se perdia.
  test('nome aleatório funciona no primeiro clique com o campo vazio', async ({ page, table }) => {
    await page.goto(`/tables/${table.code}/master`);
    await page.getByRole('button', { name: 'Adicionar' }).click();
    await dialog(page).getByRole('button', { name: /NPC/ }).click();
    await dialog(page).getByRole('button', { name: /Criar novo/ }).click();

    await clickIcon(page.getByTitle('Gerar nome aleatório'));
    await expect(page.getByTitle('Nome masculino')).toBeVisible();

    await page.getByTitle('Nome feminino').click();

    await expect(page.getByPlaceholder('Nome do NPC *')).not.toHaveValue('');
    await expect(page.getByPlaceholder('Nome do NPC *')).toBeFocused();
    await expect(page.getByText('Informe o nome do NPC.')).toHaveCount(0);
  });

  test('personagem salvo: salvar o molde e reutilizar numa mesa', async ({ page, table, request }) => {
    const name = `Molde ${Date.now()}`;

    await page.goto(`/tables/${table.code}/master`);

    await page.getByRole('button', { name: 'Adicionar' }).click();
    await dialog(page).getByRole('button', { name: /Personagem/ }).click();
    await dialog(page).getByRole('button', { name: /Criar novo/ }).click();
    await page.getByPlaceholder('Nome do personagem *').fill(name);
    await page.getByLabel('Vida máxima').fill('15');
    await page.getByRole('button', { name: 'Criar' }).click();
    await page.getByRole('button', { name: 'Sim, salvar' }).click();
    await expect(page.getByText('Salvar para reutilização futura?')).toHaveCount(0);

    await page.getByRole('button', { name: 'Adicionar' }).click();
    await dialog(page).getByRole('button', { name: /Personagem/ }).click();
    await dialog(page).getByRole('button', { name: /Usar um personagem salvo/ }).click();

    const row = dialog(page).getByRole('button', { name: new RegExp(name) });

    await expect(row).toContainText('Vida: 15');
    await row.click();
    await expect(page.getByText('Personagens salvos')).toHaveCount(0);

    await expect.poll(async () => (await table.snapshot()).characters.filter((c: { name: string }) => c.name === name)).toHaveLength(2);

    // Limpa o molde global pela própria interface.
    await page.getByRole('button', { name: 'Adicionar' }).click();
    await dialog(page).getByRole('button', { name: /Personagem/ }).click();
    await dialog(page).getByRole('button', { name: /Usar um personagem salvo/ }).click();
    await clickIcon(dialog(page).getByRole('button', { name: new RegExp(name) }).locator('..').getByTitle('Remover dos salvos'));
    await expect(dialog(page).getByText(name)).toHaveCount(0);

    const templates = (await (await request.get('/api/character-templates')).json()).data;

    expect(templates.some((t: { name: string }) => t.name === name)).toBe(false);
  });

  test('envia um retrato pelo formulário', async ({ page, table }) => {
    await page.goto(`/tables/${table.code}/master`);

    await page.getByRole('button', { name: 'Adicionar' }).click();
    await dialog(page).getByRole('button', { name: /Personagem/ }).click();
    await dialog(page).getByRole('button', { name: /Criar novo/ }).click();

    const uploaded = page.waitForResponse('**/api/uploads/characters');

    await page.locator('input[type="file"]').setInputFiles(path.join(process.cwd(), 'public', 'logo.png'));

    const { url } = (await (await uploaded).json()).data;

    try {
      await expect(page.getByRole('img', { name: 'Retrato' })).toHaveAttribute('src', url);

      await page.getByPlaceholder('Nome do personagem *').fill('Com retrato');
      await page.getByRole('button', { name: 'Criar' }).click();
      await page.getByRole('button', { name: 'Não, obrigado' }).click();

      const [character] = (await table.snapshot()).characters;

      expect(character.image_url).toBe(url);
      await expect(cardFront(page, character.id).getByRole('img', { name: 'Com retrato' })).toBeVisible();
    } finally {
      await rm(path.join(process.cwd(), 'public', url), { force: true });
    }
  });
});

test.describe('ações na carta', () => {
  test('o verso mostra os números e os botões aplicam dano, cura, vida extra e mana', async ({ page, table }) => {
    const hero = await table.addCharacter({ name: 'Herói', hp_max: 20, has_mana: true, mana_current: 2, mana_max: 4 });

    await page.goto(`/tables/${table.code}/master`);
    await flip(page, hero.id);

    const back = cardBack(page, hero.id);

    await expect(back.getByText('20/20')).toBeVisible();
    await expect(back.getByText('2/4')).toBeVisible();
    await expect(back.getByText('Nenhuma condição ativa')).toBeVisible();

    await back.getByTitle('Realizar ataque').click();
    await expect(page.getByText('Aplicar dano em Herói')).toBeVisible();
    await page.getByPlaceholder('Quantidade').fill('7');
    await dialog(page).getByRole('button', { name: 'Aplicar dano' }).click();
    await expect(back.getByText('13/20')).toBeVisible();

    await back.getByTitle('Realizar cura').click();
    await page.getByPlaceholder('Quantidade').fill('3');
    await page.getByPlaceholder('Quantidade').press('Enter');
    await expect(back.getByText('16/20')).toBeVisible();

    await back.getByTitle('Aplicar vida extra em').click();
    await page.getByPlaceholder('Quantidade').fill('5');
    await dialog(page).getByRole('button', { name: 'Adicionar' }).click();
    await expect(back.getByText('+5')).toBeVisible();

    await back.getByTitle('Mana').click();
    await expect(page.getByText('Atual: 2/4')).toBeVisible();
    await page.getByPlaceholder('Quantidade').fill('2');
    await dialog(page).getByRole('button', { name: 'Restaurar' }).click();
    await expect(back.getByText('4/4')).toBeVisible();

    // Dano é abatido primeiro da vida extra.
    await back.getByTitle('Realizar ataque').click();
    await page.getByPlaceholder('Quantidade').fill('6');
    await dialog(page).getByRole('button', { name: 'Aplicar dano' }).click();
    await expect(back.getByText('15/20')).toBeVisible();
    await expect(back.getByText('+5')).toHaveCount(0);

    // A carta continua virada; clicar no verso desvira.
    await back.click({ position: { x: 100, y: 200 } });
    await expect(cardFront(page, hero.id)).toHaveClass(/pointer-events-auto/);
  });

  test('erro da API aparece no modal (mana gasta sem quantidade)', async ({ page, table }) => {
    const hero = await table.addCharacter({ name: 'Herói', has_mana: true, mana_current: 1, mana_max: 2 });

    await page.goto(`/tables/${table.code}/master`);
    await flip(page, hero.id);
    await cardBack(page, hero.id).getByTitle('Mana').click();
    await dialog(page).getByRole('button', { name: 'Gastar' }).click();

    await expect(dialog(page).getByText(/valor maior que zero/)).toBeVisible();
  });

  test('clicar nos cristais gasta e restaura mana', async ({ page, table }) => {
    const mage = await table.addCharacter({ name: 'Maga', has_mana: true, mana_current: 3, mana_max: 4 });

    await page.goto(`/tables/${table.code}/master`);

    const crystals = card(page, mage.id).locator('.group\\/crystal');

    await crystals.nth(0).click();
    await expect.poll(async () => (await table.snapshot()).characters[0].mana_current).toBe(0);
    await crystals.nth(3).click();
    await expect.poll(async () => (await table.snapshot()).characters[0].mana_current).toBe(4);
  });

  test('condições: ativar pelo verso aparece como emblema na frente', async ({ page, table }) => {
    const hero = await table.addCharacter({ name: 'Herói' });

    await page.goto(`/tables/${table.code}/master`);
    await flip(page, hero.id);
    await cardBack(page, hero.id).getByTitle('Aplicar efeito em').click();

    await expect(page.getByText('Estados de Herói')).toBeVisible();

    await dialog(page).getByRole('button', { name: 'Envenenado' }).click();
    await dialog(page).getByRole('button', { name: 'Preso' }).click();

    await expect(cardBack(page, hero.id).getByText('Envenenado')).toBeVisible();
    await expect(cardBack(page, hero.id).getByText('Preso')).toBeVisible();

    await dialog(page).getByRole('button', { name: 'Preso' }).click();
    await expect(cardBack(page, hero.id).getByText('Preso')).toHaveCount(0);

    await page.keyboard.press('Escape');
    await cardBack(page, hero.id).click({ position: { x: 100, y: 200 } });

    await expect(cardFront(page, hero.id).getByTitle('Envenenado')).toBeVisible();
  });

  // Regressão: o modal de estados e os cristais calculavam o novo valor a partir das
  // props da carta, que só mudam depois do refetch. Dois cliques antes disso faziam o
  // segundo sobrescrever o primeiro (estados) ou aplicar o delta errado (mana).
  test('cliques rápidos não perdem alterações (estados e cristais de mana)', async ({ page, table }) => {
    const hero = await table.addCharacter({ name: 'Herói', has_mana: true, mana_current: 3, mana_max: 4 });

    await page.goto(`/tables/${table.code}/master`);

    const crystals = card(page, hero.id).locator('.group\\/crystal');

    await crystals.nth(0).click();
    await crystals.nth(3).click();
    await expect.poll(async () => (await table.snapshot()).characters[0].mana_current).toBe(4);

    await flip(page, hero.id);
    await cardBack(page, hero.id).getByTitle('Aplicar efeito em').click();
    await dialog(page).getByRole('button', { name: 'Envenenado' }).click();
    await dialog(page).getByRole('button', { name: 'Preso' }).click();
    await expect.poll(async () => (await table.snapshot()).characters[0].status_effects).toEqual(['envenenado', 'preso']);
  });

  test('mira: atacar outra carta abre o modal do alvo; botão direito cancela', async ({ page, table }) => {
    const attacker = await table.addCharacter({ name: 'Atacante' });
    const target = await table.addCharacter({ name: 'Alvo', hp_max: 10 });

    await page.goto(`/tables/${table.code}/master`);

    await (await frontShortcut(page, attacker.id, 'Realizar ataque')).click();
    await expect(page.locator('.animate-targeting-spin')).toBeVisible();

    await page.mouse.click(10, 10, { button: 'right' });
    await expect(page.locator('.animate-targeting-spin')).toHaveCount(0);

    await (await frontShortcut(page, attacker.id, 'Realizar ataque')).click();
    await cardFront(page, target.id).click();

    await expect(page.getByText('Aplicar dano em Alvo')).toBeVisible();
    await page.getByPlaceholder('Quantidade').fill('4');
    await dialog(page).getByRole('button', { name: 'Aplicar dano' }).click();

    await expect.poll(async () => (await table.snapshot()).characters.find((c: { id: number }) => c.id === target.id).hp_current).toBe(6);

    // Efeito de "lançar" na origem e de recebimento no alvo, via SSE.
    await expect(cardFront(page, attacker.id).locator('[class*="castFxFade"]')).toBeVisible();
    await expect(cardFront(page, target.id)).toHaveClass(/fxDamage/);
  });

  test('mira de estado: escolhe várias condições e confirma de uma vez', async ({ page, table }) => {
    const caster = await table.addCharacter({ name: 'Feiticeira' });
    const target = await table.addCharacter({ name: 'Vítima' });

    await page.goto(`/tables/${table.code}/master`);

    await (await frontShortcut(page, caster.id, 'Aplicar efeito em')).click();
    await cardFront(page, target.id).click();

    await dialog(page).getByRole('button', { name: 'Dormindo' }).click();
    await dialog(page).getByRole('button', { name: 'Enfeitiçado' }).click();

    expect((await table.snapshot()).characters.find((c: { id: number }) => c.id === target.id).status_effects).toEqual([]);

    await dialog(page).getByRole('button', { name: 'Confirmar' }).click();
    await expect(dialog(page)).toHaveCount(0);

    await expect(cardFront(page, target.id).getByTitle('Dormindo')).toBeVisible();
    await expect(cardFront(page, target.id).getByTitle('Enfeitiçado')).toBeVisible();
  });

  test('clicar na própria carta durante a mira cancela', async ({ page, table }) => {
    const healer = await table.addCharacter({ name: 'Clériga' });

    await page.goto(`/tables/${table.code}/master`);

    await (await frontShortcut(page, healer.id, 'Realizar cura')).click();
    await cardFront(page, healer.id).click();

    await expect(page.locator('.animate-targeting-spin')).toHaveCount(0);
    await expect(dialog(page)).toHaveCount(0);
  });
});

test.describe('gerenciar fichas', () => {
  test('editar nome, tipo e números', async ({ page, table }) => {
    const goblin = await table.addCharacter({ name: 'Goblin', hp_max: 8 });

    await page.goto(`/tables/${table.code}/master`);
    await flip(page, goblin.id);
    await clickIcon(cardBack(page, goblin.id).getByTitle('Editar personagem'));

    await expect(page.getByText('Editar Goblin')).toBeVisible();

    await page.getByLabel('Nome').fill('Rei Goblin');
    await page.getByLabel('Tipo').selectOption('Monstro');
    await page.getByLabel('Vida atual').fill('3');
    await page.getByRole('button', { name: 'Salvar' }).click();

    await expect(dialog(page)).toHaveCount(0);
    await expect(cardBack(page, goblin.id).getByText('Rei Goblin')).toBeVisible();
    await expect(cardBack(page, goblin.id).getByText('Monstro')).toBeVisible();
    await expect(cardBack(page, goblin.id).getByText('3/8')).toBeVisible();
  });

  test('ocultar da Exibição e remover com confirmação', async ({ page, table }) => {
    const spy = await table.addCharacter({ name: 'Espião' });

    await page.goto(`/tables/${table.code}/master`);
    await flip(page, spy.id);

    await cardBack(page, spy.id).locator('.mantine-Switch-track').click();
    await expect(cardBack(page, spy.id).getByRole('switch')).not.toBeChecked();
    await expect.poll(async () => (await table.snapshot('display')).characters).toHaveLength(0);

    await cardBack(page, spy.id).getByTitle('Remover').click();
    await expect(page.getByText('Remover personagem?')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(card(page, spy.id)).toBeVisible();

    await cardBack(page, spy.id).getByTitle('Remover').click();
    await page.getByRole('button', { name: 'Remover', exact: true }).click();

    await expect(card(page, spy.id)).toHaveCount(0);
    await expect(page.getByText('Nenhuma ficha aqui')).toBeVisible();
  });

  test('divisões: criar, arrastar fichas entre elas e excluir (fichas migram)', async ({ page, table }) => {
    const hero = await table.addCharacter({ name: 'Herói' });

    await page.goto(`/tables/${table.code}/master`);

    const zones = page.locator('[data-zone-id]');

    await expect(zones).toHaveCount(1);

    // Com uma divisão só, não há lixeira de divisão.
    await expect(zones.first().locator('.absolute.top-2.right-2 button')).toHaveCount(0);

    await page.getByRole('button', { name: 'Nova divisão' }).click();
    await expect(zones).toHaveCount(2);
    await expect(zones.nth(1)).toContainText('Nenhuma ficha aqui');

    // Arrasta pela alça "Mover", que aparece com o mouse sobre a carta.
    await card(page, hero.id).hover();

    const handle = card(page, hero.id).getByTitle('Mover', { exact: true });
    const handleBox = (await handle.boundingBox())!;
    const targetBox = (await zones.nth(1).boundingBox())!;

    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 8 });
    await page.mouse.up();

    await expect(zones.nth(1).locator(`[data-character-id="${hero.id}"]`)).toBeVisible();
    await expect(zones.nth(0)).toContainText('Nenhuma ficha aqui');

    // Exclui a segunda divisão (cancelando antes): a ficha volta para a primeira.
    const secondZoneId = await zones.nth(1).getAttribute('data-zone-id');

    await clickIcon(zones.nth(1).locator('.absolute.top-2.right-2 button'));
    await expect(page.getByText('Excluir divisão?')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(zones).toHaveCount(2);

    await clickIcon(zones.nth(1).locator('.absolute.top-2.right-2 button'));
    await page.getByRole('button', { name: 'Excluir', exact: true }).click();

    await expect(zones).toHaveCount(1);
    await expect(page.locator(`[data-zone-id="${secondZoneId}"]`)).toHaveCount(0);
    await expect(zones.first().locator(`[data-character-id="${hero.id}"]`)).toBeVisible();
  });

  test('o botão "Nova divisão" some no limite de 6', async ({ page, table, request }) => {
    for (let i = 0; i < 5; i++) await request.post(`/api/tables/${table.code}/zones`);

    await page.goto(`/tables/${table.code}/master`);

    await expect(page.locator('[data-zone-id]')).toHaveCount(6);
    await expect(page.getByRole('button', { name: 'Nova divisão' })).toHaveCount(0);
  });

  test('mudanças feitas em outra aba chegam em tempo real', async ({ page, table }) => {
    await page.goto(`/tables/${table.code}/master`);
    await expect(page.getByText('Nenhuma ficha aqui')).toBeVisible();

    const ghost = await table.addCharacter({ name: 'Fantasma' });

    await expect(cardFront(page, ghost.id).getByText('Fantasma')).toBeVisible();

    await table.action(ghost.id, 'heal', 1);
    await expect(cardFront(page, ghost.id)).toHaveClass(/fxJumpUp/);
  });

  test('"Abrir telão" aponta para a Tela de Exibição em nova aba', async ({ page, table }) => {
    await page.goto(`/tables/${table.code}/master`);

    const link = page.getByRole('link', { name: 'Abrir telão' });

    await expect(link).toHaveAttribute('href', `/tables/${table.code}/display`);
    await expect(link).toHaveAttribute('target', '_blank');
  });
});
