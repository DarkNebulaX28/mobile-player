import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Save } from 'lucide-react-native';
import NetworkBackground from '../components/NetworkBackground';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Settings'>;
};

export default function SettingsScreen({ navigation }: Props) {
  const [username, setUsername] = useState('');
  const [serverIp, setServerIp] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const storedName = await AsyncStorage.getItem('@username');
        const storedIp = await AsyncStorage.getItem('@server_ip');
        const defaultIp = (process && process.env && process.env.EXPO_PUBLIC_BACKEND_URL) || '';
        
        if (storedName) setUsername(storedName);
        if (storedIp) setServerIp(storedIp);
        else setServerIp(defaultIp);
      } catch(e){
        console.error(e);
      }
    };
    loadData();
  }, []);

  const handleSave = async () => {
    await AsyncStorage.setItem('@username', username);
    await AsyncStorage.setItem('@server_ip', serverIp);
    Alert.alert('Guardado', 'Configuración guardada correctamente.');
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#050b14' }}>
      <NetworkBackground />
      <SafeAreaView style={{ flex: 1, padding: 20 }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 30 }}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 10, marginRight: 15 }}>
          <ArrowLeft color="#fff" size={24} />
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontSize: 24, fontFamily: 'Outfit_900Black' }}>Configuración</Text>
      </View>

      <View style={{ backgroundColor: 'rgba(17, 24, 39, 0.75)', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 40 }}>
        <Text style={{ color: '#A0AEC0', fontSize: 12, fontFamily: 'Outfit_700Bold', marginBottom: 10, letterSpacing: 1 }}>TU APODO POR DEFECTO</Text>
        <TextInput
          style={{
            backgroundColor: 'rgba(0,0,0,0.5)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
            borderRadius: 10,
            color: '#fff',
            fontSize: 16,
            fontFamily: 'Outfit_400Regular',
            padding: 15,
            marginBottom: 25
          }}
          placeholder="Ej. Ninja"
          placeholderTextColor="rgba(255,255,255,0.3)"
          value={username}
          onChangeText={setUsername}
        />

        <Text style={{ color: '#A0AEC0', fontSize: 12, fontFamily: 'Outfit_700Bold', marginBottom: 10, letterSpacing: 1 }}>IP DEL SERVIDOR / DOMINIO</Text>
        <TextInput
          style={{
            backgroundColor: 'rgba(0,0,0,0.5)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
            borderRadius: 10,
            color: '#fff',
            fontSize: 16,
            fontFamily: 'Outfit_400Regular',
            padding: 15,
            marginBottom: 10
          }}
          placeholder="Ej. 192.168.1.52 o mi-juego.com"
          placeholderTextColor="rgba(255,255,255,0.3)"
          value={serverIp}
          onChangeText={setServerIp}
          autoCapitalize="none"
          keyboardType="url"
        />
        <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, fontFamily: 'Outfit_400Regular', marginBottom: 30 }}>
          Normalmente, la IP se configura al escanear el QR desde la pantalla principal.
        </Text>

        <TouchableOpacity 
          onPress={handleSave}
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(46, 204, 113, 0.15)',
            borderWidth: 2,
            borderColor: '#2ecc71',
            borderRadius: 12,
            padding: 18,
            shadowColor: '#2ecc71',
            shadowOpacity: 0.3,
            shadowRadius: 10,
            elevation: 5,
            gap: 10
          }}
        >
          <Save color="#2ecc71" size={20} />
          <Text style={{ color: '#2ecc71', fontSize: 16, fontFamily: 'Outfit_700Bold', letterSpacing: 1 }}>GUARDAR CAMBIOS</Text>
        </TouchableOpacity>
      </View>
      </SafeAreaView>
    </View>
  );
}
