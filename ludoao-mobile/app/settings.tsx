import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

export default function SettingsScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center px-6 pb-4 pt-14 border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Text className="text-2xl">←</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-900">Definições</Text>
      </View>
      <View className="flex-1 px-6 pt-6">
        <View className="rounded-2xl bg-gray-50 p-4 mb-2">
          <Text className="text-gray-800 font-medium">Som</Text>
        </View>
        <View className="rounded-2xl bg-gray-50 p-4 mb-2">
          <Text className="text-gray-800 font-medium">Vibração</Text>
        </View>
        <View className="rounded-2xl bg-gray-50 p-4 mb-2">
          <Text className="text-gray-800 font-medium">Modo 3D Manual</Text>
        </View>
        <View className="rounded-2xl bg-gray-50 p-4 mb-2">
          <Text className="text-gray-800 font-medium">Idioma</Text>
        </View>
      </View>
    </View>
  );
}
