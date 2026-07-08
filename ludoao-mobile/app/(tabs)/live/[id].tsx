import { View, Text, TouchableOpacity } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

export default function LiveViewerScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View className="flex-1 bg-black">
      <View className="flex-row items-center px-6 pt-14">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Text className="text-2xl text-white">←</Text>
        </TouchableOpacity>
        <Text className="text-lg font-bold text-white">
          Live {id?.slice(0, 6)}
        </Text>
      </View>
      <View className="flex-1 items-center justify-center">
        <Text className="text-4xl mb-4">📺</Text>
        <Text className="text-gray-400">Stream ao vivo</Text>
      </View>
    </View>
  );
}
