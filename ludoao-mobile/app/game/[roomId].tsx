import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Animated,
  Dimensions,
  Modal,
  ActivityIndicator,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../src/lib/stores";
import {
  useGameStore,
  type RoomState,
  type ChatMsg,
} from "../../src/stores/game-store";
import { getSocket } from "../../src/lib/socket";
import {
  LudoBoard,
  Dice,
  Board3D,
  buildPawn3DData,
} from "../../src/components/game";
import {
  tokenToCoord,
  BASE_TOKEN_SLOTS,
} from "../../src/lib/ludo";
import { colorHex, formatKz, cn } from "../../src/lib/utils";
import { api } from "../../src/lib/api";
import type { WalletInfo } from "../../src/lib/types";

const REACTION_EMOJIS = ["👍", "🔥", "😂", "😮", "❤️", "🎉"] as const;
const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Board size calculation with padding
const BOARD_PADDING = 32;
const BOARD_SIZE = Math.min(SCREEN_WIDTH - BOARD_PADDING, 380);

interface PawnView {
  id: string;
  color: string;
  tokenId: number;
  left: number;
  top: number;
  size: number;
  isMovable: boolean;
  isMine: boolean;
}

function gridToPosition(
  r: number,
  c: number,
  cellSize: number
): { left: number; top: number } {
  return {
    left: c * cellSize,
    top: r * cellSize,
  };
}

export default function GameScreen() {
  const router = useRouter();
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const { user, setWallet } = useAuthStore();

  const {
    room,
    rolling,
    showChat,
    chatInput,
    winner,
    countdown,
    turnRemaining,
    viewMode,
    setRoom,
    setRolling,
    setShowChat,
    setChatInput,
    setWinner,
    setCountdown,
    setTurnRemaining,
    setViewMode,
    addChatMessage,
    reset: resetGame,
  } = useGameStore();

  const socketRef = useRef<any>(null);
  const chatScrollRef = useRef<ScrollView>(null);

  // ===== Socket Connection =====
  useEffect(() => {
    if (!roomId || !user) return;

    const sock = getSocket();
    socketRef.current = sock;
    if (!sock.connected) sock.connect();

    const emitJoin = () => {
      sock.emit("room:join", {
        roomId,
        userId: user.id,
        username: user.username,
        avatar: user.avatar,
      });
    };

    if (sock.connected) emitJoin();
    sock.on("connect", emitJoin);

    const onState = (s: RoomState) => {
      setRoom(s);
    };

    const onDice = () => {
      setRolling(true);
      setTimeout(() => setRolling(false), 800);
    };

    const onWinner = (w: {
      userId: string;
      username: string;
      avatar: string;
      prizePool: number;
    }) => {
      setWinner(w);
      api<WalletInfo>("/api/wallet/balance").then(setWallet).catch(() => {});
    };

    const onChat = (m: ChatMsg) => {
      addChatMessage(m);
    };

    const onError = (e: { message: string }) => {
      Alert.alert("Erro", e.message);
    };

    sock.on("room:state", onState);
    sock.on("game:dice", onDice);
    sock.on("game:winner", onWinner);
    sock.on("chat:message", onChat);
    sock.on("game:error", onError);

    return () => {
      sock.off("connect", emitJoin);
      sock.off("room:state", onState);
      sock.off("game:dice", onDice);
      sock.off("game:winner", onWinner);
      sock.off("chat:message", onChat);
      sock.off("game:error", onError);
      resetGame();
    };
  }, [roomId, user?.id]);

  // ===== Countdown =====
  useEffect(() => {
    if (!room || room.status !== "COUNTDOWN" || !room.countdownEndsAt) {
      setCountdown(null);
      return;
    }
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((room.countdownEndsAt! - Date.now()) / 1000)
      );
      setCountdown(remaining);
    }, 200);
    return () => clearInterval(interval);
  }, [room?.status, room?.countdownEndsAt]);

  // ===== Turn Timer =====
  useEffect(() => {
    if (!room || room.status !== "PLAYING" || !room.turnEndsAt) {
      setTurnRemaining(30);
      return;
    }
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((room.turnEndsAt! - Date.now()) / 1000)
      );
      setTurnRemaining(remaining);
    }, 500);
    return () => clearInterval(interval);
  }, [room?.status, room?.turnEndsAt, room?.currentTurn]);

  // ===== Chat Auto-scroll =====
  useEffect(() => {
    if (showChat && chatScrollRef.current) {
      setTimeout(
        () => chatScrollRef.current?.scrollToEnd({ animated: true }),
        100
      );
    }
  }, [room?.chatMessages.length, showChat]);

  // ===== Derived State =====
  const me = room?.players.find((p) => p.userId === user?.id);
  const isMyTurn =
    !!room && !!me && room.currentTurn === me.socketId;
  const movableTokenIds: number[] = room?.movableTokenIds ?? [];
  const canRoll = isMyTurn && !rolling && !room?.diceRolled;
  const cellSize = BOARD_SIZE / 15;

  // ===== Game Actions =====
  const rollDice = useCallback(() => {
    if (!canRoll) return;
    setRolling(true);
    socketRef.current?.emit("game:roll");
  }, [canRoll]);

  const selectToken = useCallback(
    (tokenId: number) => {
      if (!isMyTurn || !room?.diceRolled) return;
      if (!movableTokenIds.includes(tokenId)) return;
      socketRef.current?.emit("game:select", { tokenId });
    },
    [isMyTurn, room?.diceRolled, movableTokenIds]
  );

  const leaveGame = useCallback(() => {
    socketRef.current?.emit("room:leave");
    api("/api/rooms/leave", { method: "POST", body: { roomId } }).catch(
      () => {}
    );
    resetGame();
    router.back();
  }, [roomId]);

  const sendChat = useCallback(() => {
    const v = chatInput.trim();
    if (!v) return;
    socketRef.current?.emit("chat:send", { content: v });
    setChatInput("");
  }, [chatInput]);

  const sendReaction = useCallback((emoji: string) => {
    socketRef.current?.emit("game:reaction", { emoji });
  }, []);

  // ===== Build Pawn Views =====
  const pawns: PawnView[] = [];
  if (room) {
    for (const player of room.players) {
      const isMine = player.userId === user?.id;
      for (const token of player.tokens) {
        let r: number, c: number;
        if (token.progress === -1) {
          const slot = BASE_TOKEN_SLOTS[player.color]?.[token.id];
          if (!slot) continue;
          [r, c] = slot;
        } else {
          const coord = tokenToCoord(player.color, token.progress);
          if (!coord) continue;
          [r, c] = coord;
        }
        const pos = gridToPosition(r, c, cellSize);
        pawns.push({
          id: `${player.socketId}-${token.id}`,
          color: player.color,
          tokenId: token.id,
          left: pos.left,
          top: pos.top,
          size: cellSize * 0.64,
          isMovable:
            isMyTurn &&
            isMine &&
            movableTokenIds.includes(token.id) &&
            !!room.diceRolled,
          isMine,
        });
      }
    }
  }

  const currentTurnPlayer = room?.players.find(
    (p) => p.socketId === room?.currentTurn
  );

  // ===== Loading State =====
  if (!room) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#0D0D1A]">
        <ActivityIndicator size="large" color="#D4A843" />
        <Text className="mt-3 text-gold text-sm">A carregar jogo...</Text>
      </SafeAreaView>
    );
  }

  // ===== Render =====
  return (
    <SafeAreaView className="flex-1 bg-[#0D0D1A]" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View className="flex-row items-center justify-between px-4 pt-1 pb-2">
          <TouchableOpacity onPress={leaveGame} className="p-2">
            <Text className="text-white text-xl">←</Text>
          </TouchableOpacity>

          <View className="items-center">
            <Text className="text-white font-bold text-sm">
              Sala{" "}
              {(room.name || "")
                .replace("Sala ", "")
                .slice(0, 8) || roomId?.slice(0, 8)}
            </Text>
            <Text className="text-emerald-400 text-xs">
              Prémio: {formatKz(room.prizePool)}
            </Text>
          </View>

          <View className="flex-row gap-1">
            {/* View mode toggle */}
            <TouchableOpacity
              onPress={() => setViewMode(viewMode === "2d" ? "3d" : "2d")}
              className="bg-white/10 rounded-full px-2.5 py-1"
            >
              <Text className="text-white/80 text-xs font-bold">
                {viewMode === "2d" ? "3D" : "2D"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowChat(true)}
              className="p-2"
            >
              <Text className="text-white text-xl">💬</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* PLAYERS ROW */}
        <View className="flex-row px-2 gap-1.5 justify-center mb-2">
          {room.players.map((p) => {
            const active = room.currentTurn === p.socketId;
            const finished = p.tokens?.filter((t) => t.progress === 56).length || 0;
            return (
              <View
                key={p.socketId}
                className={cn(
                  "rounded-xl p-2 items-center flex-1 max-w-[85px]",
                  active
                    ? "bg-white/10 border border-white/20"
                    : "bg-black/40"
                )}
              >
                <View
                  className="rounded-full p-[2px]"
                  style={{
                    backgroundColor: active
                      ? colorHex(p.color)
                      : `${colorHex(p.color)}55`,
                  }}
                >
                  <Text className="text-lg">{p.avatar || "🎲"}</Text>
                </View>
                <Text className="text-white text-[9px] font-bold mt-1 truncate max-w-full">
                  {p.username}
                </Text>
                <Text className="text-white/60 text-[8px]">
                  🏁 {finished}/4
                </Text>
              </View>
            );
          })}
          {/* Empty slots */}
          {Array.from({
            length: Math.max(0, room.maxPlayers - room.players.length),
          }).map((_, i) => (
            <View
              key={`empty-${i}`}
              className="rounded-xl p-2 items-center flex-1 max-w-[85px] bg-black/30 border border-purple-500/20"
            >
              <View className="w-8 h-8 rounded-full bg-purple-600/30 items-center justify-center">
                <Text className="text-purple-300 font-bold text-sm">+</Text>
              </View>
              <Text className="text-white/40 text-[9px] mt-1">
                À espera...
              </Text>
            </View>
          ))}
        </View>

        {/* COUNTDOWN OVERLAY */}
        {countdown !== null && countdown > 0 && (
          <View className="absolute inset-0 z-50 items-center justify-center bg-black/60">
            <Text className="text-8xl font-extrabold text-gold">
              {countdown}
            </Text>
          </View>
        )}

        {/* BOARD */}
        <View className="items-center px-4">
          <View
            style={{ width: BOARD_SIZE, height: BOARD_SIZE }}
            className="relative"
          >
            {/* 2D SVG Board */}
            {viewMode === "2d" && (
              <View style={{ width: BOARD_SIZE, height: BOARD_SIZE }}>
                <LudoBoard size={100} />
                {/* Pawns overlay */}
                {pawns.map((pawn) => (
                  <TouchableOpacity
                    key={pawn.id}
                    onPress={() => selectToken(pawn.tokenId)}
                    disabled={!pawn.isMovable}
                    activeOpacity={pawn.isMovable ? 0.6 : 1}
                    style={{
                      position: "absolute",
                      left: pawn.left + cellSize * 0.18,
                      top: pawn.top + cellSize * 0.18,
                      width: pawn.size,
                      height: pawn.size,
                      borderRadius: pawn.size / 2,
                      backgroundColor: colorHex(pawn.color),
                      opacity: 0.92,
                      borderWidth: pawn.isMovable
                        ? 2.5
                        : pawn.isMine
                        ? 1.5
                        : 0,
                      borderColor: pawn.isMovable
                        ? "#FBBF24"
                        : pawn.isMine
                        ? "rgba(251,191,36,0.5)"
                        : "transparent",
                      shadowColor: pawn.isMovable
                        ? "#FBBF24"
                        : "transparent",
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: pawn.isMovable ? 0.8 : 0,
                      shadowRadius: pawn.isMovable ? 8 : 0,
                      elevation: pawn.isMovable ? 8 : 2,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {/* Inner highlight */}
                    <View
                      style={{
                        width: "35%",
                        height: "35%",
                        borderRadius: 999,
                        backgroundColor: "rgba(255,255,255,0.25)",
                        position: "absolute",
                        top: "18%",
                        left: "18%",
                      }}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* 3D Board */}
            {viewMode === "3d" && (
              <View
                style={{
                  width: BOARD_SIZE,
                  height: BOARD_SIZE,
                  backgroundColor: "#0D0A1A",
                  borderRadius: 16,
                  overflow: "hidden",
                }}
              >
                <LudoBoard size={100} />
                <Board3D
                  pawns={buildPawn3DData(
                    room.players,
                    user?.id,
                    movableTokenIds,
                    isMyTurn && !!room.diceRolled,
                    selectToken
                  )}
                  boardSize={BOARD_SIZE}
                  cellSize={cellSize}
                />
              </View>
            )}
          </View>
        </View>

        {/* BOTTOM CONTROLS */}
        <View className="mt-4 mx-4 rounded-2xl bg-black/40 p-4 border border-white/10">
          {/* Turn timer bar */}
          {room.status === "PLAYING" && (
            <View className="h-1.5 rounded-full bg-white/5 mb-3 overflow-hidden">
              <View
                className={cn(
                  "h-full rounded-full",
                  turnRemaining <= 5
                    ? "bg-red-500"
                    : turnRemaining <= 10
                    ? "bg-amber-400"
                    : "bg-amber-500"
                )}
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (turnRemaining / 30) * 100)
                  )}%`,
                }}
              />
            </View>
          )}

          {/* Turn + Dice */}
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              {currentTurnPlayer && (
                <>
                  <Text className="text-white/50 text-[10px]">Vez de</Text>
                  <Text
                    className="text-sm font-bold"
                    style={{ color: "#D97706" }}
                  >
                    {isMyTurn ? "TU!" : currentTurnPlayer.username}
                  </Text>
                </>
              )}
            </View>

            <Dice
              value={room.diceValue}
              rolling={rolling}
              disabled={!canRoll}
              onPress={rollDice}
              size={64}
            />

            <View className="flex-1 items-end">
              <Text className="text-white/50 text-[10px]">Rolagem</Text>
              <View
                className="h-7 w-7 rounded-full items-center justify-center"
                style={{
                  backgroundColor: room.diceValue
                    ? "rgba(124,58,237,0.4)"
                    : "rgba(255,255,255,0.05)",
                }}
              >
                <Text
                  className={cn(
                    "text-sm font-bold",
                    room.diceValue ? "text-white" : "text-white/30"
                  )}
                >
                  {room.diceValue ?? "—"}
                </Text>
              </View>
            </View>
          </View>

          {/* Action button area */}
          {room.status !== "PLAYING" ? (
            <View className="rounded-xl bg-white/5 py-3 items-center">
              <Text className="text-white/50 text-xs">
                {room.status === "COUNTDOWN"
                  ? "A iniciar..."
                  : "À espera de jogadores..."}
              </Text>
            </View>
          ) : !isMyTurn ? (
            <View className="rounded-xl bg-white/5 py-3 items-center">
              <Text className="text-white/50 text-xs">
                À espera da jogada de{" "}
                {currentTurnPlayer?.username || "..."}...
              </Text>
            </View>
          ) : !room.diceRolled ? (
            <TouchableOpacity
              onPress={rollDice}
              disabled={!canRoll}
              className="h-12 rounded-xl items-center justify-center"
              style={{
                backgroundColor: "#7C3AED",
                shadowColor: "rgba(124,58,237,0.5)",
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.5,
                shadowRadius: 20,
                elevation: 8,
              }}
            >
              <Text className="text-white font-bold text-sm">
                {rolling ? "🎲 A lançar..." : "🎲 Lançar Dado"}
              </Text>
            </TouchableOpacity>
          ) : movableTokenIds.length === 0 ? (
            <View className="rounded-xl bg-white/5 py-3 items-center">
              <Text className="text-white/50 text-xs">
                Sem jogadas possíveis. A passar...
              </Text>
            </View>
          ) : (
            <View className="rounded-xl bg-amber-500/10 py-3 items-center">
              <Text className="text-amber-400 text-xs font-semibold">
                {movableTokenIds.length === 1
                  ? "🎯 A mover a única peça possível..."
                  : `👆 Toca numa peça para mover! (${movableTokenIds.length} opções)`}
              </Text>
            </View>
          )}

          {/* Reactions */}
          <View className="flex-row justify-around mt-3">
            {REACTION_EMOJIS.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                onPress={() => sendReaction(emoji)}
                className="p-2"
              >
                <Text className="text-xl">{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* CHAT DRAWER */}
      <Modal
        visible={showChat}
        animationType="slide"
        transparent
        onRequestClose={() => setShowChat(false)}
      >
        <SafeAreaView className="flex-1" edges={["bottom"]}>
          <View className="flex-1 bg-[#1A0828] mt-16 rounded-t-2xl">
            {/* Chat header */}
            <View className="flex-row items-center justify-between px-4 py-3 border-b border-white/10">
              <Text className="text-white font-bold">Chat da sala</Text>
              <TouchableOpacity onPress={() => setShowChat(false)}>
                <Text className="text-white/60">Fechar</Text>
              </TouchableOpacity>
            </View>

            {/* Messages */}
            <ScrollView
              ref={chatScrollRef}
              className="flex-1 px-4 py-2"
              showsVerticalScrollIndicator={false}
            >
              {room.chatMessages.map((m, idx) => (
                <View key={m.id || idx} className="mb-2">
                  {m.type === "SYSTEM" ? (
                    <View className="items-center">
                      <Text className="text-white/40 text-xs italic">
                        {m.content}
                      </Text>
                    </View>
                  ) : (
                    <View
                      className={cn(
                        "flex-row gap-2",
                        m.userId === user?.id ? "flex-row-reverse" : ""
                      )}
                    >
                      <Text className="text-lg">{m.avatar || "🎲"}</Text>
                      <View
                        className={cn(
                          "max-w-[75%] rounded-2xl px-3 py-1.5",
                          m.userId === user?.id
                            ? "bg-gold/20"
                            : "bg-white/10"
                        )}
                      >
                        {m.userId !== user?.id && (
                          <Text className="text-white/60 text-[10px] font-semibold">
                            {m.username}
                          </Text>
                        )}
                        <Text className="text-white text-sm">
                          {m.content}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>

            {/* Input */}
            <View className="flex-row items-center gap-2 px-4 py-3 border-t border-white/10">
              <TextInput
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="Mensagem..."
                placeholderTextColor="#666"
                className="flex-1 rounded-xl bg-white/10 px-4 py-2.5 text-white text-sm"
                onSubmitEditing={sendChat}
                returnKeyType="send"
              />
              <TouchableOpacity
                onPress={sendChat}
                className="bg-gold rounded-xl px-4 py-2.5"
              >
                <Text className="text-black font-bold text-sm">Enviar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>

      {/* WINNER MODAL */}
      <Modal
        visible={!!winner}
        transparent
        animationType="fade"
        onRequestClose={() => {
          resetGame();
          router.back();
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/80 px-8">
          <View className="rounded-3xl p-8 items-center border border-gold/40 w-full max-w-[300px] bg-gradient-to-b from-purple-900/90 to-black/90">
            <Text className="text-5xl mb-4">
              {winner?.avatar || "🏆"}
            </Text>
            <Text className="text-gold text-xl font-extrabold mb-2">
              {winner?.username}
            </Text>
            <Text className="text-white/60 text-sm mb-4">
              {winner?.userId === user?.id
                ? "Ganhaste a partida!"
                : "Venceu a partida!"}
            </Text>

            <View className="bg-emerald-900/30 rounded-xl px-6 py-3 mb-6 w-full items-center">
              <Text className="text-white/60 text-xs">Prémio</Text>
              <Text className="text-emerald-400 text-lg font-bold">
                {formatKz(room?.prizePool || winner?.prizePool || 0)}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                resetGame();
                router.back();
              }}
              className="bg-gold rounded-xl py-3 px-8 w-full items-center"
            >
              <Text className="text-black font-bold">Voltar ao Início</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
