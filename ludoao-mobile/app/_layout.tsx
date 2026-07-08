import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { getToken } from "../src/lib/auth-storage";
import { useAuthStore } from "../src/lib/stores";
import { View, ActivityIndicator } from "react-native";
import "../src/global.css";

function useProtectedRoute(user: boolean, loaded: boolean) {
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!loaded) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!user && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (user && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [user, loaded, segments]);
}

export default function RootLayout() {
  const [loaded, setLoaded] = useState(false);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (token) {
        useAuthStore.getState().setAuth({} as any);
      }
      setLoaded(true);
    })();
  }, []);

  useProtectedRoute(isAuthenticated, loaded);

  if (!loaded) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#D4A843" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="game/[roomId]"
          options={{ orientation: "default" }}
        />
        <Stack.Screen name="chat/[roomId]" />
        <Stack.Screen name="spectator/[roomId]" />
        <Stack.Screen name="replay/index" />
        <Stack.Screen name="replay/[id]" />
        <Stack.Screen name="deposit" />
        <Stack.Screen name="withdraw" />
        <Stack.Screen name="transactions" />
        <Stack.Screen name="bets" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="kyc" />
        <Stack.Screen name="tournament" />
        <Stack.Screen name="friends" />
        <Stack.Screen name="history" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="achievements" />
        <Stack.Screen name="location" />
      </Stack>
    </>
  );
}
