# 🎲 LudoAO Mobile — Como Executar com o Servidor

> Guia passo a passo para executar a aplicação mobile **LudoAO** com todos os servidores necessários.

---

## 📋 Índice

1. [Pré-requisitos](#1-pré-requisitos)
2. [Visão Geral da Arquitetura](#2-visão-geral-da-arquitetura)
3. [Passo 1 — Servidor Next.js (API + Web)](#3-passo-1--servidor-nextjs-api--web)
4. [Passo 2 — Game Service (Socket.io)](#4-passo-2--game-service-socketio)
5. [Passo 3 — Mobile App (Expo)](#5-passo-3--mobile-app-expo)
6. [Resumo dos Comandos](#6-resumo-dos-comandos)
7. [Credenciais Demo](#7-credenciais-demo)
8. [Resolução de Problemas](#8-resolução-de-problemas)

---

## 1. Pré-requisitos

| Ferramenta | Versão Mínima | Como Verificar                  |
|------------|---------------|---------------------------------|
| **Node.js** | 20+           | `node --version`                |
| **Bun**     | 1.3+          | `bun --version`                 |
| **Git**     | —             | `git --version`                 |
| **Expo CLI**| —             | `npx expo --version`            |
| **Android/iOS emulador** | —    | *(opcional, para testes mobile)* |

> ⚡ **Bun é recomendado** para o servidor Next.js e Game Service por ser significativamente mais rápido que npm/pnpm.

---

## 2. Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CLIENTE (Mobile / Browser)                       │
│                                                                         │
│   ludoao-mobile/                                                        │
│   ├── Expo (React Native)                                               │
│   ├── Socket.io Client  ←→  Game Service (porta 3003)                   │
│   └── API Client        ←→  Next.js Server (porta 3000)                 │
│                                                                         │
└────────────────────────────┬────────────────────────────────────────────┘
                             │
              ┌──────────────┴───────────────┐
              │                              │
              ▼ HTTP (porta 3000)            ▼ WebSocket (porta 3003)
┌─────────────────────────────┐   ┌──────────────────────────────────────┐
│  Servidor Next.js (./)      │   │  Game Service                        │
│                             │   │  (./mini-services/game-service/)     │
│  - API Routes (/api/*)      │   │                                      │
│  - Autenticação JWT         │   │  - Socket.io server                  │
│  - Prisma + SQLite          │   │  - Estado de jogo em memória         │
│  - Carteira / Transações    │   │  - Salas, turnos, chat, livestreams  │
│  - Ranking / KYC / etc.     │   │                                      │
└─────────────────────────────┘   └──────────────────────────────────────┘
```

**Os 3 processos têm de estar a correr em simultâneo:**

| Processo            | Localização                          | Porta | Tipo            |
|---------------------|--------------------------------------|-------|-----------------|
| Servidor Next.js    | `C:\opencode\LudoAO\`               | 3000  | HTTP + API      |
| Game Service        | `C:\opencode\LudoAO\mini-services\game-service\` | 3003 | WebSocket |
| Mobile App (Expo)   | `C:\opencode\LudoAO\ludoao-mobile\` | 8081  | React Native    |

---

## 3. Passo 1 — Servidor Next.js (API + Web)

O servidor Next.js fornece toda a API REST, autenticação, base de dados e interface web.

### 3.1 Instalar dependências

```bash
cd C:\opencode\LudoAO
bun install
```

### 3.2 Configurar base de dados

```bash
# Sincronizar o schema Prisma com o SQLite
bun run db:push

# (Opcional) Popular com dados de demonstração
bun run prisma/seed.ts
```

### 3.3 Iniciar o servidor

```bash
bun run dev
```

> ✅ O servidor estará disponível em **http://localhost:3000**
>
> ✅ A API responde em **http://localhost:3000/api/...**
>
> ✅ Para verificar: abrir http://localhost:3000 no browser

---

## 4. Passo 2 — Game Service (Socket.io)

O Game Service gere o estado de jogo em tempo real (salas, turnos, dado, chat, livestreams).

### 4.1 Instalar dependências

```bash
cd C:\opencode\LudoAO\mini-services\game-service
bun install
```

### 4.2 Iniciar o serviço

```bash
bun run dev
```

> ✅ O Game Service estará disponível em **http://localhost:3003**
>
> ✅ Aceita ligações WebSocket dos clientes mobile
>
> ⚠️ **Importante**: Este serviço tem de estar a correr **antes** de o mobile tentar ligar-se.

---

## 5. Passo 3 — Mobile App (Expo)

A aplicação mobile React Native feita com Expo.

### 5.1 Instalar dependências

```bash
cd C:\opencode\LudoAO\ludoao-mobile
bun install
```

### 5.2 Configurar variáveis de ambiente

As URLs dos servidores são configuradas via variáveis de ambiente no ficheiro `.env` (a criar) ou directamente no código:

| Variável               | Default                  | Descrição                 |
|------------------------|--------------------------|---------------------------|
| `EXPO_PUBLIC_API_URL`  | `http://10.0.2.2:3000`   | URL do servidor Next.js   |
| `EXPO_PUBLIC_SOCKET_URL` | `http://10.0.2.2:3003` | URL do Game Service       |

> **Nota sobre `10.0.2.2`**: Este é o IP especial do emulador Android para aceder ao `localhost` da máquina anfitriã.
>
> - **Emulador Android**: `http://10.0.2.2:3000` (funciona automaticamente)
> - **Dispositivo físico / iOS Simulator**: Substituir pelo IP da máquina local, ex: `http://192.168.1.100:3000`
> - **Web (expo start --web)**: `http://localhost:3000`

Crie um ficheiro `.env` na raiz de `ludoao-mobile/`:

```env
# Para emulador Android (default — não precisa de alterar)
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000
EXPO_PUBLIC_SOCKET_URL=http://10.0.2.2:3003
```

### 5.3 Iniciar a aplicação

```bash
# Iniciar o servidor de desenvolvimento Expo
bun start
```

Isto abre o **Expo Dev Tools** no browser. A partir daí pode:

| Opção          | Comando                     | Descrição                                      |
|----------------|-----------------------------|------------------------------------------------|
| **Web**        | `bun run web`               | Abre no browser (desenvolvimento rápido)       |
| **Android**    | `bun run android`           | Abre no emulador Android                       |
| **iOS**        | `bun run ios`               | Abre no simulador iOS (só macOS)               |
| **Scan QR**    | —                           | Escaneia o QR code com o app Expo Go no telemóvel |

> 💡 **Recomendado para desenvolvimento**: Use `bun run web` para testar rapidamente no browser, uma vez que o Expo suporta web.

---

## 6. Resumo dos Comandos

Abra **3 terminais** diferentes e execute:

### Terminal 1 — Servidor Next.js (API + Web)

```bash
cd C:\opencode\LudoAO
bun install
bun run db:push
bun run dev
```

### Terminal 2 — Game Service (Socket.io)

```bash
cd C:\opencode\LudoAO\mini-services\game-service
bun install
bun run dev
```

### Terminal 3 — Mobile App (Expo)

```bash
cd C:\opencode\LudoAO\ludoao-mobile
bun install
bun start
# ou diretamente: bun run web
```

### Ordem de inicialização recomendada

1. 🥇 **Servidor Next.js** (Terminal 1) — aguardar até aparecer `▲ Next.js ... localhost:3000`
2. 🥈 **Game Service** (Terminal 2) — aguardar até aparecer `⚡ Game Service running on port 3003`
3. 🥉 **Mobile App** (Terminal 3) — iniciar depois dos servidores estarem prontos

---

## 7. Credenciais Demo

O servidor inclui contas de demonstração pré-criadas (via seed):

| Email              | Username     | Senha     |
|--------------------|--------------|-----------|
| mestre@nti.com     | MestreLudo   | demo1234  |
| rainha@nti.com     | RainhaDice   | demo1234  |
| tigre@nti.com      | TigreForte   | demo1234  |
| leao@nti.com       | LeaoDourado  | demo1234  |
| fox@nti.com        | RapidoFox    | demo1234  |

> Também pode **criar uma nova conta** no ecrã de registo — recebe **25.000 Kz** de bónus de boas-vindas.

---

## 8. Resolução de Problemas

### "Cannot connect to server" / "Network request failed"

- ✅ Verifique se o **Servidor Next.js** está a correr em `http://localhost:3000`
- ✅ Verifique se o **Game Service** está a correr em `http://localhost:3003`
- ✅ Confirme os IPs nas variáveis de ambiente:
  - Emulador Android → `10.0.2.2` (localhost do anfitrião)
  - iOS Simulator → `localhost`
  - Dispositivo físico → IP da máquina na rede local (ex: `192.168.1.x`)
- ✅ Verifique se a firewall não está a bloquear as portas 3000 e 3003

### "Socket connection failed"

- ✅ Execute primeiro `bun run dev` no `mini-services/game-service/`
- ✅ Confirme que o socket está a usar `transports: ["websocket"]` (já configurado no código)
- ✅ Verifique se não há outro processo na porta 3003

### "PrismaClientInitializationError"

- ✅ Execute `bun run db:push` na raiz do projecto
- ✅ Verifique se o caminho em `.env` está correcto: `DATABASE_URL="file:./db/custom.db"`

### "Module not found" / Dependency errors

```bash
# Reinstalar dependências do zero
cd C:\opencode\LudoAO
rm -rf node_modules
bun install

cd mini-services\game-service
rm -rf node_modules
bun install

cd ..\..\ludoao-mobile
rm -rf node_modules
bun install
```

### Porta já em uso

```bash
# Encontrar processo na porta 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Encontrar processo na porta 3003
netstat -ano | findstr :3003
taskkill /PID <PID> /F
```

---

> **Dica**: Durante o desenvolvimento, pode usar `bun run start` no mobile com `--web` para testar rapidamente as funcionalidades no browser sem precisar de emulador ou dispositivo físico.
