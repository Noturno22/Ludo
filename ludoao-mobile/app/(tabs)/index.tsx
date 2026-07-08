import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../src/lib/stores";
import { formatKz } from "../../src/lib/utils";

export default function HomeScreen() {
  const router = useRouter();
  const { user, wallet } = useAuthStore();

  return (
    <ScrollView className="flex-1 bg-white">
      {/* Header */}
      <View className="bg-gold px-6 pb-8 pt-14">
        <Text className="text-2xl font-extrabold text-black">
          Olá, {user?.username || "Jogador"} 👋
        </Text>
        <TouchableOpacity className="mt-3 flex-row items-center rounded-xl bg-black/10 px-4 py-3">
          <Text className="text-lg font-bold text-black">
            {wallet ? formatKz(wallet.balance) : "--- Kz"}
          </Text>
          <Text className="ml-2 text-xs text-black/60">Carteira</Text>
        </TouchableOpacity>
      </View>

      {/* Quick actions */}
      <View className="flex-row flex-wrap gap-3 px-6 -mt-5">
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/rooms")}
          className="flex-1 items-center rounded-2xl bg-white py-5 shadow-sm min-w-[140px]"
        >
          <Text className="text-3xl">🎮</Text>
          <Text className="mt-2 text-sm font-semibold text-gray-800">
            Jogar Agora
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push("/deposit")}
          className="flex-1 items-center rounded-2xl bg-white py-5 shadow-sm min-w-[140px]"
        >
          <Text className="text-3xl">💰</Text>
          <Text className="mt-2 text-sm font-semibold text-gray-800">
            Depositar
          </Text>
        </TouchableOpacity>
      </View>

      {/* Placeholder sections */}
      <View className="mt-6 px-6">
        <Text className="text-lg font-bold text-gray-900">
          Em Destaque
        </Text>
        <View className="mt-3 rounded-2xl bg-gray-50 p-6 items-center">
          <Text className="text-4xl mb-2">🏆</Text>
          <Text className="text-sm text-gray-500">
            Torneios em breve
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
