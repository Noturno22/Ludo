import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../src/lib/stores";
import { clearToken } from "../../src/lib/auth-storage";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  async function handleLogout() {
    await clearToken();
    logout();
    router.replace("/(auth)/login");
  }

  return (
    <View className="flex-1 bg-white">
      <View className="px-6 pb-4 pt-14 border-b border-gray-100">
        <Text className="text-xl font-bold text-gray-900">Perfil</Text>
      </View>

      <View className="flex-1 px-6 pt-6">
        {/* Avatar */}
        <View className="items-center mb-8">
          <View className="mb-3 h-20 w-20 items-center justify-center rounded-full bg-gold/20">
            <Text className="text-4xl">{user?.avatar || "🎲"}</Text>
          </View>
          <Text className="text-lg font-bold text-gray-900">
            {user?.username || "Jogador"}
          </Text>
          <Text className="text-sm text-gray-500">{user?.email}</Text>
        </View>

        {/* Menu items placeholder */}
        <TouchableOpacity className="flex-row items-center rounded-2xl bg-gray-50 px-4 py-4 mb-2">
          <Text className="text-xl mr-3">👤</Text>
          <Text className="text-gray-800 font-medium">Dados Pessoais</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/settings")}
          className="flex-row items-center rounded-2xl bg-gray-50 px-4 py-4 mb-2"
        >
          <Text className="text-xl mr-3">⚙️</Text>
          <Text className="text-gray-800 font-medium">Definições</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/history")}
          className="flex-row items-center rounded-2xl bg-gray-50 px-4 py-4 mb-2"
        >
          <Text className="text-xl mr-3">📊</Text>
          <Text className="text-gray-800 font-medium">Histórico</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleLogout}
          className="mt-8 flex-row items-center justify-center rounded-2xl bg-red-50 px-4 py-4"
        >
          <Text className="text-base font-semibold text-red-500">Sair</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
