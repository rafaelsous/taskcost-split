import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { Activities } from "@/app/Activities";
import { ActivityDetails } from "@/app/ActivityDetails";
import { Login } from "@/app/Login";
import { Participants } from "@/app/Participants";
import { Register } from "@/app/Register";
import { Summary } from "@/app/Summary";
import {
  SheetVisibilityProvider,
  useSheetOpen,
} from "@/components/BottomSheet";
import { Icon, type IconName } from "@/components/Icon";
import { useApp } from "@/context/app.context";
import { theme } from "@/theme";

type ActivitiesStackParams = {
  ActivitiesList: undefined;
  ActivityDetails: { activityId: string };
};

const Stack = createNativeStackNavigator<ActivitiesStackParams>();
const Tab = createBottomTabNavigator();

function ActivitiesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ActivitiesList">
        {({ navigation }) => (
          <Activities
            onOpenActivity={(activity) =>
              navigation.navigate("ActivityDetails", {
                activityId: activity.id,
              })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="ActivityDetails">
        {({ navigation, route }) => (
          <ActivityDetails
            activityId={route.params.activityId}
            onBack={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

// Icones reais do layout: ativa preenchida em verde, inativa em contorno.
const tabIcons: Record<string, { active: IconName; inactive: IconName }> = {
  Atividades: { active: "list", inactive: "list" },
  Resumo: { active: "chartFilled", inactive: "chart" },
  Participantes: { active: "usersFilled", inactive: "users" },
};

function MainTabs() {
  // A folha renderiza na tela (sem Modal): enquanto ela esta aberta a
  // barra de abas some, senao ficaria visivel e tocavel abaixo da folha
  // e a folha nao alcancaria a base da tela nem com o teclado aberto.
  const sheetOpen = useSheetOpen();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        // Barra do layout: gray-700, borda superior gray-800, padding
        // 24/20, icone 24 com gap 12 ate o rotulo de 14px (altura 97).
        tabBarStyle: {
          backgroundColor: theme.colors.gray700,
          borderTopColor: theme.colors.gray800,
          height: 97,
          paddingTop: 20,
          paddingBottom: 20,
          paddingHorizontal: 24,
          display: sheetOpen ? "none" : "flex",
        },
        tabBarItemStyle: { gap: 12 },
        tabBarIcon: ({ focused }) => (
          <Icon
            name={
              focused
                ? tabIcons[route.name].active
                : tabIcons[route.name].inactive
            }
            size={24}
            color={focused ? theme.colors.greenBase : theme.colors.textMuted}
          />
        ),
        tabBarLabel: ({ focused }) => (
          <Text
            style={{
              fontFamily: focused
                ? theme.fonts.textMedium
                : theme.fonts.text,
              fontSize: 14,
              lineHeight: 21,
              color: focused ? theme.colors.gray200 : theme.colors.textMuted,
            }}
          >
            {route.name}
          </Text>
        ),
      })}
    >
      <Tab.Screen name="Atividades" component={ActivitiesStack} />
      <Tab.Screen name="Resumo" component={Summary} />
      <Tab.Screen name="Participantes" component={Participants} />
    </Tab.Navigator>
  );
}

export function Routes() {
  const { ready, user } = useApp();
  const [authScreen, setAuthScreen] = useState<"login" | "register">("login");

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.colors.greenLight} size="large" />
      </View>
    );
  }

  if (!user) {
    return authScreen === "login" ? (
      <Login onCreateAccount={() => setAuthScreen("register")} />
    ) : (
      <Register onLogin={() => setAuthScreen("login")} />
    );
  }

  return (
    <SheetVisibilityProvider>
      <NavigationContainer
        theme={{
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background: theme.colors.gray800,
            card: theme.colors.gray700,
            text: theme.colors.gray100,
            border: theme.colors.gray600,
            primary: theme.colors.greenBase,
          },
        }}
      >
        <MainTabs />
      </NavigationContainer>
    </SheetVisibilityProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: theme.colors.gray800,
    alignItems: "center",
    justifyContent: "center",
  },
});
