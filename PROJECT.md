# 🎲 Não Te Irritas — Plataforma de Gaming Competitivo LUDO

> **JOGA, APOSTA, CONQUISTA** — Mais que um jogo, uma comunidade!

![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)
![Socket.io](https://img.shields.io/badge/Socket.io-4.8-black?logo=socket.io)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38B2AC?logo=tailwind-css)
![Bun](https://img.shields.io/badge/Bun-runtime-f9f1e1?logo=bun)
![Licença](https://img.shields.io/badge/Licença-Proprietária-red)

---

## 📋 Índice

1. [Visão Geral](#1-visão-geral)
2. [Tecnologias](#2-tecnologias)
3. [Arquitetura](#3-arquitetura)
4. [Funcionalidades Principais](#4-funcionalidades-principais)
5. [Ecrãs da Aplicação](#5-ecrãs-da-aplicação)
6. [Modelo de Dados (Prisma)](#6-modelo-de-dados-prisma)
7. [API Endpoints](#7-api-endpoints)
8. [Sistema de Jogo Ludo](#8-sistema-de-jogo-ludo)
9. [Tempo Real (Socket.io)](#9-tempo-real-socketio)
10. [Sistema de Apostas](#10-sistema-de-apostas)
11. [Segurança & KYC](#11-segurança--kyc)
12. [Tema Visual](#12-tema-visual)
13. [Como Executar](#13-como-executar)
14. [Credenciais Demo](#14-credenciais-demo)
15. [Estrutura de Ficheiros](#15-estrutura-de-ficheiros)
16. [Roadmap](#16-roadmap)
17. [Licença](#17-licença)

---

## 1. Visão Geral

O **Não Te Irritas (NTI)** é uma plataforma de gaming competitivo focada no clássico jogo de tabuleiro **Ludo**, reinventada para a era digital e pensada de raiz para o público angolano. Mais do que uma simples digitalização do Ludo, o NTI combina **multiplayer em tempo real**, **apostas com moeda virtual (Kz)**, **live streaming** com doações, **ranking competitivo** e uma **comunidade social** numa única experiência mobile-first.

A moeda virtual da plataforma é o **Kwanza (Kz)**, representando o valor em formato `25.000 Kz` com localização `pt-AO`. Todos os utilizadores novos recebem **25.000 Kz de bónus de boas-vindas** e podem reclamar um **bónus diário de 500 Kz**. Os jogadores podem depositar via Unitel Money, Africell Money, transferência bancária, Visa ou Mastercard, e levantar ganhos após verificação KYC para valores superiores a 5.000 Kz.

O público-alvo é o jogador angolano (e futuramente africano) entre os 16 e os 45 anos, com afinidade por jogos casuais competitivos, apostas sociais e streaming. A plataforma procura capturar a energia das partidas de Ludo ao fim de tarde entre amigos — o momento em que alguém diz o icónico **"Não te irritas!"** — e levá-la para o digital, com apostas reais e prémios.

O coração técnico do NTI é um **serviço Socket.io** autónomo (porta `3003`) que mantém o estado de jogo em memória (salas, peças, turnos, chat, livestreams), enquanto a aplicação **Next.js 16** (porta `3000`) trata de autenticação, persistência (Prisma + SQLite), carteira, transações e ranking. Esta separação permite escalar o realtime de forma independente do servidor HTTP principal.

> 🔥 **Missão NTI**: criar a maior comunidade de gaming competitivo de Angola, começando pelo jogo que toda a gente conhece — o Ludo — e construindo em cima dele um ecossistema de apostas, streaming e competição que respeita a cultura e o público local.

---

## 2. Tecnologias

| Tecnologia | Versão | Função no Projecto |
|---|---|---|
| **Next.js** | 16.1 | Framework React full-stack — App Router, API Routes, Server Components, layout |
| **React** | 19 | Biblioteca de UI — ecrãs, hooks, estado de componentes |
| **TypeScript** | 5 | Tipagem estática em todo o código (cliente, servidor, game-service) |
| **Prisma** | 6.11 | ORM — 11 modelos, migrations, query builder tipado |
| **SQLite** | — | Base de dados local (`db/custom.db`) — zero-config, ideal para dev/demo |
| **Socket.io** | 4.8 (client + server) | Tempo real — salas de jogo, chat, livestreams, turnos |
| **Zustand** | 5 | State management no cliente (auth, navegação, notificações, toasts) |
| **Tailwind CSS** | 4 | Estilização utility-first + design tokens personalizados |
| **shadcn/ui** | — | Componentes UI acessíveis (Button, Card, Dialog, Tabs, Switch, etc.) |
| **Radix UI** | — | Primitivos sem estilo por baixo do shadcn/ui |
| **framer-motion** | 12 | Animações de transição entre ecrãs, dados, modais, dropdowns |
| **lucide-react** | 0.525 | Biblioteca de ícones SVG consistente |
| **recharts** | 2.15 | Gráficos (donut chart de vitórias/derrotas no perfil) |
| **jsonwebtoken** | 9 | Geração/verificação de tokens JWT para sessões |
| **bcryptjs** | 3 | Hashing de palavras-passe (comparação segura) |
| **date-fns** | 4 | Manipulação de datas (timestamps, timeAgo) |
| **zod** | 4 | Validação de schemas (formulários, payloads) |
| **react-hook-form** | 7 | Formulários controlados com validação |
| **sonner** | 2 | Toasts elegantes para feedback ao utilizador |
| **Bun** | 1.3 | Runtime JavaScript ultrarrápido para dev + game-service |
| **ESLint** | 9 | Linting — `bun run lint` passa a 0 erros/warnings |

---

## 3. Arquitetura

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser / Mobile)                        │
│                                                                         │
│   Next.js 16 (React 19)                                                 │
│   ├── 19 ecrãs (src/screens/*.tsx)                                      │
│   ├── Zustand stores (auth, nav, notif, toast)                          │
│   ├── fetch wrapper (src/lib/api.ts) — credentials: same-origin         │
│   └── socket.io-client singleton (src/lib/socket.ts)                    │
│                                                                         │
└────────────────────────────┬────────────────────────────────────────────┘
                             │
              ┌──────────────┴───────────────┐
              │                              │
              ▼ HTTP (porta 3000)            ▼ WebSocket (porta 3003)
┌─────────────────────────────┐   ┌──────────────────────────────────────┐
│   Next.js API Routes        │   │   game-service (Socket.io)            │
│                             │   │                                      │
│  /api/auth/*                │   │   Estado em memória:                  │
│  /api/wallet/*              │   │   ├── rooms: Map<id, GameRoom>        │
│  /api/rooms/*               │   │   ├── streams: Map<id, LiveStream>    │
│  /api/bets/*                │   │   ├── socketToRoom / socketToStream   │
│  /api/leaderboard           │   │   └── socketToUser                    │
│  /api/live                  │   │                                      │
│  /api/notifications         │   │   Events: room:*, chat:*, game:*,     │
│  /api/players/nearby        │   │   stream:*, user:*                    │
│  /api/kyc                   │   │                                      │
│                             │   │   CORS: origin: '*' (dev)             │
│  getCurrentUser()           │   │   pingTimeout: 60s, pingInterval: 25s│
│   ├── cookie nti_session    │   │                                      │
│   └── header x-demo-user    │   │   (sem persistência — estado volátil) │
│                             │   │                                      │
│         │                   │   └──────────────────────────────────────┘
│         ▼                   │
│  ┌────────────────┐         │
│  │   Prisma 6     │         │
│  │   (SQLite)     │         │
│  │                │         │
│  │  11 modelos:   │         │
│  │  User, Wallet, │         │
│  │  GameRoom, ... │         │
│  └────────────────┘         │
└─────────────────────────────┘
```

### Camadas explicadas

**Camada de Cliente (Browser)**
Aplicação Next.js 16 renderizada no servidor para o layout base e hidratada no cliente. O estado global vive em quatro stores Zustand (`useAuthStore` persistido em `localStorage` com a chave `nti-auth`, `useNavStore`, `useNotificationStore`, `useToastStore`). Todas as chamadas HTTP passam por `src/lib/api.ts`, um wrapper `fetch` que envia `credentials: "same-origin"`, auto-stringifica JSON, e — para garantir que a demo funciona mesmo em sandboxes que bloqueiam cookies de terceiros — anexa o cabeçalho `x-demo-user: mestre@nti.com` em **todos** os pedidos. A ligação Socket.io é gerida por um singleton (`src/lib/socket.ts`) que detecta ambiente localhost e liga directamente a `http://localhost:3003`; em produção usa o proxy same-origin com `?XTransformPort=3003`.

**Camada de API (Next.js Route Handlers)**
Cada rota em `src/app/api/**/route.ts` exporta handlers `GET`/`POST`. A maioria é protegida por `getCurrentUser()` (em `src/lib/auth.ts`), que resolve o utilizador a partir do cookie httpOnly `nti_session` (JWT) ou, em fallback, do cabeçalho `x-demo-user` / `x-demo-email`. As rotas usam `PrismaClient` (singleton em `src/lib/db.ts`) para todas as operações de base de dados, incluindo transacções atómicas para depósitos e criação de salas.

**Camada de Tempo Real (game-service)**
Serviço Node.js autónomo em `mini-services/game-service/index.ts`, executado com Bun na porta 3003. Mantém **todo o estado de jogo em memória** (sem persistência) — salas, jogadores, peças, turnos, chat, livestreams. Quando uma sala fica vazia, é destruída. O estado é propagado para os clientes via `room:state` (broadcast integral da sala), enquanto eventos pontuais (`game:dice`, `game:move-update`, `chat:message`, `stream:donation`) notificam acções específicas. Esta camada não acede à base de dados; a settlement de apostas e prémios é feita pela camada de API quando uma partida termina.

---

## 4. Funcionalidades Principais

- 🔐 **Autenticação JWT** com cookies `httpOnly` (cookie `nti_session`), hashing de palavra-passe com `bcryptjs`, e fallback de cabeçalho demo para ambientes sem cookies.
- 💰 **Carteira virtual** com saldo, saldo bloqueado, depósitos, levantamentos, histórico completo de transacções, e métodos de pagamento (Unitel Money, Africell Money, Banco, Visa, Mastercard).
- 🚪 **Salas de jogo** públicas e privadas com códigos de 6 caracteres (ex: `K9X82Z`), tipos (Clássico, Torneio, Rápido), apostas configuráveis, e senha opcional.
- ⚡ **Quick Match** — matchmaking instantâneo que cria uma sala pública e mete o utilizador à espera de adversários.
- 🎲 **Tabuleiro Ludo 15×15** com 4 cantos coloridos (vermelho, verde, amarelo, azul), 4 peças por jogador, dados animados, e regras completas (6 tira peça, capturas, 3 seis perde a vez, casas seguras).
- 💬 **Chat em tempo real** por sala, com emotes (🎉🔥🎲💪😂), mensagens de sistema e limite de 500 caracteres.
- 📺 **Live streaming** com contagem de espectadores, chat ao vivo e doações em Kz que aparecem em destaque.
- 🏆 **Ranking** global, por país e entre amigos, com pódio top-3 (ouro/prata/bronze) e destaque do utilizador actual.
- 🗺️ **Mapa de jogadores próximos** com pins sobre um SVG estilizado de Angola e lista de desafios.
- 🪪 **Sistema KYC** de verificação de identidade (nome completo, nº de BI, foto do BI, selfie) obrigatório para levantamentos superiores a 5.000 Kz.
- 🔔 **Notificações em tempo real** com dropdown no header da Home, contagem de não-lidas, e ícones por tipo (INFO, SUCCESS, WARNING, BET, GAME, SOCIAL).
- 🎁 **Bónus diário de 500 Kz** reclamável uma vez por dia (com gate de `localStorage` no cliente).
- 🥇 **Torneios** com prémios (banner "Torneio Dourado" na Home).
- 📊 **Estatísticas de perfil** com gráfico donut de vitórias vs derrotas, ratings por modo de jogo, e total de ganhos.
- 🔊 **Toggle de efeitos sonoros** (decorativo, persistido em `localStorage`).
- 📤 **Partilha de código de sala** via `navigator.share` ou clipboard.
- 🟢 **Indicadores de presença online** (pontos verdes) em avatares por toda a app.
- ✨ **Tema gaming escuro** com dourado (#FFD700) + roxo (#6A0DAD) + esmeralda, glassmorphism, glows e animações.

---

## 5. Ecrãs da Aplicação

A aplicação tem **19 ecrãs** totalmente funcionais, todos dentro de um `mobile-frame` (max-width 440px) para emular a experiência de telemóvel. A navegação entre ecrãs é gerida pelo `useNavStore` (Zustand) com stack de histórico para suporte a `back()`.

### 5.1 SplashScreen
- **Propósito**: Ecrã de abertura animado com o logo 🎲 e a marca "Não Te Irritas".
- **Elementos**: Título com gradiente dourado, 6 emojis 🎲 a flutuar com `framer-motion` (rotação 360°, translacção vertical), barra de progresso de 2 segundos, subtítulo "JOGA · APOSTA · CONQUISTA".
- **API**: Nenhuma.
- **Socket**: Nenhum.
- **Transição**: Após 2s, navega automaticamente para `LoginScreen` (ou `HomeScreen` se a sessão já estiver activa).

### 5.2 LoginScreen
- **Propósito**: Autenticação e registo.
- **Elementos**: Toggle Entrar/Registar, campos email + palavra-passe, campo username (no registo), selector de avatar emoji, botões decorativos Google/Facebook, dica de credenciais demo.
- **API**: `POST /api/auth/login` ou `POST /api/auth/register`.
- **Socket**: Nenhum (após sucesso, guarda user/wallet no `useAuthStore`).
- **Validação**: Password mínimo 6 caracteres; email e username únicos.

### 5.3 HomeScreen
- **Propósito**: Hub central da aplicação.
- **Elementos**: Header com avatar+username+wallet pill+badge online+sino de notificações (dropdown), banner do Torneio Dourado, botão de bónus diário (+500 Kz), 3 CTAs principais (JOGAR AGORA, CRIAR SALA, SALAS DISPONÍVEIS), scroll horizontal de salas activas (com skeleton loading), top 5 do ranking, e estatísticas rápidas.
- **API**: `GET /api/auth/me`, `GET /api/wallet/balance`, `GET /api/rooms/list`, `GET /api/leaderboard`, `GET /api/notifications`, `POST /api/wallet/deposit` (bónus).
- **Socket**: Nenhuma diretamente (apenas nas salas/streaming).

### 5.4 RoomsScreen
- **Propósito**: Lista de salas disponíveis com filtros.
- **Elementos**: Tabs de filtro (Todos / Clássico / Torneio / Rápido), input de código de 6 caracteres para entrar por código, cards de sala (badge de tipo, aposta, jogadores, prémio, botão Entrar), botão flutuante `+` para criar sala.
- **API**: `GET /api/rooms/list`, `POST /api/rooms/join`.
- **Socket**: Apenas ao entrar numa sala (`room:join`).

### 5.5 CreateRoomScreen
- **Propósito**: Criação de uma nova sala.
- **Elementos**: Nome da sala, tipo (select), presets de aposta (500 / 1.000 / 2.500 / 5.000 / 10.000 Kz), número máximo de jogadores (2-4), toggle privada + campo de senha, preview do prémio total (aposta × jogadores), botão Criar Sala.
- **API**: `POST /api/rooms/create`.
- **Socket**: Liga ao socket e emite `room:join` após criar.

### 5.6 GameRoomScreen (lobby)
- **Propósito**: Sala de espera antes do jogo começar.
- **Elementos**: Header com nome + código + botão "Partilhar" (navigator.share/clipboard), pill "CÓDIGO DA SALA <CODE>" com copy, 4 slots de jogador coloridos (vermelho/verde/amarelo/azul) com avatar+username+ready status, toggle "Estou Pronto", botão "Iniciar Jogo" (só host), chat integrado no painel inferior.
- **API**: `POST /api/rooms/join` ou `POST /api/rooms/create`, `GET /api/rooms/info`.
- **Socket**: `room:join`, `room:ready`, `room:leave`, `chat:send`, `chat:emote`, escuta `room:state` e `chat:message`. Quando `status=PLAYING`, navega para `GameScreen`.

### 5.7 GameScreen (tabuleiro)
- **Propósito**: Tabuleiro de Ludo totalmente jogável.
- **Elementos**: Tabuleiro 15×15 em CSS Grid (4 bases coloridas nos cantos + cruz central + triângulo central), 4 peças por jogador animadas, indicador de turno, dado animado (faces ⚀⚁⚂⚃⚄⚅), botão "Lançar Dado", botões "Soltar peça"/"Avançar" (condicionais), fila de jogadores no topo, chat drawer (slide-up), modal de vencedor com celebração.
- **API**: Nenhuma directa (todo o estado via socket).
- **Socket**: `game:roll`, `game:select`, `game:pass`, escuta `room:state`, `game:dice`, `game:move-update`, `game:winner`, `game:error`.
- **Regras**: 6=tira peça OU joga novamente; 3 seis seguidos perde a vez; capturas mandam peça à base; casas seguras (8 células); vitória com 4 peças terminadas.

### 5.8 ChatScreen
- **Propósito**: Chat full-screen da sala.
- **Elementos**: Lista de mensagens com avatares, barra de emotes (🎉🔥🎲💪😂), input de texto, scroll automático para a última mensagem, mensagens de sistema centradas em itálico, emotes em grande.
- **API**: Nenhuma.
- **Socket**: `chat:send`, `chat:emote`, escuta `chat:message`.

### 5.9 DepositScreen
- **Propósito**: Carregar a carteira virtual.
- **Elementos**: Header com saldo actual, input de valor + presets (1.000 / 5.000 / 10.000 / 25.000 Kz), 5 métodos de pagamento (Unitel Money, Africell Money, Banco, Visa, Mastercard) com ícones, campo de telefone para mobile money, botão Depositar.
- **API**: `POST /api/wallet/deposit`.
- **Limite**: Máximo 500.000 Kz por depósito.

### 5.10 WithdrawScreen
- **Propósito**: Levantar ganhos da carteira.
- **Elementos**: Mesma estrutura do depósito, com **gate KYC** para valores > 5.000 Kz (redireciona para `KycScreen` se o utilizador não estiver verificado).
- **API**: `POST /api/wallet/withdraw`.

### 5.11 RankingScreen
- **Propósito**: Classificação dos melhores jogadores.
- **Elementos**: Tabs (Global / País / Amigos), pódio top-3 com medalhas ouro/prata/bronze, lista ranqueada com destaque do utilizador actual, total de partidas e ganhos por jogador, pontos online.
- **API**: `GET /api/leaderboard`.

### 5.12 LocationScreen
- **Propósito**: Mapa de jogadores próximos.
- **Elementos**: SVG estilizado de Angola com pins de jogadores, lista de jogadores próximos com avatar, cidade, distância e botão "Desafiar".
- **API**: `GET /api/players/nearby`.

### 5.13 LiveScreen
- **Propósito**: Grelha de livestreams activas.
- **Elementos**: Cards de stream (thumbnail emoji, badge LIVE vermelho pulsante, contagem de espectadores, info do streamer, categoria).
- **API**: `GET /api/live`.

### 5.14 LiveViewerScreen
- **Propósito**: Espectador de uma livestream.
- **Elementos**: Placeholder de vídeo animado, info do streamer, contagem de espectadores ao vivo, chat em tempo real, botão "Doar" que abre um dialog com presets de valor.
- **API**: Nenhuma directa.
- **Socket**: `stream:join`, `stream:chat`, `stream:donate`, `stream:leave`, escuta `stream:state`, `stream:chat:message`, `stream:viewer-count`, `stream:donation`.

### 5.15 ProfileScreen
- **Propósito**: Perfil do utilizador.
- **Elementos**: Avatar + username + badge KYC, grid de estatísticas (vitórias, derrotas, win rate, ganhos totais), gráfico donut recharts (vitórias vs derrotas), card de carteira com Depositar/Levantar, ratings por modo de jogo (Clássico/Torneio/Rápido), toggle de som, menu (Transações, Apostas, KYC, Notificações), botão "Terminar Sessão".
- **API**: `GET /api/auth/me`, `GET /api/wallet/balance`, `GET /api/wallet/transactions`.

### 5.16 TransactionsScreen
- **Propósito**: Histórico completo de transacções.
- **Elementos**: Lista de transacções com ícones por tipo (depósito=verde, levantamento=vermelho, aposta=dourado, bónus=esmeralda), montantes coloridos (+/-), método, data, referência.
- **API**: `GET /api/wallet/transactions`.

### 5.17 BetsScreen
- **Propósito**: Histórico de apostas.
- **Elementos**: Tabs de filtro (Todas / Em aberto / Ganhas / Perdidas), cards de aposta com selecção, odds, stake, potencial ganho, ganho real, status (PENDING/WON/LOST/VOID/CANCELLED).
- **API**: `GET /api/bets/history`.

### 5.18 NotificationsScreen
- **Propósito**: Centro de notificações.
- **Elementos**: Lista de notificações com ícones por tipo, indicador de não-lida (borda dourada à esquerda + ponto), botão "Marcar lidas".
- **API**: `GET /api/notifications`, `POST /api/notifications` (mark-all-read).

### 5.19 KycScreen
- **Propósito**: Submeter verificação de identidade.
- **Elementos**: Badge de estado actual (PENDING / SUBMITTED / VERIFIED / REJECTED), campos de nome completo + número de BI, uploads de foto do BI + selfie, botão "Submeter".
- **API**: `POST /api/kyc`.

---

## 6. Modelo de Dados (Prisma)

A base de dados SQLite contém **11 modelos** relacionados, definidos em `prisma/schema.prisma`. Todos os IDs são `cuid()`, todos os timestamps usam `@default(now())` ou `@updatedAt`.

### 6.1 User
Utilizador principal da plataforma.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | Identificador único |
| `email` | String | — | Email único |
| `username` | String | — | Nome de utilizador único |
| `passwordHash` | String | — | Hash bcrypt da palavra-passe |
| `avatar` | String | "🎲" | Emoji de avatar |
| `country` | String | "Angola" | País |
| `city` | String | "Luanda" | Cidade |
| `kycStatus` | String | "PENDING" | PENDING \| SUBMITTED \| VERIFIED \| REJECTED |
| `kycLevel` | Int | 0 | Nível de verificação KYC |
| `riskScore` | Float | 0.0 | Score de risco antifraude |
| `totalWins` | Int | 0 | Total de vitórias |
| `totalLosses` | Int | 0 | Total de derrotas |
| `totalEarnings` | Float | 0.0 | Total de ganhos acumulados |
| `isOnline` | Boolean | false | Estado online |
| `lastActiveAt` | DateTime | now() | Última actividade |
| `createdAt` | DateTime | now() | Criação |
| `updatedAt` | DateTime | @updatedAt | Última actualização |

**Relações**: `wallet` (1:1), `bets` (1:N), `transactions` (1:N), `gameProfiles` (1:N), `roomsCreated` (1:N, como "RoomCreator"), `roomsJoined` (1:N via RoomPlayer), `chatMessages` (1:N), `liveStreams` (1:N, como "StreamCreator"), `streamViewers` (1:N), `notifications` (1:N), `auditLogs` (1:N).

### 6.2 Wallet
Carteira virtual do utilizador — moeda Kz.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `userId` | String | — | FK → User (único) |
| `balance` | Float | 25000 | Saldo disponível (bónus de boas-vindas) |
| `lockedBalance` | Float | 0 | Saldo bloqueado em apostas activas |
| `currency` | String | "Kz" | Moeda |
| `totalDeposited` | Float | 0 | Total depositado histórico |
| `totalWithdrawn` | Float | 0 | Total levantado histórico |
| `updatedAt` | DateTime | @updatedAt | — |

**Relações**: `user` (1:1 com User), `transactions` (1:N). `onDelete: Cascade` — apagar o user apaga a carteira.

### 6.3 GameRoom
Sala de jogo (pública, privada, torneio, rápida).

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `code` | String | — | Código único de 6 chars (ex: `K9X82Z`) |
| `name` | String | — | Nome da sala |
| `type` | String | "CLASSIC" | CLASSIC \| TOURNAMENT \| PRIVATE \| QUICK |
| `betAmount` | Float | 1000 | Valor da aposta por jogador |
| `maxPlayers` | Int | 4 | 2-4 jogadores |
| `status` | String | "WAITING" | WAITING \| COUNTDOWN \| PLAYING \| FINISHED \| ABANDONED |
| `creatorId` | String | — | FK → User (criador/host) |
| `isPrivate` | Boolean | false | Sala privada (com senha) |
| `password` | String? | null | Senha (apenas se privada) |
| `region` | String | "Luanda" | Região |
| `winnerId` | String? | null | ID do vencedor |
| `prizePool` | Float | 0 | Prémio total = aposta × jogadores |
| `durationSec` | Int | 0 | Duração da partida |
| `startedAt` | DateTime? | null | Início da partida |
| `finishedAt` | DateTime? | null | Fim da partida |
| `createdAt` | DateTime | now() | — |
| `updatedAt` | DateTime | @updatedAt | — |

**Relações**: `creator` (N:1 com User como "RoomCreator"), `players` (1:N RoomPlayer), `bets` (1:N), `chatMessages` (1:N).

### 6.4 RoomPlayer
Associação N:N entre User e GameRoom, com metadados de jogo.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `roomId` | String | — | FK → GameRoom |
| `userId` | String | — | FK → User |
| `color` | String | "red" | red \| green \| yellow \| blue |
| `position` | Int | 0 | Posição (legado — estado de jogo vive no socket) |
| `isReady` | Boolean | false | Jogador pronto |
| `isHost` | Boolean | false | É o anfitrião |
| `finishedAt` | DateTime? | null | Quando terminou (ordem de chegada) |
| `createdAt` | DateTime | now() | — |

**Constraint**: `@@unique([roomId, userId])` — um utilizador só pode estar uma vez por sala. `onDelete: Cascade` em ambas as FKs.

### 6.5 Bet
Aposta associada a uma sala (ou standalone).

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `userId` | String | — | FK → User |
| `roomId` | String? | — | FK → GameRoom (opcional) |
| `selection` | String | — | Ex: "RED_WINS", "PLAYER_1" |
| `odds` | Float | 1.5 | Odd multiplicadora |
| `stake` | Float | — | Valor apostado |
| `potentialWin` | Float | — | Potencial ganho (stake × odds) |
| `actualWin` | Float? | null | Ganho real após settlement |
| `status` | String | "PENDING" | PENDING \| WON \| LOST \| VOID \| CANCELLED |
| `settledAt` | DateTime? | null | Quando foi settled |
| `createdAt` | DateTime | now() | — |

**Índices**: `@@index([userId, createdAt])`, `@@index([roomId, status])`.

### 6.6 Transaction
Movimento na carteira — auditoria financeira completa.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `walletId` | String | — | FK → Wallet |
| `userId` | String | — | FK → User (desnormalizado para queries) |
| `type` | String | — | DEPOSIT \| WITHDRAWAL \| BET_PLACEMENT \| BET_SETTLEMENT \| BONUS \| ADJUSTMENT |
| `amount` | Float | — | Valor (sempre positivo; sinal é derivado do type) |
| `balanceBefore` | Float | — | Saldo antes da transacção |
| `balanceAfter` | Float | — | Saldo depois da transacção |
| `method` | String? | null | UNITEL \| AFRICELL \| BANK \| VISA \| MASTERCARD |
| `reference` | String? | null | Referência única (ex: `DEP1700000000000`, `WELCOME_BONUS`) |
| `status` | String | "COMPLETED" | PENDING \| COMPLETED \| FAILED \| REVERSED |
| `metadata` | String? | null | JSON serializado com metadados extra |
| `createdAt` | DateTime | now() | — |

**Índices**: `@@index([walletId, createdAt])`, `@@index([userId, type])`. Cada transacção guarda `balanceBefore`/`balanceAfter` para auditoria completa.

### 6.7 GameProfile
Perfil de jogo por modo — rating ELO-style.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `userId` | String | — | FK → User |
| `gameMode` | String | "CLASSIC" | CLASSIC \| TOURNAMENT \| QUICK |
| `rating` | Int | 1000 | Rating (estilo ELO) |
| `wins` | Int | 0 | Vitórias neste modo |
| `losses` | Int | 0 | Derrotas neste modo |
| `totalEarnings` | Float | 0 | Ganhos neste modo |
| `updatedAt` | DateTime | @updatedAt | — |

**Constraint**: `@@unique([userId, gameMode])` — um perfil por modo por utilizador. Criado automaticamente no registo (3 perfis: CLASSIC, TOURNAMENT, QUICK).

### 6.8 ChatMessage
Mensagem de chat numa sala.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `roomId` | String | — | FK → GameRoom |
| `userId` | String | — | FK → User |
| `content` | String | — | Conteúdo (máx 500 chars) |
| `type` | String | "USER" | USER \| SYSTEM \| EMOTE |
| `createdAt` | DateTime | now() | — |

**Índice**: `@@index([roomId, createdAt])` — queries eficientes de histórico de chat por sala.

### 6.9 LiveStream
Transmissão ao vivo.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `title` | String | — | Título da stream |
| `streamerId` | String | — | FK → User (como "StreamCreator") |
| `roomId` | String? | — | Sala associada (opcional) |
| `viewers` | Int | 0 | Contador de espectadores |
| `isLive` | Boolean | true | A stream está activa? |
| `thumbnail` | String | "🎲" | Emoji thumbnail |
| `category` | String | "LUDO" | Categoria |
| `tags` | String | "" | Tags separadas por vírgula |
| `createdAt` | DateTime | now() | — |
| `endedAt` | DateTime? | null | Quando terminou |

**Relações**: `streamer` (N:1 com User), `viewersList` (1:N StreamViewer).

### 6.10 StreamViewer
Espectador de uma stream (com doação acumulada).

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `streamId` | String | — | FK → LiveStream |
| `userId` | String | — | FK → User |
| `donation` | Float | 0 | Total doado a esta stream |
| `joinedAt` | DateTime | now() | — |

**Relações**: `stream` (N:1 com LiveStream), `user` (N:1 com User). `onDelete: Cascade` em stream.

### 6.11 Notification
Notificação do utilizador.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `userId` | String | — | FK → User |
| `title` | String | — | Título curto |
| `message` | String | — | Corpo da mensagem |
| `type` | String | "INFO" | INFO \| SUCCESS \| WARNING \| BET \| GAME \| SOCIAL |
| `isRead` | Boolean | false | Lida? |
| `metadata` | String? | null | JSON serializado (ex: txId, roomId) |
| `createdAt` | DateTime | now() | — |

**Índice**: `@@index([userId, isRead, createdAt])` — queries eficientes de não-lidas por utilizador.

### 6.12 AuditLog
Registo de auditoria para acções sensíveis.

| Campo | Tipo | Default | Descrição |
|---|---|---|---|
| `id` | String | cuid() | — |
| `userId` | String? | — | FK → User (opcional) |
| `action` | String | — | Acção executada |
| `entityType` | String | — | Tipo de entidade afectada |
| `entityId` | String | — | ID da entidade |
| `oldValue` | String? | null | Valor anterior (JSON) |
| `newValue` | String? | null | Valor novo (JSON) |
| `ipAddress` | String? | null | IP de origem |
| `createdAt` | DateTime | now() | — |

**Índices**: `@@index([userId, createdAt])`, `@@index([entityType, entityId])`.

---

## 7. API Endpoints

A API expõe **21 rotas** sob `/api/`. Todas respondem JSON. Rotas protegidas retornam `{ error: "UNAUTHORIZED" }` (401) sem cookie/header válido.

### Autenticação

| Método | Path | Descrição | Auth | Request Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/auth/register` | Registar novo utilizador | ❌ | `{ email, username, password, avatar? }` | `{ user: SafeUser }` + cookie `nti_session` |
| `POST` | `/api/auth/login` | Iniciar sessão | ❌ | `{ email, password }` | `{ user: SafeUser }` + cookie `nti_session` |
| `POST` | `/api/auth/logout` | Terminar sessão | ✅ | — | `{ ok: true }` (limpa cookie) |
| `GET` | `/api/auth/me` | Utilizador actual | ✅ (opcional) | — | `{ user: SafeUser \| null }` |

### Carteira

| Método | Path | Descrição | Auth | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/wallet/balance` | Saldo actual | ✅ | — | `{ balance, lockedBalance, currency }` |
| `POST` | `/api/wallet/deposit` | Depositar | ✅ | `{ amount, method, phone? }` | `{ balance, transaction }` |
| `POST` | `/api/wallet/withdraw` | Levantar | ✅ | `{ amount, method, phone? }` | `{ balance, transaction }` |
| `GET` | `/api/wallet/transactions` | Histórico | ✅ | — | `{ transactions: Transaction[] }` |

### Salas

| Método | Path | Descrição | Auth | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/rooms/list` | Salas disponíveis | ✅ | — | `{ rooms: Room[] }` |
| `POST` | `/api/rooms/create` | Criar sala | ✅ | `{ name?, type?, betAmount, maxPlayers, isPrivate?, password?, region? }` | `{ room: Room }` |
| `POST` | `/api/rooms/join` | Entrar por código | ✅ | `{ code, password? }` | `{ room: Room }` |
| `POST` | `/api/rooms/leave` | Sair da sala | ✅ | `{ roomId }` | `{ ok: true }` |
| `GET` | `/api/rooms/info` | Detalhes da sala | ✅ | `?roomId=` (query) | `{ room: Room }` |
| `POST` | `/api/rooms/quick-match` | Matchmaking rápido | ✅ | — | `{ room: Room }` |

### Apostas

| Método | Path | Descrição | Auth | Request Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/bets/place` | Colocar aposta | ✅ | `{ roomId?, selection, stake, odds? }` | `{ bet: Bet }` |
| `GET` | `/api/bets/history` | Histórico de apostas | ✅ | — | `{ bets: Bet[] }` |

### Outros

| Método | Path | Descrição | Auth | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/leaderboard` | Top jogadores | ✅ | `?scope=global\|country\|friends` | `{ leaderboard: User[] }` |
| `GET` | `/api/live` | Streams activas | ✅ | — | `{ streams: LiveStream[] }` |
| `GET` | `/api/notifications` | Notificações | ✅ | — | `{ notifications: Notification[] }` |
| `POST` | `/api/notifications` | Marcar lidas | ✅ | `{ markAllRead: true }` | `{ ok: true }` |
| `GET` | `/api/players/nearby` | Jogadores próximos | ✅ | `?lat=&lng=` (opcional) | `{ players: User[] }` |
| `POST` | `/api/kyc` | Submeter KYC | ✅ | `{ fullName, idNumber, idPhoto, selfie }` | `{ kycStatus: "SUBMITTED" }` |

---

## 8. Sistema de Jogo Ludo

O NTI implementa o Ludo clássico (também conhecido em Angola como "Não Te Irritas") com regras completas e fidelidade às partidas presenciais.

### 8.1 O Tabuleiro

O tabuleiro é uma grelha **15×15** com quatro cantos coloridos (bases) e uma cruz central que forma o caminho de jogo.

```
        VERMELHO (0-5, 0-5)        VERDE (0-5, 9-14)
        ┌─────────────┐            ┌─────────────┐
        │  ⚪ ⚪ ⚪ ⚪  │            │  ⚪ ⚪ ⚪ ⚪  │
        │             │            │             │
        └─────────────┘            └─────────────┘
                         ┌─────────┐
                         │ CAMINHO │ ← 52 células
                         │  loop   │
                         └─────────┘
        ┌─────────────┐            ┌─────────────┐
        │  ⚪ ⚪ ⚪ ⚪  │            │  ⚪ ⚪ ⚪ ⚪  │
        │             │            │             │
        └─────────────┘            └─────────────┘
        AZUL (9-14, 0-5)           AMARELO (9-14, 9-14)
                              🎯
                          (centro = meta)
```

### 8.2 Estrutura do Caminho

- **Caminho principal (PATH)**: 52 células que formam um loop à volta do tabuleiro. As coordenadas `[row, col]` de cada célula estão definidas em `src/lib/ludo.ts` (export `PATH`).
- **Coluna final (HOME_STRETCH)**: 5 células por cor, em direcção ao centro. Definidas em `HOME_STRETCH`:
  - vermelho: `[[7,1],[7,2],[7,3],[7,4],[7,5]]` (entra pela esquerda)
  - verde: `[[1,7],[2,7],[3,7],[4,7],[5,7]]` (entra por cima)
  - amarelo: `[[7,13],[7,12],[7,11],[7,10],[7,9]]` (entra pela direita)
  - azul: `[[13,7],[12,7],[11,7],[10,7],[9,7]]` (entra por baixo)
- **Centro (meta)**: célula `[7,7]` — onde todas as colunas finais convergem.

### 8.3 Cores e Pontos de Entrada

Cada cor entra no caminho principal num índice diferente (`COLOR_START` em `ludo.ts`):

| Cor | Índice de entrada | Casa de entrada |
|---|---|---|
| 🔴 Vermelho | 0 | `[6,1]` |
| 🟢 Verde | 13 | `[0,8]` (após subir a coluna direita) |
| 🟡 Amarelo | 26 | `[8,14]` (após descer a linha inferior) |
| 🔵 Azul | 39 | `[14,6]` (após subir a coluna esquerda) |

Isto garante que os pontos de entrada estão igualmente espaçados (13 células de diferença) e que nenhuma cor tem vantagem inicial.

### 8.4 Peças e Progresso

Cada jogador tem **4 peças** (tokens). O progresso de cada peça é um inteiro único:

| Progresso | Significado |
|---|---|
| `-1` | Na base (ainda não saiu) |
| `0` a `50` | No caminho principal (offset da cor) |
| `51` a `55` | Na coluna final (home stretch) da cor |
| `56` | Terminou (chegou ao centro) |

O índice absoluto no PATH de uma peça no caminho principal é `(COLOR_START[color] + progress) % 52`.

### 8.5 Regras do Dado

- 🎲 Lança-se um dado de 6 faces (1-6) no turno do jogador.
- **Tirar 6**: permite **tirar uma peça da base** (progress -1 → 0) **OU** avançar uma peça já no tabuleiro. Em ambos os casos, o jogador **joga novamente** (turno extra).
- **3 seis seguidos**: o jogador **perde a vez** (regra anti-loop). O contador `consecutiveSixes` faz reset.
- **Sem jogadas possíveis**: se o valor do dado não permite mover nenhuma peça (todas na base e não tirou 6, ou todas as peças no tabuleiro não podem avançar sem ultrapassar 56), o turno passa automaticamente após um delay de 1.5s.

### 8.6 Capturas

- Quando uma peça aterra numa célula do caminho principal ocupada por uma peça adversária, **captura-a** — a peça adversária volta à base (progress -1).
- **Casas seguras** (8 células, índices `0, 8, 13, 21, 26, 34, 39, 47`): peças nessas casas **não podem ser capturadas**. Correspondem aos pontos de entrada de cada cor e a casas intermédias simétricas.
- **Captura = turno extra**: o jogador capturador joga novamente.
- As peças na **coluna final** (progress 51-55) estão sempre seguras (apenas peças da mesma cor podem lá estar).

### 8.7 Finalizar Peças

- Uma peça atinge a meta quando o seu progresso chega a **56** (célula central `[7,7]`).
- Não se pode ultrapassar 56 — se o dado levaria além, a peça não pode ser movida (filtradada por `getMovableTokens`).
- **Finalizar uma peça = turno extra**: o jogador joga novamente.

### 8.8 Turnos Extra — Resumo

Um jogador ganha **turno extra** quando:
1. Tira um **6** no dado.
2. **Captura** uma peça adversária.
3. **Finaliza** uma peça (chega ao centro).

### 8.9 Vitória

- Vence o primeiro jogador a **finalizar as 4 peças** (todas com progresso 56).
- O game-service emite `game:winner` com `{ userId, username, avatar, prizePool }`.
- É broadcast uma mensagem de sistema: `🏆 <username> venceu a partida e levou <prizePool> Kz!`.

### 8.10 Fluxo de Turno

```
Jogador clica "Lançar Dado"
  ↓
game:roll → servidor calcula valor 1-6
  ↓
getMovableTokens() → lista de peças válidas
  ↓
├── 0 peças → mensagem "sem jogadas" → passa a vez (1.5s delay)
├── 1 peça  → auto-move (800ms delay)
└── 2+ peças → jogador escolhe via game:select
                  ↓
            executeMove()
                  ↓
            ├── soltar da base (progress -1 → 0)
            ├── avançar + capturar (se aplicável)
            └── finalizar (se progress = 56)
                  ↓
            checkWinner() → se 4 peças terminadas: game:winner
                  ↓
            extraTurn? → mantém turno : nextTurn()
```

---

## 9. Tempo Real (Socket.io)

O `mini-services/game-service/index.ts` corre na porta **3003** e mantém **todo o estado de jogo em memória**. Não persiste nada em base de dados — quando uma sala fica vazia, é destruída. A persistência de resultados (settlement de apostas, vitórias) é responsabilidade da camada de API.

### 9.1 Eventos Cliente → Servidor

| Evento | Payload | Descrição |
|---|---|---|
| `user:identify` | `{ userId, username, avatar }` | Regista o utilizador no socket (para chat) |
| `room:join` | `{ roomId, userId, username, avatar, isHost? }` | Entra numa sala (cria se não existir); atribui cor; host = primeiro a entrar |
| `room:ready` | — | Toggle ready. Se todos prontos e ≥2 jogadores → countdown 3s → PLAYING |
| `room:leave` | — | Sai da sala; transfere host se necessário; destrói sala se vazia |
| `chat:send` | `{ content }` | Envia mensagem (máx 500 chars, trim) |
| `chat:emote` | `{ emote }` | Envia emote (🎉🔥🎲💪😂) |
| `game:roll` | — | Lança o dado (só no turno do jogador, em status PLAYING) |
| `game:select` | `{ tokenId }` | Escolhe peça para mover (deve estar em `movableTokenIds`) |
| `game:pass` | — | Passa a vez manualmente |
| `stream:join` | `{ streamId, userId, username, avatar }` | Entra como espectador de uma stream |
| `stream:chat` | `{ content }` | Envia mensagem no chat da stream (máx 300 chars) |
| `stream:donate` | `{ amount }` | Faz uma doação ao streamer (broadcast especial) |
| `stream:leave` | — | Sai da stream |

### 9.2 Eventos Servidor → Cliente

| Evento | Payload | Descrição |
|---|---|---|
| `room:state` | `SerializedRoom` | Estado completo da sala (broadcast a todos os membros) |
| `chat:message` | `ChatMsg` | Nova mensagem de chat (USER, SYSTEM ou EMOTE) |
| `game:dice` | `{ value, rolledBy, movableTokenIds }` | Resultado do dado + peças movimentáveis |
| `game:move-update` | `{ socketId, tokenId, progress, tokens, captured, finished }` | Peça moveu-se (para animação) |
| `game:winner` | `{ userId, username, avatar, prizePool }` | Fim de jogo — vencedor |
| `game:error` | `{ message }` | Erro (não é a tua vez, peça inválida, etc.) |
| `room:error` | `{ message }` | Erro de sala (sala cheia, etc.) |
| `stream:state` | `{ viewerCount, messages }` | Estado inicial ao entrar na stream |
| `stream:chat:message` | `ChatMsg` | Nova mensagem no chat da stream |
| `stream:viewer-count` | `{ count }` | Contagem actualizada de espectadores |
| `stream:donation` | `{ from, avatar, amount }` | Doação recebida (destaque visual) |

### 9.3 Estrutura do `room:state` (SerializedRoom)

```typescript
{
  id: string
  name: string
  betAmount: number
  maxPlayers: number
  status: "WAITING" | "COUNTDOWN" | "PLAYING" | "FINISHED"
  currentTurn: string | null       // socketId do jogador actual
  diceValue: number | null
  diceRolled: boolean
  movableTokenIds: number[]
  countdownEndsAt?: number
  turnEndsAt?: number              // 30s para jogar, 15s para escolher peça
  winnerId?: string | null
  prizePool: number
  players: Array<{
    socketId, userId, username, avatar,
    color: "red" | "green" | "yellow" | "blue",
    isHost, isReady,
    tokens: Token[],               // 4 peças com progress
    tokensAtBase, tokensFinished
  }>
  chatMessages: ChatMsg[]          // últimas 50
}
```

### 9.4 Reconexão

Se um socket se desconecta e reconecta com o mesmo `userId`, o `room:join` detecta o jogador existente (procura por `userId` em vez de `socketId`) e **apenas actualiza o `socketId`** — não cria um novo jogador nem reatribui cor. Isto permite recuperar partidas em curso após uma queda de rede.

---

## 10. Sistema de Apostas

### 10.1 Modelo Económico

- Cada sala tem um `betAmount` (aposta por jogador), configurável na criação (mínimo 100 Kz, presets 500-10.000 Kz).
- Quando um jogador entra, o `betAmount` é **bloqueado** do saldo (`lockedBalance += betAmount`), não removido — fica indisponível para outros usos mas ainda contabiliza como do utilizador.
- O **prémio total (prizePool)** = `betAmount × maxPlayers` (calculado na criação) ou `betAmount × playerCount` (quando o jogo começa).
- O **vencedor leva tudo** — o prizePool é creditado ao saldo do vencedor e o `lockedBalance` de todos os jogadores é libertado.

### 10.2 Settlement

Quando o game-service emite `game:winner`, a camada de API (ou um job periódico) deve:
1. Marcar a sala como `FINISHED` em `GameRoom`.
2. Creditar `prizePool` ao `wallet.balance` do vencedor.
3. Decrementar `lockedBalance` de todos os jogadores.
4. Criar uma `Transaction` tipo `BET_SETTLEMENT` para o vencedor (+prizePool).
5. Criar `Transaction` tipo `BET_PLACEMENT` (ou `ADJUSTMENT`) para os perdedores (-betAmount).
6. Actualizar `totalWins`/`totalLosses`/`totalEarnings` nos perfis dos jogadores.
7. Actualizar `GameProfile` (rating ELO, wins/losses/earnings por modo).
8. Notificar o vencedor via `Notification` tipo `GAME`.

### 10.3 Apostas Externas

Para além das apostas de sala, o NTI suporta **apostas externas** (`Bet` model com `roomId` opcional) onde qualquer utilizador pode apostar no resultado de uma partida (ex: `RED_WINS`, `PLAYER_1`) com odds configuráveis. Settlement destas apostas cria transacções `BET_SETTLEMENT` (WON) ou marca como `LOST`.

### 10.4 Prevenção de Fraude

- **Saldo bloqueado**: impossível gastar o mesmo Kz duas vezes — o `lockedBalance` é verificado em todas as operações de saída.
- **`riskScore` no User**: score antifraude (0-100) que pode ser incrementado por comportamentos suspeitos.
- **AuditLog**: todas as acções sensíveis (criação de sala, settlement, KYC) são registadas com `oldValue`/`newValue`/`ipAddress`.
- **KYC obrigatório** para levantamentos > 5.000 Kz (ver secção 11).

---

## 11. Segurança & KYC

### 11.1 Autenticação

- **JWT em cookie httpOnly**: o cookie `nti_session` contém um token JWT assinado com o `JWT_SECRET` do servidor. `httpOnly` impede acesso via JavaScript (proteção XSS). `sameSite: lax` e `secure: true` em produção.
- **bcryptjs**: palavras-passe nunca são armazenadas em texto claro. Hash com salt automático (`hashPassword` / `verifyPassword` em `src/lib/auth.ts`).
- **Fallback de cabeçalho demo**: em ambientes que bloqueiam cookies de terceiros (sandboxes, iframes), o `x-demo-user` ou `x-demo-email` header permite identificar o utilizador demo. Em produção, deve ser desactivado ou limitado a IPs internos.

### 11.2 KYC (Know Your Customer)

- **Estados**: `PENDING` (default) → `SUBMITTED` (após submissão) → `VERIFIED` ou `REJECTED`.
- **Campos**: nome completo, número de Bilhete de Identidade (BI), foto do BI (frente + verso), selfie.
- **Gate de levantamento**: levantamentos superiores a **5.000 Kz** exigem `kycStatus === "VERIFIED"`. A `WithdrawScreen` redireciona para `KycScreen` se o utilizador não estiver verificado.
- **Níveis** (`kycLevel`): 0 = não verificado, 1 = básico (BI), 2 = completo (BI + selfie + comprovativo de morada). Níveis mais altos permitem limites de levantamento superiores.

### 11.3 Auditoria

O modelo `AuditLog` regista:
- `action` (ex: `ROOM_CREATE`, `BET_SETTLE`, `KYC_SUBMIT`)
- `entityType` + `entityId` (entidade afectada)
- `oldValue` + `newValue` (JSON serializado — diff completo)
- `ipAddress` (IP de origem)
- `userId` (opcional — para acções anónimas)

Queries eficientes via índices `@@index([userId, createdAt])` e `@@index([entityType, entityId])`.

### 11.4 Rate Limiting (conceitual)

A plataforma prevê (a implementar):
- Limite de 5 pedidos de login por IP por minuto.
- Limite de 10 depósitos por utilizador por hora.
- Limite de 50 mensagens de chat por utilizador por minuto (no game-service).
- Limite de 3 levantamentos por dia por utilizador.

---

## 12. Tema Visual

### 12.1 Paleta de Cores

| Token | Cor | Uso |
|---|---|---|
| `--background` | `#121217` | Fundo principal (quase preto com tom azul) |
| `--gold` | `#FFD700` | Cor de marca — CTAs, destaques, código de sala, ranking ouo |
| `--purple` | `#6A0DAD` | Cor secundária — glows, acentos, fundos de torneio |
| `--emerald` | `#10B981` | Sucesso — depósitos, online status, bónus |
| `--red` | `#EF4444` | Perigo/perdas — levantamentos, derrotas, LIVE badge |
| `--ludo-red` | `#EF4444` | Vermelho do tabuleiro Ludo |
| `--ludo-green` | `#22C55E` | Verde do tabuleiro Ludo |
| `--ludo-yellow` | `#FACC15` | Amarelo do tabuleiro Ludo |
| `--ludo-blue` | `#3B82F6` | Azul do tabuleiro Ludo |

### 12.2 Tipografia

- **Fonte principal**: [Poppins](https://fonts.google.com/specimen/Poppins) (carregada via `next/font/google` em `layout.tsx`).
- Weights: 300 (light), 400 (regular), 500 (medium), 600 (semibold), 700 (bold), 800 (extrabold).
- Tamanhos responsivos via classes Tailwind.

### 12.3 Utilitários CSS Personalizados

Definidos em `src/app/globals.css`:

| Classe | Efeito |
|---|---|
| `.glow-gold` | Sombra externa dourada pulsante — usado em CTAs primários |
| `.glow-purple` | Sombra externa roxa — usado em banners de torneio |
| `.glow-emerald` | Sombra externa esmeralda — usado em depósitos/bónus |
| `.glass` | Fundo translúcido com `backdrop-blur` e borda subtil — cards |
| `.ludo-red` / `.ludo-green` / `.ludo-yellow` / `.ludo-blue` | Cores das 4 casas do tabuleiro |
| `.animate-dice` | Rotação + escala para animação do dado |
| `.mobile-frame` | `max-width: 440px; margin: auto;` — emula ecrã de telemóvel |
| `.nti-bg` | Gradiente radial fixo (roxo top-right + dourado top-left) — atmosfera gaming |
| `.card-press` | `hover:scale-1.02; active:scale-0.98` — feedback táctil em cards |
| `.online-dot` / `.online-dot-sm` | Ponto verde com borda branca + glow — indicador de presença |
| `.skeleton` | Shimmer animado para placeholders de loading |
| `.bonus-pulse` | Pulse dourado quando o bónus diário está disponível |

### 12.4 Animações (framer-motion)

- **Transições entre ecrãs**: `AnimatePresence` com `fade-in + slide-up` (duration 0.25s).
- **SplashScreen**: 6 emojis 🎲 a flutuar com `y: [0,-40,0], rotate: [0,360], opacity: [0,0.7,0]` em delays escalonados.
- **Cards**: `scale-in` no mount.
- **Dropdown de notificações**: `scale + opacity` do canto superior direito.
- **Drawer de chat no jogo**: `slide-up` de baixo.
- **Modal de vencedor**: `scale + bounce` com confete visual.

### 12.5 Ícones

- Biblioteca **lucide-react** em toda a app (Bell, Wallet, Trophy, Video, MapPin, Share2, Volume2, etc.).
- Emojis Unicode para avatares, dados (⚀⚁⚂⚃⚄⚅), badges de sala, e mensagens de sistema.

---

## 13. Como Executar

### Pré-requisitos

- **Node.js** 20+
- **Bun** (recomendado) ou npm/pnpm
- **Git**

### Passo a passo

```bash
# 1. Clonar o repositório
git clone <repo-url> nti
cd nti

# 2. Instalar dependências do projeto principal
bun install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com:
#   DATABASE_URL="file:./db/custom.db"
#   JWT_SECRET="uma-string-aleatoria-longa"

# 4. Sincronizar o schema da base de dados
bun run db:push

# 5. (Opcional) Gerar o Prisma Client
bun run db:generate

# 6. Seed de dados demo (utilizador mestre + 9 jogadores + salas + streams)
bun run prisma/seed.ts

# 7. Iniciar o game-service (Socket.io) na porta 3003 — em background
cd mini-services/game-service
bun install
setsid nohup bun run index.ts < /dev/null > /tmp/game-service.log 2>&1 &
cd ../..

# 8. Iniciar a app Next.js na porta 3000
bun run dev

# 9. Abrir no browser
#    Local:        http://localhost:3000
#    Preview:      http://localhost:81 (via Caddy proxy)
```

### Verificação

```bash
# Lint (deve passar com 0 erros)
bun run lint

# Logs do game-service
tail -f /tmp/game-service.log

# Logs do Next.js
tail -f dev.log
```

### Comandos úteis

```bash
bun run db:push      # Aplica schema sem migration
bun run db:migrate   # Cria migration
bun run db:reset     # Reset completo (cuidado: apaga dados)
bun run build        # Build de produção
bun run start        # Servir produção
```

---

## 14. Credenciais Demo

### Conta principal (demo)

| Campo | Valor |
|---|---|
| Email | `mestre@nti.com` |
| Senha | `demo1234` |
| Username | MestreLudo |
| Saldo inicial | 25.000 Kz (+ bónus diários acumulados) |

> 💡 **Dica**: Em ambientes de sandbox (Preview Panel, iframes), a app arranca **automaticamente** como MestreLudo graças ao cabeçalho `x-demo-user`. Não é necessário fazer login manualmente.

### Outros utilizadores demo

Todos com senha `demo1234`:

| Username | Email | Especialidade |
|---|---|---|
| RainhaDice | rainha@nti.com | Top do ranking |
| TigreForte | tigre@nti.com | Modo Torneio |
| LeaoDourado | leao@nti.com | Modo Clássico |
| RapidoFox | rapido@nti.com | Modo Rápido |
| LoboSolitario | lobo@nti.com | Jogador solitário |
| DragaoFogo | dragao@nti.com | Agressivo |
| GameMaster | gm@nti.com | Streamer |
| PixelQueen | pixel@nti.com | Streamer |
| DiceRoller | dice@nti.com | Casual |

### Registar nova conta

Qualquer utilizador novo recebe **25.000 Kz de bónus de boas-vindas** + 3 perfis de jogo (CLASSIC, TOURNAMENT, QUICK) com rating inicial 1000. O registo pode ser feito na `LoginScreen` (toggle "Registar").

---

## 15. Estrutura de Ficheiros

```
/home/z/my-project/
├── PROJECT.md                    ← este ficheiro
├── worklog.md                    ← histórico de tarefas dos agentes
├── package.json                  ← dependências + scripts
├── bun.lock
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── eslint.config.mjs
├── components.json               ← config shadcn/ui
├── Caddyfile                     ← proxy reverso (:81 → :3000)
│
├── prisma/
│   ├── schema.prisma             ← 11 modelos Prisma
│   └── seed.ts                   ← seed de dados demo
│
├── db/
│   └── custom.db                 ← base de dados SQLite
│
├── public/
│   ├── logo.svg                  ← favicon 🎲
│   └── robots.txt
│
├── src/
│   ├── app/
│   │   ├── layout.tsx            ← layout raiz (Poppins, Toaster, Sonner)
│   │   ├── page.tsx              ← app shell + router de ecrãs
│   │   ├── globals.css           ← tema dark + utilitários
│   │   └── api/                  ← 21 rotas API
│   │       ├── route.ts
│   │       ├── auth/
│   │       │   ├── register/route.ts
│   │       │   ├── login/route.ts
│   │       │   ├── logout/route.ts
│   │       │   └── me/route.ts
│   │       ├── wallet/
│   │       │   ├── balance/route.ts
│   │       │   ├── deposit/route.ts
│   │       │   ├── withdraw/route.ts
│   │       │   └── transactions/route.ts
│   │       ├── rooms/
│   │       │   ├── list/route.ts
│   │       │   ├── create/route.ts
│   │       │   ├── join/route.ts
│   │       │   ├── leave/route.ts
│   │       │   ├── info/route.ts
│   │       │   └── quick-match/route.ts
│   │       ├── bets/
│   │       │   ├── place/route.ts
│   │       │   └── history/route.ts
│   │       ├── leaderboard/route.ts
│   │       ├── live/route.ts
│   │       ├── notifications/route.ts
│   │       ├── players/nearby/route.ts
│   │       └── kyc/route.ts
│   │
│   ├── screens/                  ← 19 ecrãs
│   │   ├── SplashScreen.tsx
│   │   ├── LoginScreen.tsx
│   │   ├── HomeScreen.tsx
│   │   ├── RoomsScreen.tsx
│   │   ├── CreateRoomScreen.tsx
│   │   ├── GameRoomScreen.tsx
│   │   ├── GameScreen.tsx
│   │   ├── ChatScreen.tsx
│   │   ├── DepositScreen.tsx
│   │   ├── WithdrawScreen.tsx
│   │   ├── RankingScreen.tsx
│   │   ├── LocationScreen.tsx
│   │   ├── LiveScreen.tsx
│   │   ├── LiveViewerScreen.tsx
│   │   ├── ProfileScreen.tsx
│   │   ├── TransactionsScreen.tsx
│   │   ├── BetsScreen.tsx
│   │   ├── NotificationsScreen.tsx
│   │   └── KycScreen.tsx
│   │
│   ├── lib/
│   │   ├── api.ts                ← wrapper fetch (credentials, demo header)
│   │   ├── auth.ts               ← JWT, bcrypt, getCurrentUser
│   │   ├── db.ts                 ← PrismaClient singleton
│   │   ├── socket.ts             ← socket.io-client singleton
│   │   ├── stores.ts             ← Zustand (auth, nav, notif, toast)
│   │   ├── types.ts              ← tipos partilhados
│   │   ├── utils.ts              ← formatKz, timeAgo, colorClass
│   │   └── ludo.ts               ← constantes + helpers do tabuleiro Ludo
│   │
│   ├── hooks/
│   │   ├── use-mobile.ts
│   │   └── use-toast.ts
│   │
│   └── components/ui/            ← shadcn/ui (40+ componentes)
│       ├── button.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── tabs.tsx
│       ├── switch.tsx
│       ├── badge.tsx
│       ├── avatar.tsx
│       ├── ... (restantes)
│
├── mini-services/
│   └── game-service/
│       ├── index.ts              ← servidor Socket.io (porta 3003)
│       ├── package.json
│       └── bun.lock
│
├── examples/websocket/
│   ├── frontend.tsx              ← exemplo de cliente socket
│   └── server.ts                 ← exemplo de servidor socket
│
├── upload/
│   ├── ui.jpeg                   ← referência visual original
│   └── Pasted Content_*.txt      ← especificação inicial
│
└── tool-results/                 ← cache de leituras de agentes
```

---

## 16. Roadmap

Funcionalidades planeadas para versões futuras:

### 🎮 Jogabilidade
- **Efeitos sonoros reais** — som de dados, capturas, vitória, bónus (toggle já existe, áudio a implementar).
- **Modos de jogo extra** — Quick (1 peça), Teams (2v2), Turbo (turnos 15s).
- **Replays** — gravação e playback das últimas partidas.
- **Modo espectador** — assistir a partidas em curso sem participar.

### 🏆 Competição
- **Torneios oficiais com bracket** — chaves de eliminatórias, prémios escalonados, calendário.
- **Matchmaking por região** — emparelhamento por proximidade geográfica para menor latência.
- **Seasons e ranks** — reset periódico de ratings, divisões (Bronze → Diamante), recompensas de fim de season.

### 👥 Social
- **Sistema de amigos** — adicionar, bloquear, ver amigos online, desafiar直接.
- **Chat por voz** — WebRTC para voz em tempo real nas salas.
- **Mensagens privadas** — DMs entre utilizadores.
- **Equipas/clãs** — criar equipas, rankings de equipas, torneios inter-clãs.

### 📱 Plataforma
- **PWA com push notifications** — instalar no telemóvel, notificações push para bónus, torneios, convites.
- **App mobile nativa (Expo)** — iOS + Android com as mesmas funcionalidades.
- **Notificações de servidor** — bónus diário disponível, amigo online, início de torneio.

### 💰 Pagamentos
- **Integração real com Unitel Money e Africell Money** — substituir o mock actual por APIs reais.
- **Cartões Visa/Mastercard via gateway** — Stripe ou gateway local angolano.
- **Levantamentos reais** — transferência bancária ou mobile money após KYC.

### 🛡️ Segurança & Compliance
- **Rate limiting real** — implementar com Redis ou middleware Next.js.
- **2FA** — autenticação de dois factores para levantamentos.
- **Auditoria automática** — job nocturno que valida saldos vs transacções.
- **Conformidade legal angolana** — licenciamento de gaming, RGPD equivalente.

### 🎨 UX
- **Tema claro alternativo** — para quem prefere modo light.
- **Personalização de tabuleiro** — skins de peças, tabuleiros temáticos.
- **Tutorial interactivo** — onboarding para novos jogadores.

---

## 17. Licença

**Proprietary — Todos os direitos reservados.**

© 2026 Não Te Irritas. Este projecto e todo o seu código fonte são propriedade exclusiva da equipa NTI. Nenhuma parte deste software pode ser copiada, modificada, distribuída ou utilizada para fins comerciais sem autorização expressa por escrito dos detentores dos direitos.

As marcas "Não Te Irritas", o logo 🎲, e os design tokens (paleta dourado/roxo/esmeralda) são elementos de identidade protegidos.

Para licenciamento, parcerias ou questões comerciais: contactar a equipa NTI.

---

> 🎲 **Não Te Irritas** — *Joga, aposta, conquista. Mais que um jogo, uma comunidade.* ✅
