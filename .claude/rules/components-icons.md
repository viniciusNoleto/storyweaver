# Ícones — sempre `@iconify/react`

## Regra geral

Este projeto usa **uma única** biblioteca de ícones: `@iconify/react`. Nunca instale nem importe outra lib de ícones (`@phosphor-icons/react`, `lucide-react`, `react-icons`, `@heroicons/react`, `@tabler/icons-react`, etc.) — mesmo que já exista como dependência do `package.json` por engano, não use.

A forma correta de uso:

```tsx
import { Icon } from '@iconify/react';

<Icon icon="mingcute:archive-line" />
```

- `icon` é uma string `"conjunto:nome"` — nunca um componente importado por nome (`import { Trash2 } from '...'`).
- Ordem de preferência de conjunto deste projeto: **1) `mingcute`, 2) `boxicons` (`bx:`), 3) `lucide`** — nessa ordem, use o primeiro conjunto que tiver o ícone desejado. `mingcute` é o conjunto principal (variante `-line`, ex: `mingcute:check-line`, `mingcute:arrow-left-line`); `boxicons` cobre alguns ícones que `mingcute` não tem (ex: `bx:trash-alt`, `bx:shield-plus`, `bx:crown`); `lucide` só continua em uso onde nenhum dos dois anteriores tem um ícone equivalente (ex: `lucide:shield-check`, `lucide:radiation`, `lucide:scroll-text`, `lucide:plus`/`lucide:minus` — este último par ficou em `lucide` porque `minus` sozinho não existe em `mingcute`/`boxicons`, e trocar só o `plus` quebraria a consistência visual do par incrementar/decrementar). Ao adicionar um ícone novo, siga essa mesma ordem de busca antes de cair em `lucide`.
- O componente `Icon` não precisa de nenhuma instalação de conjunto local — ele busca o SVG do ícone em runtime pela API do Iconify a partir do nome passado.

## Descobrindo o nome certo do ícone

Antes de usar um nome "no chute", confirme que ele existe via busca na API pública do Iconify — tente `mingcute` primeiro, depois `boxicons` (`bx`), só por último `lucide`:

```bash
curl -s "https://api.iconify.design/search?query=trash&prefix=mingcute&limit=10"
curl -s "https://api.iconify.design/search?query=trash&prefix=bx&limit=10"
curl -s "https://api.iconify.design/search?query=trash&prefix=lucide&limit=10"
```

O campo `icons` da resposta lista os nomes válidos (ex: `bx:trash-alt`). Use exatamente esse nome, incluindo o prefixo do conjunto.

## Tamanho e cor

Sem `width`/`height`, o `Icon` renderiza em `1em` (acompanha `font-size` do elemento pai) e herda `color` via `currentColor` — igual a um ícone de fonte. Isso já é suficiente na maioria dos casos: basta estilizar o elemento pai (ou o próprio `Icon`) com classes Tailwind de cor/tamanho (ex: `text-vg-gold text-[15px]`).

Quando o tamanho precisa ser explícito (não depende de `font-size` herdado), passe `width`/`height` em pixels — nunca `size` (prop do Phosphor, não existe no `@iconify/react`):

```tsx
<Icon
  icon="mingcute:monitor-line"
  width={46}
  height={46}
/>
```

Para cor fixa fora da cascata de `color` herdada, prefira uma classe Tailwind de cor (`styling-tailwind.md`) — ex: `className="text-vg-gold"` — em vez de `style={{ color: ... }}`.

## Ícones com estado/peso variável

`@iconify/react` não tem conceito de "peso" (`weight="bold"`/`"fill"` do Phosphor) — cada ícone do conjunto `lucide` tem um único traçado. Ao converter, ignore a prop `weight`; não há equivalente para replicar.
