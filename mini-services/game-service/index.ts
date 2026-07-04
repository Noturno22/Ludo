import { createServer } from 'http'
import { Server, Socket } from 'socket.io'

// ============================================================
// Tipos — 4 peças por jogador (modelagem completa do Ludo)
// ============================================================
interface Token { id: number; progress: number } // -1 base, 0-50 path, 51-55 stretch, 56 finished

interface RoomPlayer {
  socketId: string
  userId: string
  username: string
  avatar: string
  color: 'red' | 'green' | 'yellow' | 'blue'
  isHost: boolean
  isReady: boolean
  tokens: Token[]          // 4 peças
  consecutiveSixes: number // regra dos 3 seis
}

interface GameRoom {
  id: string
  name: string
  betAmount: number
  maxPlayers: number
  status: 'WAITING' | 'COUNTDOWN' | 'PLAYING' | 'FINISHED'
  players: Map<string, RoomPlayer>   // socketId → player
  currentTurn: string | null         // socketId
  diceValue: number | null
  diceRolled: boolean
  movableTokenIds: number[]          // peças que o jogador atual pode mover
  countdownEndsAt?: number
  turnEndsAt?: number
  winnerId?: string | null
  createdAt: number
  chatMessages: ChatMsg[]
  prizePool: number
  /** Last 20 dice/move events for replay purposes. */
  moveHistory: MoveRecord[]
  /** Set of socketIds currently spectating (not playing). */
  spectators: Set<string>
}

interface ChatMsg {
  id: string
  userId: string
  username: string
  avatar: string
  content: string
  type: 'USER' | 'SYSTEM' | 'EMOTE'
  timestamp: number
}

interface MoveRecord {
  /** ISO timestamp of the move */
  t: number
  /** socketId of the player who moved */
  socketId: string
  /** userId of the player who moved */
  userId: string
  /** username of the player who moved */
  username: string
  /** color of the moving player */
  color: string
  /** dice value rolled in this turn */
  dice: number
  /** token id that was moved (-1 if no move was made / pass) */
  tokenId: number
  /** progress of the token after the move (-1 = base, 56 = finished) */
  progress: number
  /** was an opponent token captured on this move? */
  captured: boolean
  /** list of captured tokens (color, tokenId, ownerUsername) — empty if none */
  capturedTokens: Array<{ color: string; tokenId: number; username: string; socketId: string }>
}

interface LiveViewer {
  socketId: string
  userId: string
  username: string
  avatar: string
  donation: number
}

interface LiveStream {
  id: string
  title: string
  streamerId: string
  streamerUsername: string
  streamerAvatar: string
  viewers: Map<string, LiveViewer>
  chatMessages: ChatMsg[]
  isLive: boolean
}

// ============================================================
// Constantes do tabuleiro (espelho de src/lib/ludo.ts)
// ============================================================
const PATH_LENGTH = 52
const HOME_STRETCH_LENGTH = 5
const COLOR_START: Record<string, number> = { red: 0, green: 13, yellow: 26, blue: 39 }
const SAFE_SQUARES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47])

// ============================================================
// Estado em memória
// ============================================================
const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000,
})

const rooms = new Map<string, GameRoom>()
const streams = new Map<string, LiveStream>()
const socketToRoom = new Map<string, string>()
const socketToStream = new Map<string, string>()
const socketToUser = new Map<string, { userId: string; username: string; avatar: string }>()
/** Sockets that joined a room as spectators (not players). socketId → roomId */
const socketToSpectatedRoom = new Map<string, string>()

const COLORS = ['red', 'green', 'yellow', 'blue'] as const
const genId = () => Math.random().toString(36).slice(2, 11)

function createTokens(): Token[] {
  return [
    { id: 0, progress: -1 },
    { id: 1, progress: -1 },
    { id: 2, progress: -1 },
    { id: 3, progress: -1 },
  ]
}

function countFinished(t: Token[]): number { return t.filter((x) => x.progress === 56).length }
function countAtBase(t: Token[]): number { return t.filter((x) => x.progress === -1).length }

/**
 * Tokens que o jogador pode mover com o valor do dado atual.
 */
function getMovableTokens(tokens: Token[], dice: number): number[] {
  const movable: number[] = []
  for (const t of tokens) {
    if (t.progress === 56) continue
    if (t.progress === -1) {
      if (dice === 6) movable.push(t.id)
    } else if (t.progress + dice <= 56) {
      movable.push(t.id)
    }
  }
  return movable
}

/**
 * Índice absoluto (0..51) da peça no PATH. Retorna null se a peça não
 * estiver no caminho principal (base / home-stretch / finished).
 */
function tokenPathIndex(color: string, progress: number): number | null {
  if (progress < 0 || progress > 50) return null
  return (COLOR_START[color] + progress) % PATH_LENGTH
}

function broadcastRoomState(room: GameRoom) {
  io.to(`room:${room.id}`).emit('room:state', serializeRoom(room))
}

function serializeRoom(room: GameRoom) {
  return {
    id: room.id,
    name: room.name,
    betAmount: room.betAmount,
    maxPlayers: room.maxPlayers,
    status: room.status,
    currentTurn: room.currentTurn,
    diceValue: room.diceValue,
    diceRolled: room.diceRolled,
    movableTokenIds: room.movableTokenIds,
    countdownEndsAt: room.countdownEndsAt,
    turnEndsAt: room.turnEndsAt,
    winnerId: room.winnerId,
    prizePool: room.prizePool,
    players: Array.from(room.players.values()).map((p) => ({
      socketId: p.socketId,
      userId: p.userId,
      username: p.username,
      avatar: p.avatar,
      color: p.color,
      isHost: p.isHost,
      isReady: p.isReady,
      tokens: p.tokens,
      tokensAtBase: countAtBase(p.tokens),
      tokensFinished: countFinished(p.tokens),
    })),
    chatMessages: room.chatMessages.slice(-50),
  }
}

function sysMsg(content: string, avatar = '🎮'): ChatMsg {
  return {
    id: genId(),
    userId: 'system',
    username: 'Sistema',
    avatar,
    content,
    type: 'SYSTEM',
    timestamp: Date.now(),
  }
}

function startCountdown(room: GameRoom) {
  room.status = 'COUNTDOWN'
  room.countdownEndsAt = Date.now() + 3000
  broadcastRoomState(room)
  setTimeout(() => {
    if (room.status !== 'COUNTDOWN') return
    room.status = 'PLAYING'
    const first = Array.from(room.players.values())[0]
    if (first) {
      room.currentTurn = first.socketId
      room.turnEndsAt = Date.now() + 30000
    }
    broadcastRoomState(room)
    io.to(`room:${room.id}`).emit('chat:message', sysMsg('🏁 O jogo começou! Boa sorte a todos!'))
  }, 3000)
}

function nextTurn(room: GameRoom) {
  const players = Array.from(room.players.values())
  if (players.length === 0) return
  const idx = players.findIndex((p) => p.socketId === room.currentTurn)
  const next = players[(idx + 1) % players.length]
  room.currentTurn = next.socketId
  room.diceValue = null
  room.diceRolled = false
  room.movableTokenIds = []
  room.turnEndsAt = Date.now() + 30000
  broadcastRoomState(room)
}

function checkWinner(room: GameRoom): boolean {
  for (const p of room.players.values()) {
    if (countFinished(p.tokens) >= 4) {
      room.winnerId = p.userId
      room.status = 'FINISHED'
      io.to(`room:${room.id}`).emit('chat:message', sysMsg(
        `🏆 ${p.username} venceu a partida e levou ${room.prizePool.toLocaleString('pt-AO')} Kz!`,
        '🏆'
      ))
      io.to(`room:${room.id}`).emit('game:winner', {
        userId: p.userId,
        username: p.username,
        avatar: p.avatar,
        prizePool: room.prizePool,
        roomName: room.name,
        // Include the move history so clients can save a replay
        moves: room.moveHistory,
      })
      broadcastRoomState(room)
      return true
    }
  }
  return false
}

/**
 * Executa o movimento de uma peça: soltar da base, avançar no caminho,
 * capturar adversários, entrar na home-stretch, finalizar.
 * Retorna `{ extraTurn }` indicando se o jogador ganha turno extra.
 */
function executeMove(
  room: GameRoom,
  player: RoomPlayer,
  tokenId: number,
  dice: number
): { extraTurn: boolean; captured: boolean; finished: boolean; capturedTokens: Array<{ color: string; tokenId: number; username: string; socketId: string }> } {
  const token = player.tokens.find((t) => t.id === tokenId)
  if (!token) return { extraTurn: false, captured: false, finished: false, capturedTokens: [] }

  let captured = false
  let finished = false
  const capturedTokens: Array<{ color: string; tokenId: number; username: string; socketId: string }> = []

  if (token.progress === -1) {
    // Soltar peça da base (requer 6)
    token.progress = 0
  } else {
    const newProgress = token.progress + dice
    if (newProgress > 56) {
      // não pode ultrapassar o fim — não deveria chegar aqui pois getMovableTokens filtra
      return { extraTurn: false, captured: false, finished: false, capturedTokens: [] }
    }
    token.progress = newProgress

    if (newProgress === 56) {
      finished = true
    } else if (token.progress <= 50) {
      // Continua no caminho principal — verifica captura
      const myPathIdx = tokenPathIndex(player.color, token.progress)
      if (myPathIdx !== null && !SAFE_SQUARES.has(myPathIdx)) {
        for (const other of room.players.values()) {
          if (other.socketId === player.socketId) continue
          for (const ot of other.tokens) {
            if (ot.progress < 0 || ot.progress > 50) continue
            const oPathIdx = tokenPathIndex(other.color, ot.progress)
            if (oPathIdx === myPathIdx) {
              ot.progress = -1 // capturada → volta à base
              captured = true
              capturedTokens.push({
                color: other.color,
                tokenId: ot.id,
                username: other.username,
                socketId: other.socketId,
              })
              io.to(`room:${room.id}`).emit('chat:message', sysMsg(
                `💥 ${player.username} capturou uma peça de ${other.username}!`,
                '💥'
              ))
            }
          }
        }
      }
    }
  }

  // Emite animação do movimento
  io.to(`room:${room.id}`).emit('game:move-update', {
    socketId: player.socketId,
    userId: player.userId,
    username: player.username,
    color: player.color,
    tokenId,
    progress: token.progress,
    tokens: player.tokens,
    captured,
    capturedTokens,
    finished,
  })

  // Update the most recent MoveRecord with the actual tokenId/progress
  const last = room.moveHistory[room.moveHistory.length - 1]
  if (last && last.socketId === player.socketId && last.tokenId === -1) {
    last.tokenId = tokenId
    last.progress = token.progress
    last.captured = captured
  }

  if (finished) {
    io.to(`room:${room.id}`).emit('chat:message', sysMsg(
      `🏁 ${player.username} terminou uma peça! (${countFinished(player.tokens)}/4)`,
      '🏁'
    ))
  }

  // Turno extra: tirou 6, capturou, ou finalizou peça
  const extraTurn = dice === 6 || captured || finished
  return { extraTurn, captured, finished, capturedTokens }
}

// ============================================================
// Socket handlers
// ============================================================
io.on('connection', (socket: Socket) => {
  console.log(`[socket] connected: ${socket.id}`)

  // ---------- USER IDENTITY ----------
  socket.on('user:identify', (data: { userId: string; username: string; avatar: string }) => {
    socketToUser.set(socket.id, data)
  })

  // ---------- ROOM: JOIN ----------
  socket.on('room:join', (data: { roomId: string; userId: string; username: string; avatar: string; isHost?: boolean }) => {
    let room = rooms.get(data.roomId)
    if (!room) {
      room = {
        id: data.roomId,
        name: `Sala ${data.roomId.slice(0, 4)}`,
        betAmount: 1000,
        maxPlayers: 4,
        status: 'WAITING',
        players: new Map(),
        currentTurn: null,
        diceValue: null,
        diceRolled: false,
        movableTokenIds: [],
        createdAt: Date.now(),
        chatMessages: [],
        prizePool: 0,
        moveHistory: [],
        spectators: new Set(),
      }
      rooms.set(data.roomId, room)
    }

    // Se o jogador já está na sala (reconexão), apenas atualiza socketId
    const existing = Array.from(room.players.values()).find((p) => p.userId === data.userId)
    if (existing) {
      room.players.delete(existing.socketId)
      existing.socketId = socket.id
      room.players.set(socket.id, existing)
      socketToRoom.set(socket.id, data.roomId)
      socket.join(`room:${data.roomId}`)
      socketToUser.set(socket.id, { userId: data.userId, username: data.username, avatar: data.avatar })
      broadcastRoomState(room)
      return
    }

    if (room.players.size >= room.maxPlayers) {
      socket.emit('room:error', { message: 'Sala cheia' })
      return
    }

    const usedColors = Array.from(room.players.values()).map((p) => p.color)
    const color = COLORS.find((c) => !usedColors.includes(c)) || COLORS[room.players.size]
    const isHost = data.isHost || room.players.size === 0

    const player: RoomPlayer = {
      socketId: socket.id,
      userId: data.userId,
      username: data.username,
      avatar: data.avatar,
      color,
      isHost,
      isReady: isHost,
      tokens: createTokens(),
      consecutiveSixes: 0,
    }
    room.players.set(socket.id, player)
    socketToRoom.set(socket.id, data.roomId)
    socket.join(`room:${data.roomId}`)
    socketToUser.set(socket.id, { userId: data.userId, username: data.username, avatar: data.avatar })

    const welcome = sysMsg(`${data.username} entrou na sala.`)
    room.chatMessages.push(welcome)
    io.to(`room:${data.roomId}`).emit('chat:message', welcome)
    broadcastRoomState(room)
  })

  // ---------- ROOM: READY ----------
  socket.on('room:ready', () => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    const player = room.players.get(socket.id)
    if (!player) return
    player.isReady = !player.isReady
    broadcastRoomState(room)

    const allReady = Array.from(room.players.values()).every((p) => p.isReady)
    if (allReady && room.players.size >= 2 && room.status === 'WAITING') {
      room.prizePool = room.betAmount * room.players.size
      startCountdown(room)
    }
  })

  // ---------- ROOM: LEAVE ----------
  socket.on('room:leave', () => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    const player = room.players.get(socket.id)
    if (player) {
      room.players.delete(socket.id)
      room.chatMessages.push(sysMsg(`${player.username} saiu da sala.`))
    }
    socket.leave(`room:${roomId}`)
    socketToRoom.delete(socket.id)

    if (room.players.size === 0) {
      rooms.delete(roomId)
    } else {
      if (player?.isHost) {
        const next = Array.from(room.players.values())[0]
        next.isHost = true
      }
      if (room.currentTurn === socket.id) {
        nextTurn(room)
      } else {
        broadcastRoomState(room)
      }
    }
  })

  // ---------- CHAT ----------
  socket.on('chat:send', (data: { content: string }) => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    const user = socketToUser.get(socket.id)
    if (!user) return
    const content = String(data.content || '').trim().slice(0, 500)
    if (!content) return
    const msg: ChatMsg = {
      id: genId(), userId: user.userId, username: user.username, avatar: user.avatar,
      content, type: 'USER', timestamp: Date.now(),
    }
    room.chatMessages.push(msg)
    io.to(`room:${roomId}`).emit('chat:message', msg)
  })

  socket.on('chat:emote', (data: { emote: string }) => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    const user = socketToUser.get(socket.id)
    if (!user) return
    const msg: ChatMsg = {
      id: genId(), userId: user.userId, username: user.username, avatar: user.avatar,
      content: data.emote, type: 'EMOTE', timestamp: Date.now(),
    }
    room.chatMessages.push(msg)
    io.to(`room:${roomId}`).emit('chat:message', msg)
  })

  // ---------- ROOM: SPECTATE ----------
  // A spectator joins the room socket-room and receives the current state
  // but is NOT added to the players map. They can chat but cannot move.
  socket.on('room:spectate', (data: { roomId: string; userId: string; username: string; avatar: string }) => {
    const room = rooms.get(data.roomId)
    if (!room) {
      socket.emit('room:error', { message: 'Sala não encontrada' })
      return
    }
    socket.join(`room:${data.roomId}`)
    socketToSpectatedRoom.set(socket.id, data.roomId)
    socketToUser.set(socket.id, { userId: data.userId, username: data.username, avatar: data.avatar })
    room.spectators.add(socket.id)
    // Send current room state to the new spectator
    socket.emit('room:state', serializeRoom(room))
    // Broadcast a system message
    const msg = sysMsg(`👁️ ${data.username} está a assistir.`)
    room.chatMessages.push(msg)
    io.to(`room:${data.roomId}`).emit('chat:message', msg)
  })

  // ---------- GAME: REACTION (emote overlay) ----------
  socket.on('game:reaction', (data: { emoji: string }) => {
    const roomId = socketToRoom.get(socket.id) || socketToSpectatedRoom.get(socket.id)
    if (!roomId) return
    const user = socketToUser.get(socket.id)
    if (!user) return
    io.to(`room:${roomId}`).emit('game:reaction', {
      emoji: String(data.emoji || '').slice(0, 8),
      userId: user.userId,
      username: user.username,
    })
  })

  // ---------- GLOBAL: ONLINE PLAYERS ----------
  socket.on('global:online-players', () => {
    const list = Array.from(socketToUser.values()).slice(0, 50).map((u) => ({
      userId: u.userId,
      username: u.username,
      avatar: u.avatar,
    }))
    socket.emit('global:online-players', {
      onlineCount: socketToUser.size,
      players: list,
    })
  })

  // ---------- GAME: ROLL DICE ----------
  socket.on('game:roll', () => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.status !== 'PLAYING') return
    if (room.currentTurn !== socket.id) {
      socket.emit('game:error', { message: 'Não é a tua vez' })
      return
    }
    if (room.diceRolled) {
      socket.emit('game:error', { message: 'Já rolou o dado. Escolhe uma peça!' })
      return
    }
    const player = room.players.get(socket.id)
    if (!player) return

    const value = Math.floor(Math.random() * 6) + 1
    room.diceValue = value
    room.diceRolled = true
    room.turnEndsAt = Date.now() + 15000 // tempo para escolher peça

    // Calcula peças movimentáveis
    room.movableTokenIds = getMovableTokens(player.tokens, value)

    // Log dice roll for replay (we'll fill in tokenId when the move executes)
    const moveRec: MoveRecord = {
      t: Date.now(),
      socketId: socket.id,
      userId: player.userId,
      username: player.username,
      color: player.color,
      dice: value,
      tokenId: -1,
      progress: -2, // marker: dice rolled, no move yet
      captured: false,
    }
    room.moveHistory.push(moveRec)
    if (room.moveHistory.length > 20) room.moveHistory = room.moveHistory.slice(-20)

    // Regra dos 3 seis seguidos
    if (value === 6) {
      player.consecutiveSixes += 1
      if (player.consecutiveSixes >= 3) {
        // 3 seis = perde a vez
        io.to(`room:${roomId}`).emit('chat:message', sysMsg(
          `😵 ${player.username} tirou 3 seis seguidos e perde a vez!`
        ))
        player.consecutiveSixes = 0
        room.diceRolled = false
        room.diceValue = null
        room.movableTokenIds = []
        io.to(`room:${roomId}`).emit('game:dice', { value, rolledBy: socket.id, movableTokenIds: [] })
        nextTurn(room)
        return
      }
    } else {
      player.consecutiveSixes = 0
    }

    io.to(`room:${roomId}`).emit('game:dice', {
      value,
      rolledBy: socket.id,
      movableTokenIds: room.movableTokenIds,
    })

    // Se não há peças movimentáveis, passa a vez automaticamente
    if (room.movableTokenIds.length === 0) {
      io.to(`room:${roomId}`).emit('chat:message', sysMsg(
        `${player.username} não tem jogadas possíveis com ${value}.`
      ))
      // Pequeno delay para o jogador ver o dado
      setTimeout(() => {
        if (room.status !== 'PLAYING') return
        if (room.currentTurn !== socket.id) return
        room.diceRolled = false
        room.diceValue = null
        room.movableTokenIds = []
        nextTurn(room)
      }, 1500)
      return
    }

    // Se só há 1 peça movimentável, executa automaticamente
    if (room.movableTokenIds.length === 1) {
      const autoId = room.movableTokenIds[0]
      setTimeout(() => {
        if (room.status !== 'PLAYING') return
        if (room.currentTurn !== socket.id) return
        if (!room.diceRolled) return
        const result = executeMove(room, player, autoId, value)
        player.consecutiveSixes = result.extraTurn && value === 6 ? player.consecutiveSixes : player.consecutiveSixes
        if (checkWinner(room)) return
        room.diceRolled = false
        room.diceValue = null
        room.movableTokenIds = []
        if (result.extraTurn) {
          room.turnEndsAt = Date.now() + 30000
          broadcastRoomState(room)
        } else {
          nextTurn(room)
        }
      }, 800)
      return
    }

    broadcastRoomState(room)
  })

  // ---------- GAME: SELECT TOKEN ----------
  socket.on('game:select', (data: { tokenId: number }) => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.status !== 'PLAYING') return
    if (room.currentTurn !== socket.id) {
      socket.emit('game:error', { message: 'Não é a tua vez' })
      return
    }
    if (!room.diceRolled || !room.diceValue) {
      socket.emit('game:error', { message: 'Lança o dado primeiro!' })
      return
    }
    const player = room.players.get(socket.id)
    if (!player) return

    const tokenId = Number(data.tokenId)
    if (!room.movableTokenIds.includes(tokenId)) {
      socket.emit('game:error', { message: 'Peça inválida para este dado' })
      return
    }

    const result = executeMove(room, player, tokenId, room.diceValue)
    if (checkWinner(room)) return

    room.diceRolled = false
    room.diceValue = null
    room.movableTokenIds = []

    if (result.extraTurn) {
      room.turnEndsAt = Date.now() + 30000
      broadcastRoomState(room)
    } else {
      nextTurn(room)
    }
  })

  // ---------- GAME: PASS TURN ----------
  socket.on('game:pass', () => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.status !== 'PLAYING') return
    if (room.currentTurn !== socket.id) return
    room.diceRolled = false
    room.diceValue = null
    room.movableTokenIds = []
    nextTurn(room)
  })

  // ---------- LIVE STREAM ----------
  socket.on('stream:join', (data: { streamId: string; userId: string; username: string; avatar: string }) => {
    let stream = streams.get(data.streamId)
    if (!stream) {
      stream = {
        id: data.streamId,
        title: `Live de ${data.username}`,
        streamerId: data.userId,
        streamerUsername: data.username,
        streamerAvatar: data.avatar,
        viewers: new Map(),
        chatMessages: [],
        isLive: true,
      }
      streams.set(data.streamId, stream)
    }
    stream.viewers.set(socket.id, {
      socketId: socket.id,
      userId: data.userId,
      username: data.username,
      avatar: data.avatar,
      donation: 0,
    })
    socketToStream.set(socket.id, data.streamId)
    socket.join(`stream:${data.streamId}`)
    socket.emit('stream:state', {
      viewerCount: stream.viewers.size,
      messages: stream.chatMessages.slice(-50),
    })
    io.to(`stream:${data.streamId}`).emit('stream:viewer-count', { count: stream.viewers.size })
  })

  socket.on('stream:chat', (data: { content: string }) => {
    const streamId = socketToStream.get(socket.id)
    if (!streamId) return
    const stream = streams.get(streamId)
    if (!stream) return
    const user = socketToUser.get(socket.id)
    if (!user) return
    const msg: ChatMsg = {
      id: genId(), userId: user.userId, username: user.username, avatar: user.avatar,
      content: String(data.content || '').slice(0, 300), type: 'USER', timestamp: Date.now(),
    }
    stream.chatMessages.push(msg)
    io.to(`stream:${streamId}`).emit('stream:chat:message', msg)
  })

  socket.on('stream:donate', (data: { amount: number }) => {
    const streamId = socketToStream.get(socket.id)
    if (!streamId) return
    const stream = streams.get(streamId)
    if (!stream) return
    const user = socketToUser.get(socket.id)
    if (!user) return
    const amount = Math.max(1, Number(data.amount) || 0)
    const msg: ChatMsg = {
      id: genId(), userId: user.userId, username: user.username, avatar: user.avatar,
      content: `💰 Doou ${amount.toLocaleString('pt-AO')} Kz!`, type: 'EMOTE', timestamp: Date.now(),
    }
    stream.chatMessages.push(msg)
    io.to(`stream:${streamId}`).emit('stream:chat:message', msg)
    io.to(`stream:${streamId}`).emit('stream:donation', {
      from: user.username, avatar: user.avatar, amount,
    })
  })

  socket.on('stream:leave', () => {
    const streamId = socketToStream.get(socket.id)
    if (!streamId) return
    const stream = streams.get(streamId)
    if (stream) {
      stream.viewers.delete(socket.id)
      io.to(`stream:${streamId}`).emit('stream:viewer-count', { count: stream.viewers.size })
    }
    socket.leave(`stream:${streamId}`)
    socketToStream.delete(socket.id)
  })

  // ---------- DISCONNECT ----------
  socket.on('disconnect', () => {
    const roomId = socketToRoom.get(socket.id)
    if (roomId) {
      const room = rooms.get(roomId)
      if (room) {
        const player = room.players.get(socket.id)
        if (player) {
          room.players.delete(socket.id)
          room.chatMessages.push(sysMsg(`${player.username} desconectou-se.`))
        }
        if (room.players.size === 0) {
          rooms.delete(roomId)
        } else {
          if (player?.isHost) {
            const next = Array.from(room.players.values())[0]
            next.isHost = true
          }
          if (room.currentTurn === socket.id) {
            nextTurn(room)
          } else {
            broadcastRoomState(room)
          }
        }
      }
    }
    const streamId = socketToStream.get(socket.id)
    if (streamId) {
      const stream = streams.get(streamId)
      if (stream) {
        stream.viewers.delete(socket.id)
        io.to(`stream:${streamId}`).emit('stream:viewer-count', { count: stream.viewers.size })
      }
    }
    // Cleanup spectator entry
    const spectatedId = socketToSpectatedRoom.get(socket.id)
    if (spectatedId) {
      const r = rooms.get(spectatedId)
      if (r) r.spectators.delete(socket.id)
    }
    socketToRoom.delete(socket.id)
    socketToStream.delete(socket.id)
    socketToSpectatedRoom.delete(socket.id)
    socketToUser.delete(socket.id)
    console.log(`[socket] disconnected: ${socket.id}`)
  })

  socket.on('error', (err) => {
    console.error(`[socket] error ${socket.id}:`, err)
  })
})

// ============================================================
// Global stats broadcast — every 10s, send the current online
// count, active rooms count, and total players to every socket.
// ============================================================
function computeGlobalStats() {
  let totalPlayers = 0
  let activeRooms = 0
  for (const r of rooms.values()) {
    if (r.status === 'PLAYING' || r.status === 'COUNTDOWN' || r.status === 'WAITING') {
      activeRooms += 1
      totalPlayers += r.players.size
    }
  }
  return {
    onlineCount: socketToUser.size,
    activeRooms,
    totalPlayers,
  }
}
setInterval(() => {
  const stats = computeGlobalStats()
  io.emit('global:stats', stats)
}, 10_000)

const PORT = 3003
httpServer.listen(PORT, () => {
  console.log(`🎮 Não Te Irritas game service running on port ${PORT}`)
})

process.on('SIGTERM', () => { httpServer.close(() => process.exit(0)) })
process.on('SIGINT', () => { httpServer.close(() => process.exit(0)) })
