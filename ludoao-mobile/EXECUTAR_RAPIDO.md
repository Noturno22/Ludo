# 🎲 Executar LudoAO — Guia Rápido

> Tudo já instalado. Apenas iniciar.

---

## Ordem (3 terminais)

### 1️⃣ Servidor Next.js (API)

```bash
cd C:\opencode\LudoAO
npm run dev
```

> ✅ http://localhost:3000

### 2️⃣ Game Service (Socket.io)

```bash
cd C:\opencode\LudoAO\mini-services\game-service
npm run dev
```

> ✅ http://localhost:3003

### 3️⃣ Mobile App (Expo Dev Client)

```bash
cd C:\opencode\LudoAO\ludoao-mobile
npx expo start --dev-client -c
```

Depois de abrir o Metro:

```bash
# No terminal do Metro:
a    # Abrir no Android (dispositivo/emulador)
i    # Abrir no iOS (só macOS)
w    # Abrir no browser
```

---

## ⚠️ Importante

- Aguarde o servidor Next.js aparecer (`▲ Next.js ... localhost:3000`) antes de iniciar o mobile
- O Game Service tem de estar a correr **antes** do mobile se ligar
- Emulador Android usa `10.0.2.2` automaticamente para aceder ao servidor local
- Dispositivo físico: configurar IP manualmente em `ludoao-mobile/.env`

---

## Credenciais Demo

| Email | Senha |
|---|---|
| mestre@nti.com | demo1234 |
| rainha@nti.com | demo1234 |
| leao@nti.com | demo1234 |
| tigre@nti.com | demo1234 |

---

## Portas

| Serviço | Porta |
|---|---|
| Next.js (API + Web) | 3000 |
| Game Service (Socket) | 3003 |
| Expo (Mobile) | 8081 |
