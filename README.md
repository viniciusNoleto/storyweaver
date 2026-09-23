<p align="center">
  <img src="public/logo.png" alt="Storyweaver" width="140" />
</p>

<h1 align="center">Storyweaver</h1>

<p align="center">
  <strong>Gerenciador de mesa de RPG com duas telas: o Mestre vê tudo, os jogadores veem só o que precisam.</strong>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs" />
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white" />
  <img alt="Drizzle ORM" src="https://img.shields.io/badge/Drizzle-ORM-c5f74f" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white" />
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-c9a227" />
</p>

---

## O problema

Em uma sessão de RPG presencial, o Mestre precisa acompanhar vida, mana e condições de todos os personagens e monstros — mas mostrar esses números para os jogadores quebra a imersão. Ninguém deveria saber que o dragão está com exatamente 12 de vida.

**Storyweaver** resolve isso com uma ideia simples: **uma única mesa, duas visões**.

| 🎲 Tela do Mestre | 📺 Tela de Exibição |
|---|---|
| Aberta no notebook do Mestre | Aberta num telão/TV que todos veem |
| Números reais de vida, vida extra e mana | **Nenhum número de vida** — só a cor da moldura (verde → amarelo → vermelho) |
| Cria, edita, move e esconde personagens | Somente leitura |
| Aplica dano, cura e condições | Vê as animações acontecendo em tempo real |
| Vê personagens ocultos | Personagens ocultos simplesmente não existem |

Quando o Mestre aplica 8 de dano no goblin, a carta dele **treme e pisca em vermelho no telão** e a moldura muda de cor suavemente — mas o número nunca sai do computador do Mestre.

## Funcionalidades

- **Mesas** — crie quantas quiser; cada uma tem um código curto e dois links (Mestre e Exibição).
- **Cartas de personagem** — PCs, NPCs e Monstros como cartas com retrato, frente e verso (vira com um clique na Tela do Mestre).
- **Vida com anel de cor** — a cor é interpolada linearmente em RGB entre vermelho, amarelo e verde, então a Exibição transmite *"está mal"* sem revelar *"quanto"*.
- **Vida extra** — um escudo separado da vida normal; o dano é abatido dele primeiro.
- **Mana em cristais** — cristais azuis que se estilhaçam ao gastar e brilham ao restaurar.
- **6 condições animadas** — atordoado, envenenado, preso, sangrando, dormindo e enfeitiçado, cada uma com ícone e efeito visual próprios na carta.
- **Ações com mira** — o Mestre clica em "dano" numa carta e aponta para o alvo; a carta de origem e a de destino animam nas duas telas.
- **Divisões do tabuleiro** — até 6 colunas de mesmo tamanho (ex.: "grupo", "inimigos", "reforços"), com arrastar e soltar entre elas.
- **Personagens salvos** — salve um personagem como modelo e reutilize em outras mesas.
- **Upload de retrato** — imagens salvas em disco, servidas estaticamente.
- **Tempo real** — tudo que o Mestre faz aparece instantaneamente no telão via Server-Sent Events.

## Como funciona

1. Na página inicial, clique em **Iniciar** e crie uma **Mesa**.
2. Abra o link **Mestrar** (`/tables/[code]/master`) no seu computador.
3. Abra o link **Visualizar** (`/tables/[code]/display`) no telão, TV ou projetor.
4. Adicione personagens, organize-os nas divisões e conduza a sessão — o telão acompanha sozinho.

## Arquitetura

```mermaid
flowchart LR
    subgraph Mestre["Tela do Mestre (notebook)"]
        MUI[CharacterCard<br/>TableBoard<br/>ActionModals]
    end

    subgraph Exibicao["Tela de Exibição (telão)"]
        DUI[DisplayCard<br/>TableBoard só leitura]
    end

    subgraph Server["Next.js Route Handlers"]
        SNAP["GET /api/tables/[code]<br/>snapshot único"]
        MUT["POST/PATCH/DELETE<br/>characters · zones · actions"]
        SSE["GET /api/tables/[code]/stream<br/>Server-Sent Events"]
        RT[(libs/realtime.ts<br/>pub/sub em memória)]
    end

    DB[(PostgreSQL<br/>Drizzle ORM)]

    MUI -- mutações --> MUT
    MUT --> DB
    MUT -- publish --> RT
    RT -- evento --> SSE
    SSE -- "state-changed /<br/>character-action" --> MUI
    SSE -- "state-changed /<br/>character-action" --> DUI
    MUI -- refetch --> SNAP
    DUI -- "refetch ?view=display" --> SNAP
    SNAP --> DB
```

### Decisões principais

**Uma única rota de snapshot, dois formatos.** `GET /api/tables/[code]` é a única fonte de verdade do estado da mesa. Com `?view=display`, ela monta a resposta campo a campo **omitindo** `hp_current`, `hp_max` e `extra_hp`, remove personagens ocultos e envia apenas dados derivados: `hp_color` (calculado no servidor) e `is_defeated`. A privacidade é garantida no servidor — o número nunca chega ao navegador do telão, nem em atributos ocultos do DOM.

**Tempo real com SSE, não WebSocket.** O fluxo é unidirecional (servidor → telas), então Server-Sent Events bastam. Cada mesa tem um canal `table:{code}` num pub/sub em memória. Toda mutação publica um evento:
- `state-changed` → "algo mudou, refaça o fetch do snapshot";
- `character-action` → carrega apenas `character_id`, `action` e `source_character_id`, o suficiente para disparar a animação certa na carta certa. **Nenhum número de jogo trafega pelo canal**, já que ele é público.

O hook `useTableStream` encapsula a conexão SSE + TanStack Query; as páginas só consomem `data`.

**Cor da vida em uma única função.** `resources/character/models/HealthColor.ts` implementa a fórmula:

```
percent = clamp((hp_current + extra_hp) / (hp_max + extra_hp) × 100, 0, 100)
0–50%   → lerp(VERMELHO, AMARELO)
50–100% → lerp(AMARELO, VERDE)
```

A interpolação é feita componente a componente em RGB (não em HSL, que passaria por tons acinzentados no meio). Nenhum componente reimplementa essa lógica.

**Organização por recurso.** O código de domínio vive em `resources/{recurso}/` com subpastas fixas (`models`, `enums`, `services`, `components`, `hooks`), e cada serviço corresponde a exatamente um endpoint. As convenções do projeto estão documentadas em [`.claude/rules/`](.claude/rules) — usadas tanto por humanos quanto pelos agentes de IA que ajudaram a construir o projeto.

### Estrutura de pastas

```
app/
├── api/tables/                 # Route Handlers: mesas, personagens, divisões, ações, SSE
├── api/character-templates/    # Personagens salvos (modelos reutilizáveis)
├── api/uploads/characters/     # Upload de retratos
└── tables/
    ├── page.tsx                # Lista de mesas
    └── [code]/
        ├── master/page.tsx     # Tela do Mestre
        └── display/page.tsx    # Tela de Exibição
db/
├── schema/                     # Tabelas Drizzle (tables, table_zones, characters, character_templates)
└── migrations/
libs/
├── realtime.ts                 # Pub/sub em memória por canal
├── db.ts                       # Conexão Drizzle + pg
└── mantine-theme.ts            # Tema escuro "Vilgard"
resources/
├── table/                      # models, services, hooks/useTableStream
└── character/                  # models (HealthColor), enums, services, components (cartas, efeitos, tabuleiro)
components/                     # Primitivas de UI e formulário
```

### Modelo de dados

| Tabela | Papel |
|---|---|
| `tables` | A mesa: `code` público, `name`, `status` |
| `table_zones` | Divisões do tabuleiro, ordenadas por `position` (1 a 6 por mesa) |
| `characters` | Personagens da mesa: tipo (PC/NPC/Monstro), divisão, vida, vida extra, mana, condições, visibilidade |
| `character_templates` | Personagens salvos, globais, reutilizáveis entre mesas |

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, Route Handlers) + React 19 |
| Linguagem | TypeScript |
| Banco de dados | PostgreSQL 16 + Drizzle ORM |
| Estado do servidor | TanStack Query |
| Tempo real | Server-Sent Events |
| UI | Mantine 9 (tema customizado) + Tailwind CSS 4 |
| Animações | Motion + keyframes CSS |
| Ícones | Iconify |
| Infra local | Docker Compose + Makefile |

## Rodando localmente

**Pré-requisitos:** Docker e Docker Compose.

```bash
git clone https://github.com/viniciusNoleto/storyweaver.git
cd storyweaver

cp .env.example .env
make install up=1          # builda e sobe o app + PostgreSQL

make exec c="npm install"  # instala as dependências dentro do container
make exec c="npm run db:migrate"
```

Acesse **http://localhost:3002** (porta definida por `APP_PORT` no `.env`).

<details>
<summary>Sem Docker para o app</summary>

Suba só o banco com `docker compose -f docker-compose.local.yml up -d storyweaver-postgres` e rode o Next.js localmente:

```bash
npm install
POSTGRES_HOST=localhost POSTGRES_PORT=5434 npm run db:migrate
POSTGRES_HOST=localhost POSTGRES_PORT=5434 npm run dev
```
</details>

### Comandos úteis

| Comando | O que faz |
|---|---|
| `make up` / `make down` | Sobe / derruba os containers |
| `make watch` | Sobe com logs no terminal |
| `make logs` | Acompanha os logs do app |
| `make lint` | Roda o ESLint dentro do container |
| `npm run db:generate` | Gera uma migration a partir do schema |
| `npm run db:studio` | Abre o Drizzle Studio |

## Licença

Distribuído sob a licença **MIT** — você pode usar, copiar, modificar e distribuir este projeto como quiser, inclusive comercialmente, **desde que mantenha o crédito ao autor**. Veja [LICENSE](LICENSE).

## Autor

Feito por **Vinícius Nolêto** — [GitHub](https://github.com/viniciusNoleto)
