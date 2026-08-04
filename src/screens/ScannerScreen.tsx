import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, CameraView, useCameraPermissions } from 'expo-camera';
import { ArrowLeft } from 'lucide-react-native';
import NetworkBackground from '../components/NetworkBackground';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Scanner'>;
};

export default function ScannerScreen({ navigation }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: '#050b14' }}>
        <NetworkBackground />
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ color: '#fff', fontSize: 18, textAlign: 'center', marginBottom: 20, fontFamily: 'Outfit_400Regular' }}>
            Necesitamos tu permiso para usar la cámara y escanear el QR.
          </Text>
          <TouchableOpacity 
            onPress={requestPermission}
            style={{ backgroundColor: '#00F2FE', padding: 15, borderRadius: 10 }}
          >
            <Text style={{ color: '#0A0C16', fontFamily: 'Outfit_900Black' }}>CONCEDER PERMISO</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    );
  }

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    setScanned(true);
    try {
      // data should be like http://192.168.1.52:3000/play?pin=XYZW
      const url = new URL(data);
      const pin = url.searchParams.get('pin');
      const ip = url.hostname;

      if (ip === 'localhost' || ip === '127.0.0.1') {
        Alert.alert(
          'Dirección Local No Válida', 
          'Estás escaneando un QR de "localhost". Debes abrir la versión web en tu PC usando su IP local (ej. 192.168.1.52) en vez de localhost para que el móvil pueda conectarse.',
          [{ text: 'Entendido', onPress: () => setScanned(false) }]
        );
        return;
      }

      if (pin) {
        navigation.navigate('Join', { pin: pin.toUpperCase(), ip });
      } else {
        Alert.alert('Código Inválido', 'El código QR escaneado no pertenece a Encuentra el Número.', [
          { text: 'Intentar de nuevo', onPress: () => setScanned(false) }
        ]);
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo interpretar el código QR.', [
        { text: 'Intentar de nuevo', onPress: () => setScanned(false) }
      ]);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#050b14' }}>
      <NetworkBackground />
      <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 20, zIndex: 10, position: 'absolute', top: 40 }}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 50 }}>
          <ArrowLeft color="#fff" size={24} />
        </TouchableOpacity>
      </View>

      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />
      
      {/* Overlay positioned absolutely over CameraView */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', pointerEvents: 'none' }}>
        <View style={{ width: 250, height: 250, borderWidth: 2, borderColor: '#00F2FE', backgroundColor: 'transparent' }} />
        <Text style={{ color: '#fff', marginTop: 20, fontSize: 16, fontFamily: 'Outfit_700Bold' }}>Apunta al código QR en la pantalla</Text>
      </View>
      </SafeAreaView>
    </View>
  );
}
