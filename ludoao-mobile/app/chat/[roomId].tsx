import { View, Text, TouchableOpacity } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

export default function ChatScreen() {
  const router = useRouter();
  const { roomId } = useLocalSearchParams<{ roomId: string }>();

  return (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center px-4 pb-4 pt-14 border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Text className="text-2xl">←</Text>
        </TouchableOpacity>
        <Text className="text-lg font-bold text-gray-900">Chat</Text>
      </View>
      <View className="flex-1 items-center justify-center">
        <Text className="text-4xl mb-4">💬</Text>
        <Text className="text-gray-500">Chat em tempo real</Text>
      </View>
    </View>
  );
}
