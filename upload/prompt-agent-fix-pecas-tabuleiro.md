# PROMPT PARA AGENT — Corrigir Peças da Base no Tabuleiro (GameScreen.tsx)

> Ficheiro-alvo: `GameScreen.tsx`, função `Board`. Este ficheiro é Next.js/React puro (Tailwind, shadcn/ui, framer-motion, lucide-react) — **não** é React Native. Este prompt é específico para esta versão web.

---

## 1. DIAGNÓSTICO — causa raiz do aspecto "amador" no tabuleiro

Dentro do loop de 225 células (`Array.from({length:15}).map(...)`), por volta da linha 1295:

```tsx
{isBaseInner && base && <BaseTokens player={basePlayerFor(base)} color={base} />}
```

`isBaseInner` é verdadeiro para um bloco de **4×4 = 16 células** por base (ex.: vermelho `r:1-4, c:1-4`). Isto faz com que `<BaseTokens />` — que desenha uma grelha 2×2 de 4 peões — seja renderizado **16 vezes** por cor, em vez de uma única vez. Resultado: até 64 círculos sobrepostos numa área que devia mostrar só 4 peças. É esta repetição a causa directa do efeito "textura de pontinhos" visível na screenshot.

Isto pode estar também a **sobrepor-se** a um sistema que já funciona bem: a mesma função já tem um mecanismo genérico de desenho de peças por célula (bloco `tokens.map(...)`, por volta da linha 1349), que usa `cellTokens` (calculado via `tokenToCoord`) e já trata correctamente de clique/selecção — `onSelectToken`, `isMovable`, anel dourado a pulsar. Se `tokenToCoord` já devolve coordenada válida para peças na base (`progress === -1`), essas peças **já estão a ser desenhadas de forma correcta e interactiva** por esse sistema, e o `<BaseTokens />` dentro do loop é ruído redundante por cima.

---

## 2. CORRECÇÃO — passo a passo

### Passo 1 — Confirmar comportamento de `tokenToCoord` para peças na base
Abrir `lib/ludo.ts` e verificar: `tokenToCoord(color, -1)` devolve uma coordenada `[r, c]` válida ou `null`?

### Caso A — devolve coordenada válida (mais provável — o hint "Toca numa peça destacada para mover!" já refere 4 opções, o que sugere que já há peças tocáveis nalgum sítio)
→ Basta **remover** a linha `{isBaseInner && base && <BaseTokens .../>}` de dentro do loop de células. O sistema `tokens.map` já desenha as 4 peças nas posições certas, já com clique e anel dourado. Testar imediatamente após remover — é provável que resolva sozinho.

### Caso B — devolve `null` (peças na base não têm coordenada no grid)
`<BaseTokens />` é necessário como única representação visual dessas peças, mas precisa de:
1. Ser desenhado **uma única vez por cor**, não uma vez por célula.
2. Ganhar a mesma interactividade que o outro sistema já tem (hoje `BaseTokens` não tem `onClick` nem verificação de `isMovable`).

Tirar `<BaseTokens />` do loop de células e desenhar como camada sobreposta ao tabuleiro, seguindo o mesmo padrão já usado por `trailDots`/`captureExplosions` mais abaixo no ficheiro (`position: absolute`, `left`/`top` em percentagem, relativo ao container `<div className="relative grid ...">`):

```tsx
{COLOR_SLOTS.map((color) => {
  const corner = BASE_CORNERS[color];
  const midRow = (corner.r0 + corner.r1) / 2;
  const midCol = (corner.c0 + corner.c1) / 2;
  return (
    <div
      key={`base-${color}`}
      className="absolute flex items-center justify-center"
      style={{
        left: `${((midCol + 0.5) / 15) * 100}%`,
        top: `${((midRow + 0.5) / 15) * 100}%`,
        width: "24%",
        height: "24%",
        transform: "translate(-50%, -50%)",
      }}
    >
      <BaseTokens
        player={basePlayerFor(color)}
        color={color}
        movableSet={movableSet}
        onSelectToken={onSelectToken}
      />
    </div>
  );
})}
```

Adaptar `BaseTokens` para aceitar `movableSet`/`onSelectToken` como props e aplicar `onClick` + `ring-2 ring-gold animate-pulse-gold` nas peças elegíveis — tal como o outro sistema de peças já faz. Colocar este bloco como **irmão** do `.map` das 225 células, depois dele, para que `left/top` em percentagem fique relativo ao tabuleiro inteiro.

---

## 3. POLIMENTO ADICIONAL (só depois do bug principal resolvido)

### 3.1 Área da base sem profundidade
`isBaseCell` pinta hoje o bloco inteiro do canto de forma uniforme e plana. Para aproximar da referência: reduzir a intensidade da cor nas células do perímetro (ex. `opacity-40` fora de `isBaseInner`) e manter a cor mais forte só na zona central onde ficam os peões — cria sensação de "moldura" em vez de bloco sólido. Um glow mais visível só no contorno exterior da base (não em cada célula individual) ajuda também.

### 3.2 Células do percurso demasiado vazias
As células normais do percurso (`path && !base && !home && "board-cell"`) não têm nenhum conteúdo visível — dependendo do que `.board-cell` já define em CSS, isto pode ler-se como uma faixa em branco em vez de um caminho com casas distintas. Mínimo recomendado: garantir borda subtil entre células (`border: 1px solid rgba(0,0,0,0.15)` ou semelhante). Numeração/numerais romanos são opcionais — não é crítico para a jogabilidade, já que as setas de entrada e estrelas de casa segura já comunicam a informação funcional.

---

## 4. NÃO QUEBRAR
- Setas de entrada (→ ↓ ← ↑), estrelas de casa segura (★) e o pinwheel/troféu no centro já estão bem implementados — não tocar nessa parte.
- `movableTokenIds`, `isMyTurn`, `onSelectToken` e o texto "Toca numa peça destacada para mover!" têm de continuar a funcionar exactamente como hoje.
- Testar com salas de 1, 2, 3 e 4 jogadores — confirmar que só aparecem peões das cores efectivamente ocupadas.

---

## 5. CHECKLIST FINAL
- [ ] Cada base mostra exactamente 4 peões — nunca mais, nunca em grelha repetida
- [ ] Peças na base continuam tocáveis quando é a vez do jogador e o dado as torna elegíveis
- [ ] Comparação lado-a-lado com a imagem de referência original
- [ ] Setas, estrelas e troféu central continuam a funcionar sem alteração
- [ ] `tsc` sem erros
