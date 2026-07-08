import { View, Text } from "react-native";

export default function LiveScreen() {
  return (
    <View className="flex-1 bg-white">
      <View className="px-6 pb-4 pt-14 border-b border-gray-100">
        <Text className="text-xl font-bold text-gray-900">Live</Text>
      </View>
      <View className="flex-1 items-center justify-center">
        <Text className="text-4xl mb-4">📡</Text>
        <Text className="text-gray-500">Nenhuma live ativa</Text>
      </View>
    </View>
  );
}
