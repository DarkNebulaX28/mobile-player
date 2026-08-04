import React, { useEffect, useState } from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Outfit_400Regular, Outfit_700Bold, Outfit_900Black } from '@expo-google-fonts/outfit';

import './global.css';

import TutorialScreen from './src/screens/TutorialScreen';
import JoinScreen from './src/screens/JoinScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import GameScreen from './src/screens/GameScreen';

export type RootStackParamList = {
  Tutorial: undefined;
  Join: { pin?: string; ip?: string } | undefined;
  Scanner: undefined;
  Settings: undefined;
  Game: { pin: string; username: string; color: string; serverIp: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);

  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_700Bold,
    Outfit_900Black,
  });

  useEffect(() => {
    const checkTutorial = async () => {
      try {
        const hasSeenTutorial = await AsyncStorage.getItem('@has_seen_tutorial');
        if (hasSeenTutorial) {
          setInitialRoute('Join');
        } else {
          setInitialRoute('Tutorial');
        }
      } catch (e) {
        setInitialRoute('Tutorial');
      }
    };
    checkTutorial();
  }, []);

  if (!initialRoute || !fontsLoaded) {
    return null; // Return null to keep the splash screen visible until loaded
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={DarkTheme}>
        <Stack.Navigator 
          initialRouteName={initialRoute}
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#0A0C16' }
          }}
        >
          <Stack.Screen name="Tutorial" component={TutorialScreen} />
          <Stack.Screen name="Join" component={JoinScreen} />
          <Stack.Screen name="Scanner" component={ScannerScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="Game" component={GameScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
