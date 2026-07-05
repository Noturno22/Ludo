// Tipos compartilhados entre frontend e backend
export type KycStatus = "PENDING" | "SUBMITTED" | "VERIFIED" | "REJECTED";

export type RoomType = "CLASSIC" | "TOURNAMENT" | "PRIVATE" | "QUICK";
export type RoomStatus = "WAITING" | "COUNTDOWN" | "PLAYING" | "FINISHED" | "ABANDONED";

export type TransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "BET_PLACEMENT"
  | "BET_SETTLEMENT"
  | "BONUS"
  | "ADJUSTMENT";

export type BetStatus = "PENDING" | "WON" | "LOST" | "VOID" | "CANCELLED";
export type PlayerColor = "red" | "green" | "yellow" | "blue";

export interface SafeUser {
  id: string;
  username: string;
  email: string;
  avatar: string;
  country: string;
  city: string;
  kycStatus: KycStatus;
  kycLevel: number;
  totalWins: number;
  totalLosses: number;
  totalEarnings: number;
  isOnline: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface WalletInfo {
  id: string;
  balance: number;
  lockedBalance: number;
  currency: string;
  totalDeposited: number;
  totalWithdrawn: number;
}

export interface GameRoomInfo {
  id: string;
  code: string;
  name: string;
  type: RoomType;
  betAmount: number;
  maxPlayers: number;
  status: RoomStatus;
  creatorId: string;
  creatorUsername: string;
  creatorAvatar: string;
  isPrivate: boolean;
  region: string;
  prizePool: number;
  playerCount: number;
  players: RoomPlayerInfo[];
  createdAt: string;
  startedAt: string | null;
}

export interface RoomPlayerInfo {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  color: PlayerColor;
  isReady: boolean;
  isHost: boolean;
  position: number;
}

export interface BetInfo {
  id: string;
  userId: string;
  username: string;
  roomId: string | null;
  roomName: string | null;
  selection: string;
  odds: number;
  stake: number;
  potentialWin: number;
  actualWin: number | null;
  status: BetStatus;
  settledAt: string | null;
  createdAt: string;
}

export interface TransactionInfo {
  id: string;
  type: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  method: string | null;
  reference: string | null;
  status: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  avatar: string;
  country: string;
  city: string;
  totalWins: number;
  totalLosses: number;
  totalEarnings: number;
  winRate: number;
  isOnline: boolean;
}

export interface ChatMessageInfo {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  type: "USER" | "SYSTEM" | "EMOTE";
  createdAt: string;
}

export interface LiveStreamInfo {
  id: string;
  title: string;
  streamerId: string;
  streamerUsername: string;
  streamerAvatar: string;
  viewers: number;
  isLive: boolean;
  thumbnail: string;
  category: string;
  tags: string;
  createdAt: string;
}

export interface NotificationInfo {
  id: string;
  title: string;
  message: string;
  type: "INFO" | "SUCCESS" | "WARNING" | "BET" | "GAME" | "SOCIAL";
  isRead: boolean;
  createdAt: string;
}

export interface AuthSession {
  user: SafeUser;
  token: string;
}
