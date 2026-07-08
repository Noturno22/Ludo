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
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { api } from "../../src/lib/api";
import { setToken } from "../../src/lib/auth-storage";
import { useAuthStore } from "../../src/lib/stores";

export default function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  async function handleRegister() {
    if (loading) return;

    if (!email || !username || !password) {
      Alert.alert("Erro", "Preenche todos os campos");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Erro", "Senha deve ter no mínimo 6 caracteres");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Erro", "Senhas não coincidem");
      return;
    }

    setLoading(true);
    try {
      const res = await api<{ user: any; token: string }>("/api/auth/register", {
        method: "POST",
        body: { email, username, password },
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
      <ScrollView
        contentContainerClassName="flex-1 items-center justify-center px-8"
        keyboardShouldPersistTaps="handled"
      >
        <View className="mb-8 items-center">
          <View className="mb-4 h-20 w-20 items-center justify-center rounded-3xl bg-gold">
            <Text className="text-4xl">🎲</Text>
          </View>
          <Text className="text-3xl font-extrabold text-[#1A1A2E]">
            Criar Conta
          </Text>
          <Text className="mt-1 text-xs uppercase tracking-[0.3em] text-gold">
            Junta-te à comunidade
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
                Nome de Utilizador
              </Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="TeuNick"
                autoCapitalize="none"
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

            <View>
              <Text className="mb-1.5 text-xs font-medium text-gray-500">
                Confirmar Senha
              </Text>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="••••••••"
                secureTextEntry
                className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-gray-900"
              />
            </View>

            <TouchableOpacity
              onPress={handleRegister}
              disabled={loading}
              className="h-12 items-center justify-center rounded-xl bg-gold"
            >
              {loading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text className="text-base font-bold text-black">
                  Criar Conta
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => router.push("/(auth)/login")}
            className="mt-4 items-center"
          >
            <Text className="text-sm text-gray-500">
              Já tens conta?{" "}
              <Text className="font-semibold text-gold">Entrar</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
