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
  <img alt="Vitest" src="https://img.shields.io/badge/Vitest-3-6e9f18?logo=vitest&logoColor=white" />
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-E2E-2ead33?logo=playwright&logoColor=white" />
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-c9a227" />
</p>

---

## O problema

Em uma sessão de RPG presencial, o Mestre precisa acompanhar vida, mana e condições de todos os personagens e monstros — mas mostrar esses números para os jogadores quebra a imersão. Ninguém deveria saber que o dragão está com exatamente 12 de vida.

**Storyweaver** resolve isso com uma ideia simples: **uma única mesa, duas telas**.

| 🎲 Tela do Mestre | 📺 Tela de Exibição |
|---|---|
| Aberta no notebook do Mestre | Aberta num telão, TV ou projetor que todos veem |
| Números reais de vida, vida extra e mana | **Nenhum número de vida** — só a cor da moldura (verde → amarelo → vermelho) |
| Cria, edita, move, esconde e remove personagens | Somente leitura |
| Aplica dano, cura, vida extra, mana e condições | Vê as animações acontecendo em tempo real |
| Vê personagens ocultos | Personagens ocultos simplesmente não existem |

Quando o Mestre aplica 8 de dano no goblin, a carta dele **treme e pisca em vermelho no telão** e a moldura muda de cor — mas o número nunca sai do computador do Mestre.

## Funcionalidades

### Mesas e tabuleiro
- **Mesas** — crie quantas quiser, com ou sem nome. Cada uma tem um código curto de 6 caracteres e dois links: **Mestrar** e **Exibir**.
- **Divisões** — o tabuleiro é dividido em colunas de mesmo tamanho (ex.: "grupo", "inimigos", "reforços"). Toda mesa começa com 1 e aceita até 6. Ao excluir uma divisão, as fichas dela passam para a vizinha.
- **Arrastar e soltar** — mova fichas entre divisões pela alça que aparece ao passar o mouse, ou segurando a própria carta.

### Personagens
- **Cartas** — PCs, NPCs e Monstros aparecem como cartas com retrato. Na Tela do Mestre a carta vira com um clique: a frente mostra o retrato; o verso, os números e todos os controles.
- **Criação rápida** — Personagem (nome, retrato, vida e mana) ou NPC (nome, retrato, vida e se aparece no telão). O NPC tem um gerador de nomes de fantasia, masculinos ou femininos.
- **Personagens salvos** — depois de criar, salve o personagem como molde e adicione-o de novo em qualquer mesa, sempre com vida e mana cheias.
- **Edição** — nome, tipo, retrato, vida e mana atuais e máximas.
- **Visibilidade** — esconda uma ficha do telão (ex.: antes de revelar um inimigo). NPCs já nascem ocultos.
- **Retratos** — envio de PNG, JPG, WEBP ou GIF de até 5 MB, salvos em disco e servidos estaticamente.

### Vida, mana e condições
- **Moldura de vida** — a cor é interpolada em RGB entre vermelho, amarelo e verde, então o telão transmite *"está mal"* sem revelar *"quanto"*. Com vida zerada, o retrato fica em tons de cinza nas duas telas; na Tela do Mestre, com 20% ou menos, a carta também pulsa e mostra uma caveira.
- **Vida extra** — um escudo separado da vida normal; o dano é abatido dele primeiro.
- **Mana em cristais** — até 8 cristais azuis por carta, que se estilhaçam ao gastar e se remontam ao restaurar. Na Tela do Mestre, clicar num cristal ajusta a mana direto.
- **6 condições animadas** — atordoado, envenenado, preso, sangrando, dormindo e enfeitiçado, cada uma com ícone e efeito visual próprios na carta (correntes, gotas de sangue, gás tóxico, "Zzz"...).

### Ações
- **Pelo verso da carta** — dano, cura, vida extra (adicionar/retirar), mana (restaurar/gastar) e condições, em modais operáveis pelo teclado (Enter aplica; setas navegam).
- **Com mira** — pela frente da carta, o Mestre escolhe ataque, cura, vida extra ou condição e clica na carta alvo. A carta de origem e a de destino animam nas duas telas. Botão direito (ou clicar na própria carta) cancela.

### Tempo real
- Tudo que o Mestre faz aparece no telão na hora, via Server-Sent Events — inclusive vindo de outras abas do Mestre.

## Como usar

1. Na página inicial, clique em **Iniciar** e depois em **Nova mesa**.
2. No card da mesa, clique em **Mestrar** para abrir a Tela do Mestre (`/tables/[code]/master`) no seu computador.
3. Clique em **Exibir** — ou em **Abrir telão**, dentro da Tela do Mestre — e leve essa aba (`/tables/[code]/display`) para o telão, TV ou projetor.
4. Use **Adicionar** para criar personagens e NPCs, organize-os nas divisões e conduza a sessão. O telão acompanha sozinho.

## Instalação

Há dois modos de rodar o Storyweaver com Docker, escolhidos por `APP_ENV` no `.env`:

| | Desenvolvimento (`local`) | Produção (`production`) / Homologação (`homolog`) |
|---|---|---|
| App | `next dev`, recarrega ao salvar | `next build` + `next start` |
| Entrada | App direto em `APP_PORT` | Nginx em `APP_PORT` (HTTP) e `APP_SSL_PORT` (HTTPS) |
| HTTPS | — | Let's Encrypt via certbot (só produção) |
| PostgreSQL | Exposto no host em `POSTGRES_PORT` | Só na rede interna do Docker |

Nos dois, o código fica montado no container (`./:/app`). Retratos enviados ficam em `public/uploads` no disco da máquina e os dados do banco num volume Docker — ambos sobrevivem a rebuilds.

### Desenvolvimento local

**Pré-requisitos:** Docker com Docker Compose, e `make`.

```bash
git clone https://github.com/viniciusNoleto/storyweaver.git
cd storyweaver

cp .env.example .env
make install
```

O `make install` constrói a imagem, instala as dependências dentro do container, sobe o app e o PostgreSQL e aplica as migrations. Depois, acesse **http://localhost:3000**.

> As portas vêm do `.env`: `APP_PORT` (padrão `3000`) e `POSTGRES_PORT` (padrão `5432`, também publicada no host). Se já houver algo usando essas portas na sua máquina, troque os valores antes do `make install`.

### Produção

**Pré-requisitos:** um servidor Linux com Docker, Docker Compose, `make` e `git`; as portas 80 e 443 livres; e, para HTTPS, um domínio apontando para o IP do servidor.

```
            ┌────────────────────── servidor ──────────────────────┐
internet ──▶│ nginx (80/443) ──▶ app (next start :3000) ──▶ postgres │
            │   └─ /uploads/ servido direto do disco                │
            └───────────────────────────────────────────────────────┘
```

1. Clone o repositório e crie o `.env`:

   ```bash
   git clone https://github.com/viniciusNoleto/storyweaver.git
   cd storyweaver
   cp .env.example .env
   ```

2. No `.env`, defina `APP_ENV=production`, `APP_PORT=80` e uma senha forte em `POSTGRES_PASSWORD`. Mantenha `POSTGRES_HOST=storyweaver-postgres`.

3. Instale e suba tudo:

   ```bash
   make install
   ```

   Isso constrói as imagens (app e nginx), instala as dependências, roda o `next build`, sobe os containers e aplica as migrations. O site já responde em `http://<ip-ou-domínio>`.

4. Ative o HTTPS (opcional, recomendado):

   ```bash
   make certbot d=storyweaver.seudominio.com e=voce@email.com
   ```

   O certbot emite o certificado, grava-o em `/etc/letsencrypt` no servidor e adiciona o bloco HTTPS (com redirecionamento de HTTP) a `configs/docker/nginx/conf/route.conf`. Essa alteração fica local no servidor — mantenha-a ao atualizar o código. Para renovar automaticamente, agende no `crontab` do servidor:

   ```
   0 3 * * * cd /caminho/do/storyweaver && make certbot-renew
   ```

**Atualizar uma versão em produção:**

```bash
git pull
make update
```

O `make update` para o app, instala dependências, refaz o `next build`, aplica migrations e sobe o app de novo. Durante esse intervalo o nginx mostra uma página de manutenção.

**Backup do banco:**

```bash
docker exec storyweaver-postgres pg_dump -U postgres storyweaver > backup.sql
```

### Homologação

Igual à produção, com `APP_ENV=homolog`: o nginx atende só HTTP, na porta de `APP_PORT`, e não há certbot.

### Comandos

Todos usam o `docker-compose.<APP_ENV>.yml` do `.env`.

| Comando | O que faz |
|---|---|
| `make install` | Instalação completa (ver acima) |
| `make up` / `make down` | Sobe / derruba os containers |
| `make restart` | Derruba e sobe de novo |
| `make watch` | Sobe em primeiro plano, com os logs no terminal |
| `make logs` | Acompanha os logs do app |
| `make logs-server` | Acompanha os logs do nginx (produção/homologação) |
| `make db-migrate` | Aplica migrations pendentes |
| `make update` | Atualiza produção/homologação depois de um `git pull` |
| `make app-build` | Roda só o `next build` (produção/homologação) |
| `make certbot d=<domínio> e=<email>` | Emite o certificado HTTPS (produção) |
| `make certbot-renew` | Renova certificados e recarrega o nginx (produção) |
| `make shell` | Abre um shell no container do app |
| `make exec c="<comando>"` | Executa um comando no container do app (ex.: `make exec c="npm install"`) |
| `make lint` | Roda o ESLint dentro do container |

### Sem Docker

Para desenvolvimento. **Pré-requisitos:** Node.js 20.9 ou mais recente e um PostgreSQL 16 acessível.

```bash
npm install
cp .env.example .env
```

No `.env`, aponte para o seu banco — em especial `POSTGRES_HOST=localhost` (o valor de exemplo, `storyweaver-postgres`, é o nome do serviço no Docker). Crie o banco indicado em `POSTGRES_DB` e então:

```bash
npm run db:migrate   # cria as tabelas
npm run dev          # http://localhost:3000
```

### Variáveis de ambiente

| Variável | Uso |
|---|---|
| `APP_ENV` | `local`, `homolog` ou `production` — qual `docker-compose.<APP_ENV>.yml` o Makefile usa |
| `APP_PORT` | Porta publicada no host: o app em desenvolvimento, o nginx (HTTP) em homologação/produção |
| `APP_SSL_PORT` | Porta HTTPS do nginx em produção (padrão `443`) |
| `POSTGRES_HOST`, `POSTGRES_PORT` | Endereço do PostgreSQL |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Credenciais e nome do banco |

## Testes

Quatro camadas, rodando no host (fora do container do app):

| Camada | Ferramenta | Onde | O que cobre |
|---|---|---|---|
| Unitários | Vitest (Node) | `tests/unit` | Fórmula de cor da vida, pub/sub em tempo real, cliente HTTP e services |
| Integração | Vitest (Node) + PostgreSQL real | `tests/integration` | Todas as rotas de `app/api` (incluindo SSE e upload), a privacidade da Exibição e ações/edições simultâneas no mesmo personagem |
| Componentes | Vitest (jsdom) + Testing Library | `tests/components` | Cartas, tabuleiro (arrastar e soltar), mira, modais, formulários e hooks |
| E2E | Playwright (Chromium) | `tests/e2e` | Fluxos completos nas duas telas, incluindo o tempo real entre Mestre e telão |

Os testes de integração e E2E usam um PostgreSQL **efêmero e separado** (`docker-compose.test.yml`, porta `5499`, dados em memória) — nunca o banco de desenvolvimento. Os bancos de teste são criados e migrados automaticamente a partir de `db/migrations`.

```bash
npx playwright install chromium   # só na primeira vez
npm run test:db:up                # sobe o PostgreSQL de teste
npm test                          # unitários + integração + componentes
npm run test:coverage             # idem, com relatório em coverage/ (falha abaixo de 95% de linhas)
npm run test:e2e                  # Playwright (sobe um `next dev` próprio na porta 3100)
npm run test:db:down              # derruba o PostgreSQL de teste
```

O E2E carrega os ícones da API pública do Iconify, então precisa de acesso à internet.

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

**Uma única rota de snapshot, dois formatos.** `GET /api/tables/[code]` é a única fonte do estado da mesa. Com `?view=display`, ela monta a resposta campo a campo **omitindo** `hp_current`, `hp_max` e `extra_hp`, remove personagens ocultos e envia apenas dados derivados: `hp_color` (calculado no servidor) e `is_defeated`. O número nunca chega ao navegador do telão, nem em atributos ocultos do DOM.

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

**Sem perder alterações em ações simultâneas.** No servidor, ações e edições leem e gravam o personagem numa transação com a linha bloqueada (`SELECT ... FOR UPDATE`), então requisições simultâneas — duas abas, cliques rápidos — são aplicadas uma depois da outra. No navegador, cliques seguidos em cristais de mana e condições entram numa fila e cada um parte do resultado do anterior.

**Organização por recurso.** O código de domínio vive em `resources/{recurso}/` com subpastas fixas (`models`, `enums`, `services`, `components`, `hooks`), e cada serviço corresponde a exatamente um endpoint. As convenções do projeto estão documentadas em [`.claude/rules/`](.claude/rules) — usadas tanto por humanos quanto pelos agentes de IA que ajudaram a construir o projeto.

### Estrutura de pastas

```
app/
├── api/tables/                 # Route Handlers: mesas, personagens, divisões, ações, SSE
├── api/character-templates/    # Personagens salvos (moldes reutilizáveis)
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
├── table/                      # models, services, hooks (useTableStream, cache do snapshot)
└── character/                  # models (HealthColor), enums, services, components (cartas, efeitos, tabuleiro)
components/                     # Primitivas de UI e formulário
tests/                          # unit, integration, components, e2e (ver "Testes")
configs/docker/                 # Dockerfiles do app e do nginx (+ route.conf, página de manutenção)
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
| Testes | Vitest, Testing Library, Playwright |
| Infra | Docker Compose + Makefile, Nginx + certbot em produção |

## Limitações conhecidas

- **Sem autenticação.** O app foi pensado para uso pessoal, numa rede de confiança: qualquer pessoa com o código da mesa pode abrir a Tela do Mestre e alterar tudo. A separação entre as telas protege a imersão dos jogadores, não é uma barreira de segurança. (A criação da mesa gera uma chave do Mestre e um cookie, mas as rotas ainda não os verificam.)
- **Um único processo.** O pub/sub do tempo real vive na memória do servidor; com mais de uma instância do app, uma tela não receberia os eventos da outra.
- **Retratos em disco.** Os uploads ficam em `public/uploads/characters` na máquina que roda o app — inclua essa pasta no seu backup junto com o banco. Em produção quem os serve é o nginx: o `next start` só enxerga os arquivos de `public/` que existiam quando subiu.
- **Ícones via internet.** Os ícones são baixados da API pública do Iconify em tempo de execução; sem internet, os botões aparecem sem ícone.

## Licença

Distribuído sob a licença **MIT** — você pode usar, copiar, modificar e distribuir este projeto como quiser, inclusive comercialmente, desde que o aviso de copyright e a licença acompanhem as cópias do código. Veja [LICENSE](LICENSE).

### Um pedido pessoal

Não é exigência da licença, mas, se este projeto te ajudou ou serviu de base para o seu, eu ficaria grato se você desse o crédito com um link para o meu [LinkedIn](https://www.linkedin.com/in/vin%C3%ADcius-nol%C3%AAto-de-ara%C3%BAjo/). É um gesto pequeno que significa muito para mim. Obrigado!

## Autor

Feito por **Vinícius Nolêto** — [GitHub](https://github.com/viniciusNoleto)
