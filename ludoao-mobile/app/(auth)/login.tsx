import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { api } from "../../src/lib/api";
import { setToken } from "../../src/lib/auth-storage";
import { useAuthStore } from "../../src/lib/stores";

export default function LoginScreen() {
  const [email, setEmail] = useState("mestre@nti.com");
  const [password, setPassword] = useState("demo1234");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  async function handleLogin() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await api<{ user: any; token: string }>("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });
      await setToken(res.token);
      setAuth(res.user);
      router.replace("/(tabs)");
    } catch (err: any) {
      Alert.alert("Erro", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-white"
    >
      <View className="flex-1 items-center justify-center px-8">
        <View className="mb-8 items-center">
          <View className="mb-4 h-20 w-20 items-center justify-center rounded-3xl bg-gold">
            <Text className="text-4xl">🎲</Text>
          </View>
          <Text className="text-3xl font-extrabold text-[#1A1A2E]">
            LUDO AO
          </Text>
          <Text className="mt-1 text-xs uppercase tracking-[0.3em] text-gold">
            Joga • Aposta • Conquista
          </Text>
        </View>

        <View className="w-full rounded-2xl bg-gray-50 p-6">
          <View className="space-y-4">
            <View>
              <Text className="mb-1.5 text-xs font-medium text-gray-500">
                Email
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="seu@email.com"
                autoCapitalize="none"
                keyboardType="email-address"
                className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-gray-900"
              />
            </View>

            <View>
              <Text className="mb-1.5 text-xs font-medium text-gray-500">
                Senha
              </Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry
                className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-gray-900"
              />
            </View>

            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              className="h-12 items-center justify-center rounded-xl bg-gold"
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text className="text-base font-bold text-black">Entrar</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => router.push("/(auth)/register")}
            className="mt-4 items-center"
          >
            <Text className="text-sm text-gray-500">
              Ainda não tens conta?{" "}
              <Text className="font-semibold text-gold">Criar Conta</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
