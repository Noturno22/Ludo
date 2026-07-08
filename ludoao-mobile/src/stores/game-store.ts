import { create } from "zustand";

export interface Token {
  id: number;
  progress: number;
}

export interface Player {
  socketId: string;
  userId: string;
  username: string;
  avatar: string;
  color: "red" | "green" | "yellow" | "blue";
  isHost: boolean;
  isReady: boolean;
  tokens: Token[];
  tokensAtBase: number;
  tokensFinished: number;
}

export interface ChatMsg {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  type: "USER" | "SYSTEM" | "EMOTE";
  timestamp: number;
}

export interface RoomState {
  id: string;
  name: string;
  betAmount: number;
  maxPlayers: number;
  status: "WAITING" | "COUNTDOWN" | "PLAYING" | "FINISHED";
  currentTurn: string | null;
  diceValue: number | null;
  diceRolled: boolean;
  movableTokenIds: number[];
  winnerId?: string | null;
  prizePool: number;
  countdownEndsAt?: number;
  turnEndsAt?: number;
  players: Player[];
  chatMessages: ChatMsg[];
}

interface GameState {
  room: RoomState | null;
  rolling: boolean;
  showChat: boolean;
  chatInput: string;
  winner: {
    userId: string;
    username: string;
    avatar: string;
    prizePool: number;
  } | null;
  countdown: number | null;
  turnRemaining: number;
  viewMode: "2d" | "3d";

  // Actions
  setRoom: (room: RoomState) => void;
  setRolling: (rolling: boolean) => void;
  setShowChat: (show: boolean) => void;
  setChatInput: (input: string) => void;
  setWinner: (winner: GameState["winner"]) => void;
  setCountdown: (countdown: number | null) => void;
  setTurnRemaining: (remaining: number) => void;
  setViewMode: (mode: "2d" | "3d") => void;
  addChatMessage: (msg: ChatMsg) => void;
  reset: () => void;
}

const initialState = {
  room: null,
  rolling: false,
  showChat: false,
  chatInput: "",
  winner: null,
  countdown: null,
  turnRemaining: 30,
  viewMode: "2d" as const,
};

export const useGameStore = create<GameState>((set) => ({
  ...initialState,

  setRoom: (room) => set({ room }),
  setRolling: (rolling) => set({ rolling }),
  setShowChat: (showChat) => set({ showChat }),
  setChatInput: (chatInput) => set({ chatInput }),
  setWinner: (winner) => set({ winner }),
  setCountdown: (countdown) => set({ countdown }),
  setTurnRemaining: (turnRemaining) => set({ turnRemaining }),
  setViewMode: (viewMode) => set({ viewMode }),

  addChatMessage: (msg) =>
    set((state) => {
      if (!state.room) return state;
      return {
        room: {
          ...state.room,
          chatMessages: [...state.room.chatMessages, msg],
        },
      };
    }),

  reset: () => set(initialState),
}));
