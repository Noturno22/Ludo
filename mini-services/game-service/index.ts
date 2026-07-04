import { createServer } from 'http'
import { Server, Socket } from 'socket.io'

const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000,
})

// ============================================================
// Tipos
// ============================================================
interface RoomPlayer {
  socketId: string
  userId: string
  username: string
  avatar: string
  color: 'red' | 'green' | 'yellow' | 'blue'
  isHost: boolean
  isReady: boolean
  position: number // 0-51 (caminho), -1 = base, 56 = casa final
  tokensAtBase: number // quantas peças na base (0-4)
  tokensFinished: number
}

interface GameRoom {
  id: string
  name: string
  betAmount: number
  maxPlayers: number
  status: 'WAITING' | 'COUNTDOWN' | 'PLAYING' | 'FINISHED'
  players: Map<string, RoomPlayer> // socketId -> player
  currentTurn: string | null // socketId
  diceValue: number | null
  diceRolled: boolean
  countdownEndsAt?: number
  turnEndsAt?: number
  winnerId?: string | null
  createdAt: number
  chatMessages: ChatMsg[]
  prizePool: number
  lastRollAt?: number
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
// Estado em memória
// ============================================================
const rooms = new Map<string, GameRoom>()
const streams = new Map<string, LiveStream>()
const socketToRoom = new Map<string, string>()
const socketToStream = new Map<string, string>()
const socketToUser = new Map<string, { userId: string; username: string; avatar: string }>()

const COLORS = ['red', 'green', 'yellow', 'blue'] as const
const genId = () => Math.random().toString(36).slice(2, 11)

function broadcastRoomState(room: GameRoom) {
  const state = serializeRoom(room)
  io.to(`room:${room.id}`).emit('room:state', state)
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
      position: p.position,
      tokensAtBase: p.tokensAtBase,
      tokensFinished: p.tokensFinished,
    })),
    chatMessages: room.chatMessages.slice(-50),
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
    io.to(`room:${room.id}`).emit('chat:message', {
      id: genId(),
      userId: 'system',
      username: 'Sistema',
      avatar: '🎮',
      content: '🏁 O jogo começou! Boa sorte a todos!',
      type: 'SYSTEM',
      timestamp: Date.now(),
    })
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
  room.turnEndsAt = Date.now() + 30000
  broadcastRoomState(room)
}

function checkWinner(room: GameRoom) {
  for (const p of room.players.values()) {
    if (p.tokensFinished >= 4) {
      room.winnerId = p.userId
      room.status = 'FINISHED'
      io.to(`room:${room.id}`).emit('chat:message', {
        id: genId(),
        userId: 'system',
        username: 'Sistema',
        avatar: '🏆',
        content: `🏆 ${p.username} venceu a partida e levou ${room.prizePool.toLocaleString('pt-AO')} Kz!`,
        type: 'SYSTEM',
        timestamp: Date.now(),
      })
      io.to(`room:${room.id}`).emit('game:winner', {
        userId: p.userId,
        username: p.username,
        avatar: p.avatar,
        prizePool: room.prizePool,
      })
      broadcastRoomState(room)
      return true
    }
  }
  return false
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
        createdAt: Date.now(),
        chatMessages: [],
        prizePool: 0,
      }
      rooms.set(data.roomId, room)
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
      position: -1,
      tokensAtBase: 4,
      tokensFinished: 0,
    }
    room.players.set(socket.id, player)
    socketToRoom.set(socket.id, data.roomId)
    socket.join(`room:${data.roomId}`)

    socketToUser.set(socket.id, { userId: data.userId, username: data.username, avatar: data.avatar })

    // Chat welcome
    const sysMsg: ChatMsg = {
      id: genId(),
      userId: 'system',
      username: 'Sistema',
      avatar: '🎮',
      content: `${data.username} entrou na sala.`,
      type: 'SYSTEM',
      timestamp: Date.now(),
    }
    room.chatMessages.push(sysMsg)
    io.to(`room:${data.roomId}`).emit('chat:message', sysMsg)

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

    // Auto start if all ready & >= 2 players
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
      room.chatMessages.push({
        id: genId(),
        userId: 'system',
        username: 'Sistema',
        avatar: '🎮',
        content: `${player.username} saiu da sala.`,
        type: 'SYSTEM',
        timestamp: Date.now(),
      })
    }
    socket.leave(`room:${roomId}`)
    socketToRoom.delete(socket.id)

    if (room.players.size === 0) {
      rooms.delete(roomId)
    } else {
      // Pass host
      if (player?.isHost) {
        const next = Array.from(room.players.values())[0]
        next.isHost = true
      }
      if (room.currentTurn === socket.id) {
        nextTurn(room)
      }
      broadcastRoomState(room)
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
      id: genId(),
      userId: user.userId,
      username: user.username,
      avatar: user.avatar,
      content,
      type: 'USER',
      timestamp: Date.now(),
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
      id: genId(),
      userId: user.userId,
      username: user.username,
      avatar: user.avatar,
      content: data.emote,
      type: 'EMOTE',
      timestamp: Date.now(),
    }
    room.chatMessages.push(msg)
    io.to(`room:${roomId}`).emit('chat:message', msg)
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
      socket.emit('game:error', { message: 'Já rolou o dado. Move a peça!' })
      return
    }
    const value = Math.floor(Math.random() * 6) + 1
    room.diceValue = value
    room.diceRolled = true
    room.lastRollAt = Date.now()
    room.turnEndsAt = Date.now() + 15000 // tempo para mover
    io.to(`room:${roomId}`).emit('game:dice', { value, rolledBy: socket.id })
    broadcastRoomState(room)
  })

  // ---------- GAME: MOVE ----------
  socket.on('game:move', (data: { action: 'release' | 'advance' }) => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.status !== 'PLAYING') return
    if (room.currentTurn !== socket.id) return
    if (!room.diceRolled || !room.diceValue) return

    const player = room.players.get(socket.id)
    if (!player) return
    const dice = room.diceValue

    if (data.action === 'release') {
      // precisa de 6 para tirar peça da base
      if (dice !== 6) {
        socket.emit('game:error', { message: 'Precisas de um 6 para tirar uma peça!' })
        return
      }
      if (player.tokensAtBase <= 0) {
        socket.emit('game:error', { message: 'Sem peças na base' })
        return
      }
      player.tokensAtBase -= 1
      player.position = 0
      io.to(`room:${roomId}`).emit('game:move-update', {
        socketId: socket.id,
        position: player.position,
        tokensAtBase: player.tokensAtBase,
        tokensFinished: player.tokensFinished,
      })
      io.to(`room:${roomId}`).emit('chat:message', {
        id: genId(),
        userId: 'system',
        username: 'Sistema',
        avatar: '🎲',
        content: `${player.username} tirou uma peça da base!`,
        type: 'SYSTEM',
        timestamp: Date.now(),
      })
      // 6 = joga de novo
      room.diceRolled = false
      room.diceValue = null
      room.turnEndsAt = Date.now() + 30000
      broadcastRoomState(room)
      return
    }

    if (data.action === 'advance') {
      if (player.position < 0) {
        socket.emit('game:error', { message: 'Tira uma peça da base primeiro!' })
        return
      }
      const newPos = player.position + dice
      if (newPos >= 56) {
        // chegou ao fim
        player.position = 56
        player.tokensFinished += 1
        player.tokensAtBase = player.tokensAtBase // mantém
        if (player.tokensFinished >= 4) {
          // reset base count para evitar bug
        } else {
          // volta a tirar peça da base
          player.position = -1
          if (player.tokensAtBase > 0) {
            // mantém na base; próxima vez precisa 6
          }
        }
        io.to(`room:${roomId}`).emit('chat:message', {
          id: genId(),
          userId: 'system',
          username: 'Sistema',
          avatar: '🏁',
          content: `${player.username} terminou uma peça! (${player.tokensFinished}/4)`,
          type: 'SYSTEM',
          timestamp: Date.now(),
        })
        io.to(`room:${roomId}`).emit('game:move-update', {
          socketId: socket.id,
          position: player.position,
          tokensAtBase: player.tokensAtBase,
          tokensFinished: player.tokensFinished,
        })
        if (checkWinner(room)) return
        // joga de novo
        room.diceRolled = false
        room.diceValue = null
        room.turnEndsAt = Date.now() + 30000
        broadcastRoomState(room)
        return
      }
      // Verifica captura
      let captured = false
      for (const other of room.players.values()) {
        if (other.socketId === socket.id) continue
        if (other.position === newPos && other.position >= 0 && other.position < 51) {
          other.position = -1
          other.tokensAtBase += 1
          captured = true
          io.to(`room:${roomId}`).emit('chat:message', {
            id: genId(),
            userId: 'system',
            username: 'Sistema',
            avatar: '💥',
            content: `${player.username} capturou uma peça de ${other.username}!`,
            type: 'SYSTEM',
            timestamp: Date.now(),
          })
        }
      }
      player.position = newPos
      io.to(`room:${roomId}`).emit('game:move-update', {
        socketId: socket.id,
        position: player.position,
        tokensAtBase: player.tokensAtBase,
        tokensFinished: player.tokensFinished,
      })
      // 6 ou captura = joga de novo
      if (dice === 6 || captured) {
        room.diceRolled = false
        room.diceValue = null
        room.turnEndsAt = Date.now() + 30000
      } else {
        nextTurn(room)
        return
      }
      broadcastRoomState(room)
    }
  })

  // ---------- GAME: PASS TURN ----------
  socket.on('game:pass', () => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.status !== 'PLAYING') return
    if (room.currentTurn !== socket.id) return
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
      id: genId(),
      userId: user.userId,
      username: user.username,
      avatar: user.avatar,
      content: String(data.content || '').slice(0, 300),
      type: 'USER',
      timestamp: Date.now(),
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
      id: genId(),
      userId: user.userId,
      username: user.username,
      avatar: user.avatar,
      content: `💰 Doou ${amount.toLocaleString('pt-AO')} Kz!`,
      type: 'EMOTE',
      timestamp: Date.now(),
    }
    stream.chatMessages.push(msg)
    io.to(`stream:${streamId}`).emit('stream:chat:message', msg)
    io.to(`stream:${streamId}`).emit('stream:donation', {
      from: user.username,
      avatar: user.avatar,
      amount,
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
          room.chatMessages.push({
            id: genId(),
            userId: 'system',
            username: 'Sistema',
            avatar: '🎮',
            content: `${player.username} desconectou-se.`,
            type: 'SYSTEM',
            timestamp: Date.now(),
          })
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
    socketToRoom.delete(socket.id)
    socketToStream.delete(socket.id)
    socketToUser.delete(socket.id)
    console.log(`[socket] disconnected: ${socket.id}`)
  })

  socket.on('error', (err) => {
    console.error(`[socket] error ${socket.id}:`, err)
  })
})

const PORT = 3003
httpServer.listen(PORT, () => {
  console.log(`🎮 Não Te Irritas game service running on port ${PORT}`)
})

process.on('SIGTERM', () => {
  httpServer.close(() => process.exit(0))
})
process.on('SIGINT', () => {
  httpServer.close(() => process.exit(0))
})
