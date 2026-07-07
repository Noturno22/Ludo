# LudoAO Mobile — Design Specification

> **Project:** Aplicativo mobile React Native (Expo) para a plataforma de gaming competitivo Ludo "Não Te Irritas"
> **Data:** 2026-07-07
> **Branch:** `feature/ludoao-mobile`

---

## 1. Visão Geral

Aplicativo mobile nativo para Android (e futuramente iOS) que consome o backend existente (Next.js API routes + Socket.io game-service). O web app actual permanece inalterado — o mobile é um projecto Expo separado que reutiliza as mesmas APIs.

**Stack principal:** Expo SDK 52+, NativeWind (Tailwind para RN), expo-router, React Navigation, Zustand, react-native-reanimated, expo-secure-store, expo-gl + expo-three (3D), react-native-svg (2D)

---

## 2. Estrutura do Projecto

```
ludoao-mobile/
├── app/                          # expo-router (file-based routing)
│   ├── _layout.tsx               # Root layout (auth check, providers)
│   ├── (auth)/
│   │   ├── _layout.tsx           # Auth stack layout
│   │   └── login.tsx             # Login + Register
│   ├── (tabs)/                   # Bottom tab navigator
│   │   ├── _layout.tsx           # Tab bar config
│   │   ├── index.tsx             # Home screen
│   │   ├── rooms/
│   │   │   ├── _layout.tsx
│   │   │   ├── index.tsx         # Lista de salas
│   │   │   ├── create.tsx        # Criar sala
│   │   │   └── [id].tsx          # Sala de jogo (pré-partida)
│   │   ├── ranking.tsx
│   │   ├── live/
│   │   │   ├── _layout.tsx
│   │   │   ├── index.tsx         # Lista de lives
│   │   │   └── [id].tsx          # Live viewer
│   │   └── profile.tsx           # Perfil do utilizador
│   ├── game/[roomId].tsx         # Tabuleiro Ludo (tela cheia)
│   ├── spectator/[roomId].tsx    # Modo espectador
│   ├── chat/[roomId].tsx         # Chat da sala
│   ├── deposit.tsx
│   ├── withdraw.tsx
│   ├── transactions.tsx
│   ├── bets.tsx
│   ├── notifications.tsx
│   ├── kyc.tsx
│   ├── tournament.tsx
│   ├── friends.tsx
│   ├── history.tsx
│   ├── settings.tsx
│   ├── achievements.tsx
│   ├── replay/
│   │   ├── index.tsx
│   │   └── [id].tsx
│   └── location.tsx
├── src/
│   ├── components/               # Componentes reutilizáveis
│   │   ├── ui/                   # Componentes base (Button, Input, Card, etc.)
│   │   ├── game/                 # Componentes do tabuleiro
│   │   │   ├── Board3D.tsx       # Tabuleiro 3D (expo-three)
│   │   │   ├── Board2D.tsx       # Tabuleiro 2D (react-native-svg)
│   │   │   ├── Dice3D.tsx
│   │   │   ├── Dice2D.tsx
│   │   │   └── Pawn.tsx          # Peça (usada em ambos)
│   │   └── layout/               # BottomNav, Header, etc.
│   ├── lib/
│   │   ├── api.ts                # Fetch wrapper com Bearer token
│   │   ├── socket.ts             # Socket.io client
│   │   ├── stores.ts             # Zustand stores (port do web)
│   │   ├── types.ts              # Tipos partilhados (cópia do web)
│   │   ├── ludo.ts               # Constantes do tabuleiro (cópia do web)
│   │   ├── utils.ts              # cn(), formatKz(), etc. (port)
│   │   └── sounds.ts             # Efeitos sonoros (expo-av)
│   ├── game/
│   │   ├── ludo-engine.ts        # Lógica de jogo (cliente)
│   │   └── board-constants.ts    # PATH, SAFE_SQUARES, etc.
│   └── theme.ts                  # Tema claro + dark mode
├── assets/
│   ├── icon.png
│   ├── adaptive-icon.png
│   └── splash-icon.png
├── app.json                      # Expo config
├── eas.json                      # EAS Build profiles
├── tailwind.config.js            # NativeWind config
├── tsconfig.json
├── babel.config.js
├── metro.config.js
└── package.json
```

---

## 3. Autenticação

### Fluxo

```
[Login/Registo] → POST /api/auth/login { email, password }
                  ↓
                  { user: SafeUser, token: string }
                  ↓
                  token → expo-secure-store (chave: "nti-auth-token")
                  user  → Zustand useAuthStore (persist em AsyncStorage)
```

### Cada request

```
Authorization: Bearer <token>
x-demo-user: mestre@nti.com  (fallback mantido para dev)
```

### Refresh automático

- Interceptor no `api.ts`: se `401`, limpar token, redirecionar para login
- Sem refresh token por agora (sessão única)

### Mudanças necessárias no backend Next.js

- Endpoints `/api/auth/login` e `/api/auth/register` precisam de devolver `token: string` no body da resposta (actualmente setam apenas cookie httpOnly)
- Criar `POST /api/auth/mobile-login` que retorna `{ user, token }` sem cookie (opcional)

---

## 4. Navegação (expo-router)

### Hierarchy

```
Root Layout (_layout.tsx)
├── Verifica auth → se não autenticado → (auth)
├── Se autenticado → (tabs) | telas cheias
```

### Telas cheias (fora das tabs)

- `game/[roomId]` — Tabuleiro Ludo
- `spectator/[roomId]` — Modo espectador
- `live/[id]` — Live viewer
- `replay/[id]` — Replay viewer
- `chat/[roomId]` — Chat

### Mapa ecrãs web → mobile

| Web (useNavStore screen) | Mobile (expo-router route) |
|---|---|
| splash | Splash → auto-redirect para login ou tabs |
| login | `(auth)/login` |
| home | `(tabs)/index` |
| rooms | `(tabs)/rooms/index` |
| create-room | `(tabs)/rooms/create` |
| game-room | `(tabs)/rooms/[id]` |
| game | `game/[roomId]` |
| chat | `chat/[roomId]` |
| deposit | `deposit` |
| withdraw | `withdraw` |
| ranking | `(tabs)/ranking` |
| location | `location` |
| live | `(tabs)/live/index` |
| live-viewer | `live/[id]` |
| profile | `(tabs)/profile` |
| transactions | `transactions` |
| bets | `bets` |
| notifications | `notifications` |
| kyc | `kyc` |
| tournament | `tournament` |
| friends | `friends` |
| history | `history` |
| settings | `settings` |
| achievements | `achievements` |
| spectator | `spectator/[roomId]` |
| replay | `replay/index` |
| replay-viewer | `replay/[id]` |

---

## 5. Tabuleiro Ludo

### Comportamento por orientação

| Orientação | Renderização | Tecnologia |
|-----------|-------------|-----------|
| Portrait (vertical) | Board2D | `react-native-svg` |
| Landscape (horizontal) | Board3D | `expo-gl` + `expo-three` |

- O 3D activa-se **automaticamente** ao rodar o telemóvel para landscape
- Também pode ser activado manualmente nas Definições
- Sensor de orientação: `expo-screen-orientation`

### Board2D (portrait)

- Tabuleiro desenhado com `react-native-svg` (caminho circular, casas coloridas, setas)
- Peças como círculos SVG com cores dos jogadores
- Dado como SVG com pips
- Touch directo em cada peça (onPress no SVG element)

### Board3D (landscape)

- Port do código Three.js actual (`Board3D.tsx`, `Dice3D.tsx`, `FullBoard3D.tsx`)
- `expo-gl` para contexto OpenGL
- `expo-three` para bridge Three.js
- Interacção: gesture responders no `GLView` (substitui raycasting do R3F)

### Lógica de jogo

- Toda a lógica está no **game-service** (Socket.io) — o mobile só renderiza
- Eventos socket: `game:dice`, `game:move-update`, `game:winner`, `game:reaction`
- Cliente envia: `game:roll`, `game:select`, `game:pass`

---

## 6. UI Components

### Stack

- **NativeWind** — Tailwind para React Native (classes utilitárias)
- **react-native-reusables** — Componentes headless estilizados com NativeWind (equivalentes shadcn/ui)
- **react-native-reanimated** — Animações (substitui framer-motion)
- **expo-blur** — Glassmorphism (substitui backdrop-blur do CSS)

### Mapa shadcn/ui → mobile

| Web | Mobile | Notas |
|-----|--------|-------|
| button.tsx | `<Button>` | reusables |
| input.tsx | `<Input>` | reusables |
| dialog.tsx | `<Dialog>` | reusables |
| card.tsx | `<Card>` | reusables |
| tabs.tsx | `<Tabs>` | reusables |
| avatar.tsx | `<Avatar>` | reusables |
| badge.tsx | `<Badge>` | reusables |
| sheet.tsx | `<Sheet>` | reusables |
| switch.tsx | `<Switch>` | reusables |
| label.tsx | `<Label>` | reusables |
| toast.tsx | `<Toast>` | reusables ou custom (sonner-native) |
| dropdown-menu.tsx | `<DropdownMenu>` | reusables |
| select.tsx | `<Select>` | reusables |
| slider.tsx | `<Slider>` | reusables |
| progress.tsx | `<Progress>` | reusables |
| tooltip.tsx | `<Tooltip>` | reusables |
| drawer.tsx | `<Drawer>` | @gorhom/drawer |
| carousel.tsx | `<Carousel>` | react-native-reanimated-carousel |
| chart.tsx | `<Chart>` | victory-native |
| sidebar.tsx | N/A | Não aplicável em mobile |
| navigation-menu.tsx | N/A | Substituído por bottom tabs |

### Tema

**Tema principal: LIGHT** (por decisão do utilizador)
- Fundo: branco/cinza claro
- Cores de destaque: gold (#D4A843), purple (#7C3AED)
- Glassmorphism: fundo semi-transparente com blur

**Dark mode:** Disponível como opção nas Definições
- Paleta escura inspirada no tema actual do web

**Tipografia:** Poppins (via `expo-font` + `@expo-google-fonts/poppins`)

---

## 7. Estado Global (Zustand)

### Stores portadas do web

| Store | Web | Mobile | Alterações |
|-------|-----|--------|------------|
| `useAuthStore` | Zustand + localStorage | Zustand + AsyncStorage | Token em SecureStore separado |
| `useNotificationStore` | Zustand | Zustand (igual) | Nenhuma |
| `settings-store.ts` | Zustand + localStorage | Zustand + AsyncStorage | + opção 3D manual |
| `useToastStore` | Zustand | Zustand ou sonner-native | Nativa |

### Stores removidas

- `useNavStore` — substituída por expo-router (navegação nativa)

### Stores novas

- `useOrientationStore` — portrait/landscape (para alternar Board3D/Board2D)

---

## 8. API Client

```typescript
// src/lib/api.ts — versão mobile
import { getToken } from './auth-storage'; // expo-secure-store

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000'; // Android emulator

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'x-demo-user': 'mestre@nti.com',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (options?.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (res.status === 401) {
    // Token expirado — redirecionar para login
    await clearToken();
    // Router.push('/login');
    throw new Error('Sessão expirada');
  }
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.error || payload.message || `Erro ${res.status}`);
  }
  return res.json();
}
```

---

## 9. Socket.io Client

```typescript
// src/lib/socket.ts
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://10.0.2.2:3003';

export function createSocket(token?: string): Socket {
  return io(SOCKET_URL, {
    transports: ['websocket'],
    query: token ? { token } : undefined,
  });
}
```

Eventos mantidos idênticos ao web (ver `game-service/index.ts`).

---

## 10. EAS Build Configuration

### eas.json

```json
{
  "cli": { "version": ">= 16.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk", "gradleCommand": ":app:assembleDebug" }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": { "buildType": "app-bundle" }
    }
  }
}
```

### app.json (chaves principais)

```json
{
  "expo": {
    "name": "LudoAO",
    "slug": "ludoao",
    "version": "1.0.0",
    "orientation": "default",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "light",
    "splash": { "backgroundColor": "#FFFFFF" },
    "android": {
      "package": "com.ludoao.app",
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#FFFFFF"
      }
    },
    "plugins": [
      "expo-secure-store",
      "expo-gl",
      "expo-router",
      "expo-screen-orientation"
    ]
  }
}
```

### Comando de build

```bash
eas build --profile development --platform android
```

---

## 11. Backend: Preparação para Produção

### SQLite → PostgreSQL

- Prisma já suporta PostgreSQL — basta mudar `DATABASE_URL` no `.env`
- Connection pooling com `?pgbouncer=true` para escala
- Migrations existentes mantidas

### Game-service in-memory → Redis

- Socket.io Redis adapter (`@socket.io/redis-adapter`)
- Partilha de estado `GameRoom` entre instâncias via Redis
- Escala horizontal: múltiplos game-services atrás de load balancer

### JWT para mobile

- Backend precisa de devolver `token` no body do login (além do cookie actual)
- Adicionar `POST /api/auth/mobile-login` endpoint
- Verificar token nas API routes: `Authorization: Bearer <token>` (além do cookie)

---

## 12. Dependências Principais

### Produção

| Pacote | Função |
|--------|--------|
| expo | ~52.x |
| expo-router | File-based routing |
| nativewind | Tailwind para RN |
| react-native-reusables | UI components headless |
| zustand | Estado global |
| expo-secure-store | Armazenamento seguro do token |
| @react-native-async-storage/async-storage | Persistência |
| socket.io-client | Realtime |
| expo-gl | Contexto OpenGL (3D) |
| expo-three | Three.js bridge |
| three | Three.js |
| react-native-svg | Tabuleiro 2D |
| react-native-reanimated | Animações |
| expo-screen-orientation | Sensor de orientação |
| expo-blur | Glassmorphism |
| expo-haptics | Vibração háptica |
| expo-av | Efeitos sonoros |
| expo-font + @expo-google-fonts/poppins | Fonte Poppins |
| react-native-safe-area-context | Safe area |
| react-native-screens | Native screens |
| expo-status-bar | Status bar |
| expo-linking | Deep linking |

### Dev

| Pacote | Função |
|--------|--------|
| typescript | Tipagem |
| tailwindcss | CSS utilities |
| eas-cli | EAS Build |

---

## 13. Próximos Passos

1. ✅ Design aprovado pelo utilizador
2. ⬜ Escrever plano de implementação detalhado
3. ⬜ Scaffold do projecto Expo
4. ⬜ Implementar blocos (Auth → Navegação → UI → Game → etc.)
5. ⬜ Configurar EAS e fazer build de teste
