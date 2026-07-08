import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

export default function RoomsScreen() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between bg-white px-6 pb-4 pt-14 border-b border-gray-100">
        <Text className="text-xl font-bold text-gray-900">Salas</Text>
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/rooms/create")}
          className="rounded-xl bg-gold px-4 py-2"
        >
          <Text className="text-sm font-bold text-black">Criar Sala</Text>
        </TouchableOpacity>
      </View>

      {/* Room list placeholder */}
      <ScrollView className="flex-1 px-6 pt-4">
        <View className="rounded-2xl bg-gray-50 p-8 items-center">
          <Text className="text-4xl mb-3">🎲</Text>
          <Text className="text-gray-500 text-center">
            Nenhuma sala disponível{'\n'}
            Cria uma sala para começar
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
