# PROMPT PARA AGENT — Redesign Visual: Ecrã "Sala de Jogo" (Tabuleiro Ludo)

> **Antes de colar este prompt no agent:** anexa também o screenshot de referência (a imagem do design final). O agent deve comparar visualmente o resultado com essa imagem antes de dar a tarefa como concluída.

---

## 0. CONTEXTO E OBJECTIVO

Este ecrã **já existe e já funciona** — lógica de jogo, dado, turnos, movimentação de peças, chat, tudo operacional. A tarefa aqui é **exclusivamente visual**: reestilizar a camada de apresentação (JSX + estilos) para bater certo com a imagem de referência, **sem tocar em**:

- lógica de jogo (cálculo de posições, movimentação de peças, regras do dado, validação de jogadas)
- gestão de estado (Zustand/Context/o que já estiver a ser usado)
- chamadas de rede/websocket/realtime
- props, handlers e contratos de dados já existentes

Este componente é **partilhado entre duas plataformas**: Expo/React Native (mobile, via Dev Client) e Next.js (web, via React Native Web). Por isso, regras de compatibilidade cross-platform aplicam-se a tudo o que se segue:

- usar **apenas primitivos do React Native** (`View`, `Text`, `Pressable`, `Image`, `ScrollView`) — nunca `div`, `button`, `span` directamente;
- evitar APIs exclusivas de browser (`window`, `document`) fora de um guard `Platform.OS === 'web'` já existente no projecto;
- qualquer biblioteca nova (gradientes, ícones, SVG) só deve ser introduzida depois de confirmado suporte em `react-native-web`;
- localizar e editar o **ficheiro fonte único partilhado** por mobile e web — não duplicar o componente para cada plataforma.

---

## 1. REGRAS NÃO-NEGOCIÁVEIS

1. Não adicionar dependências novas sem confirmar primeiro que não existe já algo equivalente no `package.json`.
2. TypeScript estrito — sem `any`.
3. Nenhum valor visível na imagem (nomes, prémio, contagens, tempo, ronda, etc.) pode ficar hardcoded — ver secção 6.
4. Testar visualmente em **ambas** as plataformas antes de considerar a tarefa concluída (`expo start` / Dev Client **e** `next dev`).
5. Se algo na imagem for ambíguo ou impossível de confirmar com certeza, preservar o comportamento/estrutura actual do componente em vez de inventar.

---

## 2. DESIGN TOKENS

### 2.1 Cores

| Token | Hex aproximado | Uso |
|---|---|---|
| `bg.base` | `#050507` | Fundo geral do ecrã |
| `bg.nebula` | `#7C3AED` @ 8–12% opacidade | Glow subtil nos cantos do fundo |
| `red.base` / `red.glow` | `#DC2626` / `rgba(220,38,38,0.5)` | Jogador 1 / base vermelha do tabuleiro |
| `green.base` / `green.glow` | `#16A34A` / `rgba(34,197,94,0.5)` | Jogador 2 / base verde / texto do prémio |
| `blue.base` / `blue.glow` | `#2563EB` / `rgba(59,130,246,0.5)` | Base azul do tabuleiro |
| `gold.base` / `gold.glow` | `#D97706` / `rgba(245,158,11,0.5)` | Jogador 3 / base dourada / "TU!" / cronómetro |
| `crown.gold` | `#FBBF24` | Ícone de coroa |
| `purple.base` / `purple.glow` | `#7C3AED` – `#9333EA` | Slot vazio / aura do dado / botão "Rolagens extras" |
| `board.cell` | `#F0E9D8` | Células cremes do percurso |
| `text.primary` | `#FFFFFF` | Texto principal |
| `text.secondary` | `#9CA3AF` | Texto secundário / legendas |

> Valores de referência — ajustar visualmente por comparação directa com o screenshot se o tom não bater exactamente.

### 2.2 Espaçamento & raios

- Escala de espaçamento base: `4 / 8 / 12 / 16 / 20 / 24`px
- Raio dos cartões de jogador: `16–18`px
- Raio das bases do tabuleiro (cantos): `20–24`px
- Raio das células do percurso: `4–6`px
- Botões/ícones da barra superior e inferior: circular ou `12`px

### 2.3 Tipografia

- Título da sala / "TU!" / valores grandes: bold (700), sans-serif arredondado
- Nome dos jogadores: semibold (600)
- Legendas/labels secundárias: regular (400), `text.secondary`

---

## 3. ESTRUTURA DO ECRÃ

### 3.1 Cabeçalho
- Esquerda: seta para trás (ícone simples, sem fundo)
- Centro: "Sala {codigoDaSala}" bold branco + ícone circular de informação ("i") logo a seguir
- Por baixo, centrado: "Prémio: " em cinza + "{valorPremio} Kz" bold verde (`green.base`)
- Direita: dois botões quadrados arredondados escuros (~40×40) — ícone de chat, ícone de menu (três pontos)

### 3.2 Cartões de Jogadores (linha horizontal, 4 slots)
Por cartão:
- Fundo escuro semi-transparente + borda com glow na cor do jogador (`red`/`green`/`gold`), ou `purple.glow` se vazio
- Avatar circular com anel colorido a condizer
- Coroa dourada sobreposta no canto superior-esquerdo do avatar **apenas para o dono/líder da sala**
- Nome bold branco
- Por baixo: ícone pequeno de bandeira/região + "{peçasEmCasa}/4"
- **Slot vazio:** ícone "+" num círculo roxo preenchido, "À espera..." em cinza por baixo, borda mais ténue

### 3.3 Tabuleiro (peça central)
Layout clássico em cruz (Ludo/Parchís):
- **4 bases nos cantos**: rectângulos arredondados grandes, borda + glow na cor respectiva (vermelho topo-esquerda, verde topo-direita, azul baixo-esquerda, dourado baixo-direita), cada uma com grelha 2×2 de peões 3D na cor da base
- **Braços do percurso**: células cremes (`board.cell`) com números/numerais romanos — **manter a numeração e ordem já existentes no código**, ajustar apenas a apresentação (fundo creme, texto escuro bold, bordas subtis entre células)
- Marcos "F" / casas seguras e cabeçalhos "FICHA": **preservar o mapeamento de cor por quadrante já definido no código**, só actualizar o tratamento visual (preenchimento, texto)
- **Centro**: 4 triângulos coloridos (um por jogador) em pinwheel a convergir no meio, com ícone de troféu dourado a marcar a chegada

### 3.4 Barra de Turno + Dado
- Esquerda: avatar do jogador da vez (coroa se for o líder), anel de glow na cor dele
- Ao lado: "Vez de" (pequeno, cinza) sobre "TU!" ou nome do jogador (grande, bold, `gold.base`), "Boa sorte! 🍀" pequeno verde por baixo
- Centro: dado 3D branco (pips do valor actual) sobre um glow radial roxo (`purple.glow`)
- Direita do dado: label "Rolagem" + badge circular roxo com o valor rolado; por baixo, botão pill roxo "🎲 Rolagens extras!"
- Extrema direita: grelha compacta de reacções (👍 🔥 😂 😮 ❤️ 🎉 + número), 2 colunas × 3 linhas

### 3.5 Navegação Inferior
5 itens espaçados uniformemente:
1. 📖 Regras
2. 🚪 Sair da sala
3. **Item central, visualmente elevado**: ícone de escudo/emblema + "{tempoRestante}" (âmbar) + "Rodada {actual}/{total}" (cinza, por baixo)
4. 👤➕ Convidar
5. ⚙️ Config.

---

## 4. EFEITOS VISUAIS
- Glow: `shadowColor` + `shadowOpacity` (~0.5–0.6) + `shadowRadius` (~12–16) no nativo; `box-shadow` equivalente no lado web — **testar directamente nas duas plataformas**, glows em RN Web às vezes não renderizam igual ao nativo
- Fundo: preto quase puro com glow roxo muito subtil a sair dos cantos (gradiente radial de baixíssima opacidade)
- Aura do dado: gradiente radial roxo por baixo/atrás do dado

---

## 5. ASSETS — ATENÇÃO
Os peões 3D, o dado, o troféu e as coroas têm acabamento brilhante/3D que **não é razoável recriar via CSS/código puro**. Antes de tentar desenhar de raiz:
1. Verificar se já existem estes assets na pasta de imagens do projecto
2. Se não existirem, usar placeholders simples (formas planas na cor certa) e sinalizar de volta que faltam os assets ilustrados finais
3. Não gerar aproximações via gradientes complexos a tentar imitar 3D — normalmente fica pior que um ícone flat simples

---

## 6. DADOS DINÂMICOS — NUNCA HARDCODAR
- Código/nome da sala, valor do prémio
- Jogadores: nome, avatar, cor atribuída, peças em casa, bandeira/região
- Slot(s) vazio(s) quando há menos de 4 jogadores
- Valor actual do dado / resultado da rolagem
- Jogador da vez
- Cronómetro / tempo restante
- Ronda actual / total de rondas
- Contadores de reacções

---

## 7. CHECKLIST FINAL (confirmar antes de terminar)
- [ ] Comparação lado-a-lado com a imagem de referência feita
- [ ] Cores batem com os tokens da secção 2
- [ ] Nenhum dado dinâmico foi hardcoded
- [ ] Testado no mobile (Expo Dev Client) **e** na web (Next.js)
- [ ] Nenhuma dependência nova adicionada sem verificação prévia
- [ ] `tsc` sem erros
- [ ] Lógica de jogo e handlers existentes intactos — nenhuma alteração fora da camada visual
