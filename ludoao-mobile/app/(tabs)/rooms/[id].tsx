import { View, Text, TouchableOpacity } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

export default function GameRoomScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center px-6 pb-4 pt-14 border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Text className="text-2xl">←</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-900">Sala {id?.slice(0, 6)}</Text>
      </View>

      <View className="flex-1 items-center justify-center px-6">
        <Text className="text-4xl mb-4">🪑</Text>
        <Text className="text-gray-500 text-center">
          Sala de jogo — jogadores à espera
        </Text>
        <TouchableOpacity
          onPress={() => router.push(`/game/${id}`)}
          className="mt-6 rounded-xl bg-gold px-8 py-3"
        >
          <Text className="text-base font-bold text-black">Entrar no Jogo</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
