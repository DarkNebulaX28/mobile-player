import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Orbitron_700Bold,
  Orbitron_800ExtraBold,
  Orbitron_900Black,
} from '@expo-google-fonts/orbitron';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import TutorialScreen from './src/screens/TutorialScreen';
import JoinScreen from './src/screens/JoinScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import GameScreen from './src/screens/GameScreen';
import { COLORS } from './src/theme/tokens';
import { loadHapticsPreference } from './src/utils/network';
import { AppUpdateInfo, checkForAppUpdate } from './src/updates/updateService';
import { UpdatePromptModal } from './src/updates/UpdatePromptModal';

export type RootStackParamList = {
  Tutorial: undefined;
  Join: { pin?: string; ip?: string } | undefined;
  Scanner: undefined;
  Settings: undefined;
  Game: { pin: string; username: string; color: string; serverIp: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const NEBULAX_NAV_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.bgVoid,
    card: COLORS.bgVoid,
  },
};

export default function App() {
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<AppUpdateInfo | null>(null);

  const [fontsLoaded] = useFonts({
    Orbitron_700Bold,
    Orbitron_800ExtraBold,
    Orbitron_900Black,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [hasSeenTutorial] = await Promise.all([
          AsyncStorage.getItem('@has_seen_tutorial'),
          loadHapticsPreference(),
        ]);
        setInitialRoute(hasSeenTutorial ? 'Join' : 'Tutorial');
      } catch {
        setInitialRoute('Tutorial');
      }
    };
    void bootstrap();
  }, []);

  useEffect(() => {
    StatusBar.setHidden(true, 'fade');
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        StatusBar.setHidden(true, 'fade');
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!initialRoute || !fontsLoaded) return;
    let cancelled = false;
    void checkForAppUpdate().then((update) => {
      if (!cancelled && update) {
        setAvailableUpdate(update);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialRoute, fontsLoaded]);

  if (!initialRoute || !fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={NEBULAX_NAV_THEME}>
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.bgVoid },
            animation: 'fade_from_bottom',
          }}>
          <Stack.Screen name="Tutorial" component={TutorialScreen} />
          <Stack.Screen name="Join" component={JoinScreen} />
          <Stack.Screen name="Scanner" component={ScannerScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="Game" component={GameScreen} options={{ gestureEnabled: false }} />
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar style="light" hidden hideTransitionAnimation="fade" />
      <UpdatePromptModal update={availableUpdate} onClose={() => setAvailableUpdate(null)} />
    </SafeAreaProvider>
  );
}
