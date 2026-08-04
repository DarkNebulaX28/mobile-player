import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Animated, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings, QrCode, Keyboard } from 'lucide-react-native';
import NetworkBackground from '../components/NetworkBackground';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Join'>;
  route: RouteProp<RootStackParamList, 'Join'>;
};

const NEON_COLORS = ['#00F2FE', '#9b59b6', '#e74c3c', '#f1c40f', '#2ecc71', '#e67e22', '#ff00ff', '#ffffff'];

export default function JoinScreen({ navigation, route }: Props) {
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('Jugador');
  const [selectedColor, setSelectedColor] = useState(NEON_COLORS[0]);
  const [serverIp, setServerIp] = useState('');
  
  const [showManualInput, setShowManualInput] = useState(false);

  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Floating animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -15, duration: 1500, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1500, useNativeDriver: true })
      ])
    ).start();

    const loadData = async () => {
      try {
        const storedName = await AsyncStorage.getItem('@username');
        const storedIp = await AsyncStorage.getItem('@server_ip');
        const defaultIp = (process && process.env && process.env.EXPO_PUBLIC_BACKEND_URL) || '';

        if (storedName) setUsername(storedName);
        if (storedIp) setServerIp(storedIp);
        else setServerIp(defaultIp);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  const selectedColorRef = useRef(selectedColor);
  useEffect(() => {
    selectedColorRef.current = selectedColor;
  }, [selectedColor]);

  useEffect(() => {
    // Si viene del Scanner y ya tenemos pin, ip -> autoconectar
    if (route.params?.pin && route.params?.ip) {
      setPin(route.params.pin);
      
      let finalIp = route.params.ip;
      // If the scanned IP is a domain (like vercel.app), it's probably the frontend. 
      // The socket backend is in EXPO_PUBLIC_BACKEND_URL. So fallback to environment variable.
      if (/[a-zA-Z]/.test(finalIp) && !finalIp.includes('localhost')) {
        finalIp = (process && process.env && process.env.EXPO_PUBLIC_BACKEND_URL) || serverIp || finalIp;
      }
      
      setServerIp(finalIp);
      
      const autoConnect = async () => {
        let finalUsername = username;
        try {
          const stored = await AsyncStorage.getItem('@username');
          if (stored) finalUsername = stored;
        } catch (e) {}

        // Retrasar ligeramente para que se vea la transición y puedan escoger color rápido si quieren
        setTimeout(() => {
          navigation.navigate('Game', {
            pin: route.params!.pin,
            username: finalUsername,
            color: selectedColorRef.current,
            serverIp: finalIp
          });
        }, 1200);
      };
      
      autoConnect();
    }
  }, [route.params]);

  const handleAutoJoin = (scannedPin: string, scannedIp: string) => {
    navigation.navigate('Game', {
      pin: scannedPin,
      username,
      color: selectedColor,
      serverIp: scannedIp
    });
  };

  const handleManualJoin = () => {
    if (!pin.trim()) return;
    navigation.navigate('Game', {
      pin: pin.trim().toUpperCase(),
      username,
      color: selectedColor,
      serverIp
    });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: '#050b14' }}>
      <NetworkBackground />
      <SafeAreaView style={{ flex: 1 }}>
        
      {/* Settings Icon - Absolute to prevent layout clipping */}
      <View style={{ position: 'absolute', top: 50, right: 20, zIndex: 100 }}>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={{ padding: 10, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 50, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
          <Settings color="#fff" size={24} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
        
        {/* Animated Logo */}
        <Animated.Image 
          source={require('../../assets/Logo.png')} 
          style={{ width: 180, height: 180, resizeMode: 'contain', marginBottom: 20, transform: [{ translateY: floatAnim }] }} 
        />
        
        <Text style={{ color: '#A0AEC0', fontSize: 16, fontFamily: 'Outfit_400Regular', marginBottom: 30, textAlign: 'center' }}>
          Bienvenido, <Text style={{ color: '#00F2FE', fontFamily: 'Outfit_700Bold' }}>{username}</Text>
        </Text>

        <View style={{ width: '100%', maxWidth: 350, backgroundColor: 'rgba(17, 24, 39, 0.75)', padding: 25, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 40 }}>
          
          {/* Color Selection */}
          <Text style={{ color: '#A0AEC0', fontSize: 12, fontFamily: 'Outfit_700Bold', marginBottom: 15, letterSpacing: 1, textAlign: 'center' }}>ELIGE TU COLOR NEÓN</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 15, marginBottom: 30 }}>
            {NEON_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setSelectedColor(c)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: c,
                  borderWidth: 3,
                  borderColor: selectedColor === c ? '#fff' : 'transparent',
                  opacity: selectedColor === c ? 1 : 0.5,
                  shadowColor: c,
                  shadowOpacity: selectedColor === c ? 0.8 : 0,
                  shadowRadius: 10,
                  elevation: 8
                }}
              />
            ))}
          </View>

          {/* Action Buttons */}
          {!showManualInput ? (
            <View style={{ gap: 15 }}>
              <TouchableOpacity 
                onPress={() => navigation.navigate('Scanner')}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: 'rgba(0, 242, 254, 0.15)',
                  borderWidth: 2,
                  borderColor: '#00F2FE',
                  borderRadius: 12,
                  padding: 15,
                  shadowColor: '#00F2FE',
                  shadowOpacity: 0.3,
                  shadowRadius: 10,
                  gap: 10
                }}
              >
                <QrCode color="#00F2FE" size={24} />
                <Text style={{ color: '#00F2FE', fontSize: 16, fontFamily: 'Outfit_700Bold', letterSpacing: 1 }}>ESCANEAR QR</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setShowManualInput(true)}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                  borderRadius: 12,
                  padding: 15,
                  gap: 10
                }}
              >
                <Keyboard color="#fff" size={20} />
                <Text style={{ color: '#fff', fontSize: 14, fontFamily: 'Outfit_700Bold', letterSpacing: 1 }}>INGRESAR CÓDIGO</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text style={{ color: '#A0AEC0', fontSize: 12, fontFamily: 'Outfit_700Bold', marginBottom: 10, letterSpacing: 1 }}>CÓDIGO DE LA SALA</Text>
              <TextInput
                style={{
                  backgroundColor: 'rgba(0,0,0,0.5)',
                  borderWidth: 1,
                  borderColor: 'rgba(0, 242, 254, 0.3)',
                  borderRadius: 12,
                  color: '#00F2FE',
                  fontSize: 32,
                  fontFamily: 'Outfit_900Black',
                  textAlign: 'center',
                  letterSpacing: 10,
                  padding: 15,
                  marginBottom: 20
                }}
                placeholder="XXXX"
                placeholderTextColor="rgba(0, 242, 254, 0.1)"
                maxLength={4}
                autoCapitalize="characters"
                value={pin}
                onChangeText={setPin}
              />
              
              <TouchableOpacity 
                onPress={handleManualJoin}
                disabled={pin.length < 4}
                style={{
                  backgroundColor: pin.length === 4 ? 'rgba(0, 242, 254, 0.15)' : 'rgba(255,255,255,0.05)',
                  borderWidth: 2,
                  borderColor: pin.length === 4 ? '#00F2FE' : 'transparent',
                  borderRadius: 12,
                  padding: 15,
                  alignItems: 'center',
                  marginBottom: 10
                }}
              >
                <Text style={{ color: pin.length === 4 ? '#00F2FE' : '#A0AEC0', fontSize: 18, fontFamily: 'Outfit_700Bold', letterSpacing: 1 }}>UNIRSE AL JUEGO</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setShowManualInput(false)} style={{ padding: 10 }}>
                <Text style={{ color: '#A0AEC0', textAlign: 'center', fontFamily: 'Outfit_400Regular' }}>Volver</Text>
              </TouchableOpacity>
            </View>
          )}

        </View>
      </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
