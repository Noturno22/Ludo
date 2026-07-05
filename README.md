# 🎲 Não Te Irritas — Plataforma de Gaming Competitivo LUDO

> **JOGA, APOSTA, CONQUISTA** — Mais que um jogo, uma comunidade!

Plataforma mobile-first de gaming competitivo Ludo com apostas em moeda virtual (Kz), multiplayer em tempo real, torneios, ranking, live streaming e muito mais. Foco em Angola.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Three.js](https://img.shields.io/badge/Three.js-3D-black) ![Socket.io](https://img.shields.io/badge/Socket.io-realtime-black) ![Prisma](https://img.shields.io/badge/Prisma-ORM-blue)

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Tecnologias](#tecnologias)
3. [Funcionalidades](#funcionalidades)
4. [Como Executar](#como-executar)
5. [Credenciais Demo](#credenciais-demo)
6. [Estrutura do Projecto](#estrutura-do-projecto)
7. [Documentação Completa](#documentação-completa)

---

## Visão Geral

**Não Te Irritas** é uma plataforma de gaming competitivo onde jogadores se enfrentam em partidas de Ludo com apostas em Kz (Kwanza angolano). O projecto inclui:

- 🎮 **Tabuleiro Ludo 3D** com peças e dado em Three.js
- 💰 **Sistema de apostas** com carteira virtual
- 🏆 **Torneios** com prémios
- 📊 **Ranking** global/país/amigos
- 📡 **Live streaming** com doações
- 💬 **Chat** em tempo real
- 🗺️ **Mapa** de jogadores próximos
- 🔐 **KYC** para levantamentos

## Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, shadcn/ui |
| **3D** | Three.js, @react-three/fiber, @react-three/drei |
| **Animações** | Framer Motion |
| **Estado** | Zustand |
| **Backend** | Next.js API Routes (App Router) |
| **Base de Dados** | Prisma ORM + SQLite |
| **Real-time** | Socket.io (mini-service na porta 3003) |
| **Auth** | JWT + bcryptjs + cookies httpOnly |
| **Ícones** | Lucide React |

## Funcionalidades

- ✅ Autenticação JWT com cookies httpOnly
- ✅ Carteira virtual com depósitos/levantamentos
- ✅ Salas de jogo públicas/privadas com códigos
- ✅ Matchmaking rápido (Quick Match)
- ✅ **Tabuleiro Ludo 3D** com peças e dado em Three.js
- ✅ Dado 3D com animação controlada (termina sempre no valor correto)
- ✅ Peças 3D tappable quando elegíveis (raycasting R3F)
- ✅ 4 peças por jogador, capturas, casas seguras, regra dos 3 seis
- ✅ Chat em tempo real por sala
- ✅ Live streaming com doações
- ✅ Ranking global/país/amigos
- ✅ Mapa de jogadores próximos
- ✅ Sistema KYC de verificação
- ✅ Notificações em tempo real
- ✅ Bónus diário de 500 Kz
- ✅ Torneios com prémios
- ✅ Sistema de amigos
- ✅ Conquistas/badges
- ✅ Histórico de jogos
- ✅ Definições (som, vibração, notificações, idioma, tema)
- ✅ Efeitos sonoros sintetizados (Web Audio API)
- ✅ Confetti em vitórias
- ✅ Reacções com emojis flutuantes
- ✅ Modo espectador

## Como Executar

```bash
# Pré-requisitos: Node.js 20+, Bun

# 1. Instalar dependências
bun install

# 2. Configurar base de dados
cp .env.example .env
bun run db:push

# 3. Seed de dados demo
bun run prisma/seed.ts
bun run prisma/seed-more-users.ts

# 4. Iniciar game-service (socket.io) na porta 3003
cd mini-services/game-service && bun install && bun run dev &

# 5. Iniciar app Next.js na porta 3000
bun run dev

# 6. Abrir http://localhost:3000
```

## Credenciais Demo

| Email | Username | Senha |
|-------|----------|-------|
| mestre@nti.com | MestreLudo | demo1234 |
| rainha@nti.com | RainhaDice | demo1234 |
| tigre@nti.com | TigreForte | demo1234 |
| leao@nti.com | LeaoDourado | demo1234 |
| fox@nti.com | RapidoFox | demo1234 |
| ... | (25 contas demo no total) | demo1234 |

Ou criar nova conta via ecrã de registo (recebe 25.000 Kz de bónus de boas-vindas).

## Estrutura do Projecto

```
nao-te-irritas/
├── src/
│   ├── app/
│   │   ├── api/              # 22 API routes
│   │   ├── globals.css       # Tema dark gaming + utilities
│   │   ├── layout.tsx        # Poppins font, Toaster, Sonner
│   │   └── page.tsx          # App shell + screen router
│   ├── components/
│   │   ├── game/
│   │   │   ├── Board3D.tsx   # Three.js pawns overlay
│   │   │   └── Dice3D.tsx    # Three.js 3D dice
│   │   └── ui/               # shadcn/ui components
│   ├── lib/
│   │   ├── api.ts            # Fetch wrapper + demo mode
│   │   ├── auth.ts           # JWT + bcrypt + cookies
│   │   ├── db.ts             # Prisma client
│   │   ├── ludo.ts           # Game constants (PATH, HOME_STRETCH, etc.)
│   │   ├── socket.ts         # Socket.io client
│   │   ├── sounds.ts         # Web Audio API sound effects
│   │   ├── stores.ts         # Zustand (auth, nav, notifications)
│   │   ├── settings-store.ts # Settings Zustand store
│   │   ├── types.ts          # TypeScript interfaces
│   │   └── utils.ts          # cn, formatKz, colorClass, glowClass, colorHex
│   └── screens/              # 27 ecrãs (Splash, Login, Home, Game, etc.)
├── mini-services/
│   └── game-service/         # Socket.io server (porta 3003)
├── prisma/
│   ├── schema.prisma         # 12 modelos
│   ├── seed.ts               # Seed inicial
│   └── seed-more-users.ts    # 15 contas demo extra
├── PROJECT.md                # Documentação completa (1162 linhas)
├── worklog.md                # Registo de desenvolvimento
└── package.json
```

## Documentação Completa

Ver [`PROJECT.md`](./PROJECT.md) para documentação detalhada (1162 linhas) incluindo:
- Arquitectura completa
- Todos os 22 API endpoints
- Sistema de jogo Ludo (regras, constantes)
- Eventos Socket.io
- Modelo de dados Prisma
- Sistema de apostas
- Segurança & KYC

---

## 🎮 Jogabilidade

### Tabuleiro 3D
- **Peças**: objectos 3D reais (cilindro + esfera) com material metálico brilhante
- **Dado**: cubo 3D com pips em esferas, animação controlada que termina sempre na face correcta
- **Interacção**: clique numa peça elegível (ring dourado pulsante) para a mover
- **Regras**: 6 = tira peça da base, capturas em casas não-seguras, 3 seis = perde a vez, 4 peças terminadas = vitória

### Como Jogar
1. Abrir 2 tabs no browser (multiplayer precisa de 2+ jogadores)
2. Ambas fazem auto-login como MestreLudo
3. Uma tab: **JOGAR AGORA** → criar sala → **Estou Pronto**
4. Outra tab: **SALAS** → clicar na sala → **Entrar** → **Estou Pronto**
5. **COMEÇAR JOGO** → countdown 3-2-1 → tabuleiro 3D aparece
6. Lançar dado → se sair 6, peças da base ficam douradas → tocar para mover

---

##Licença

Proprietary — Todos os direitos reservados. © 2026 Não Te Irritas.
