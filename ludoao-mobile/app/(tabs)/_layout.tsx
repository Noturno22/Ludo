import { Tabs } from "expo-router";
import { Text, View } from "react-native";

function TabIcon({ icon, focused }: { icon: string; focused: boolean }) {
  return (
    <View
      className={`items-center justify-center rounded-xl px-3 py-1 ${
        focused ? "bg-gold/15" : ""
      }`}
    >
      <Text className={`text-xl ${focused ? "" : "opacity-50"}`}>{icon}</Text>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#F0F0F0",
          borderTopWidth: 1,
          paddingTop: 4,
          paddingBottom: 8,
          height: 64,
        },
        tabBarActiveTintColor: "#D4A843",
        tabBarInactiveTintColor: "#9CA3AF",
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="🏠" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="rooms"
        options={{
          title: "Salas",
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="🎮" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="ranking"
        options={{
          title: "Ranking",
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="🏆" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          title: "Live",
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="📡" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Perfil",
          tabBarIcon: ({ focused }) => (
            <TabIcon icon="👤" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
