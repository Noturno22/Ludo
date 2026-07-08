import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

export default function TransactionsScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center px-6 pb-4 pt-14 border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Text className="text-2xl">←</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-900">Transações</Text>
      </View>
      <View className="flex-1 items-center justify-center">
        <Text className="text-4xl mb-4">📋</Text>
        <Text className="text-gray-500">Histórico de transações</Text>
      </View>
    </View>
  );
}
