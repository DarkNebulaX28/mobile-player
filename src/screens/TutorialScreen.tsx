import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Animated, Image, PanResponder, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import NetworkBackground from '../components/NetworkBackground';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Tutorial'>;
};

const slides = [
  {
    title: '¡BIENVENIDO!',
    description: 'Encuentra el Número es un juego competitivo de velocidad y precisión.\n\nCrea tu sala principal en:\nhttps://juego.nebulaxstudio.top/',
    icon: require('../../assets/Logo_Mobil.png')
  },
  {
    title: 'EL CONTROLADOR',
    description: 'Usa tu pantalla para ingresar coordenadas (A-H, 1-8) al instante.',
    icon: require('../../assets/Logo.png')
  },
  {
    title: '¡SABOTEA!',
    description: 'Gana cartas de poder con aciertos consecutivos y congela a tus rivales.',
    icon: require('../../assets/Logo_Horizontal.png')
  },
  {
    title: 'IDENTIFÍCATE',
    description: '¿Cómo te llamarán en el campo de batalla?',
    icon: require('../../assets/Logo.png'),
    isForm: true
  }
];

export default function TutorialScreen({ navigation }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [username, setUsername] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const currentIndexRef = useRef(currentIndex);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      })
    ]).start();
  }, [currentIndex]);

  const completeTutorial = async () => {
    if (!username.trim()) return;
    try {
      await AsyncStorage.setItem('@username', username);
      await AsyncStorage.setItem('@has_seen_tutorial', 'true');
      navigation.reset({
        index: 0,
        routes: [{ name: 'Join' }],
      });
    } catch (e) {
      console.error(e);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (e, gestureState) => {
        // No interceptar gestos si es un toque rápido (para permitir el teclado/botones)
        if (Math.abs(gestureState.dx) < 10 && Math.abs(gestureState.dy) < 10) return false;
        // Evitar swiping left en la última pantalla si es el form
        if (currentIndexRef.current === slides.length - 1 && gestureState.dx < 0) return false;
        return true;
      },
      onPanResponderRelease: (e, gestureState) => {
        const currentIdx = currentIndexRef.current;
        // Swipe Left (Avanzar)
        if (gestureState.dx < -50) {
          if (currentIdx < slides.length - 1) {
            fadeAnim.setValue(0);
            slideAnim.setValue(50);
            setCurrentIndex(currentIdx + 1);
          }
        } 
        // Swipe Right (Retroceder)
        else if (gestureState.dx > 50) {
          if (currentIdx > 0) {
            fadeAnim.setValue(0);
            slideAnim.setValue(-50);
            setCurrentIndex(currentIdx - 1);
          }
        }
      }
    })
  ).current;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: '#050b14' }}>
      <NetworkBackground />
      <SafeAreaView style={{ flex: 1 }} {...panResponder.panHandlers}>
        <Animated.View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: fadeAnim, transform: [{ translateY: slideAnim }], padding: 20 }}>
          <Image 
            source={slides[currentIndex].icon} 
            style={{ width: 250, height: 250, resizeMode: 'contain', marginBottom: 40 }} 
          />
          <Text style={{ color: '#00F2FE', fontSize: 32, fontFamily: 'Outfit_900Black', marginBottom: 15, letterSpacing: -1, textShadowColor: 'rgba(0, 242, 254, 0.5)', textShadowOffset: {width: 0, height: 0}, textShadowRadius: 10 }}>
            {slides[currentIndex].title}
          </Text>
          <Text style={{ color: '#A0AEC0', fontSize: 18, fontFamily: 'Outfit_400Regular', textAlign: 'center', lineHeight: 26, paddingHorizontal: 20, marginBottom: slides[currentIndex].isForm ? 30 : 0 }}>
            {slides[currentIndex].description}
          </Text>

          {slides[currentIndex].isForm && (
            <View style={{ width: '100%', maxWidth: 300 }}>
              <TextInput
                style={{
                  backgroundColor: 'rgba(0,0,0,0.5)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 10,
                  color: '#fff',
                  fontSize: 18,
                  fontFamily: 'Outfit_700Bold',
                  padding: 15,
                  marginBottom: 20,
                  textAlign: 'center'
                }}
                placeholder="TU APODO"
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={username}
                onChangeText={setUsername}
                maxLength={15}
              />
              <TouchableOpacity 
                onPress={completeTutorial}
                disabled={!username.trim()}
                style={{
                  backgroundColor: username.trim() ? 'rgba(0, 242, 254, 0.2)' : 'rgba(255,255,255,0.05)',
                  borderWidth: 2,
                  borderColor: username.trim() ? '#00F2FE' : 'transparent',
                  padding: 15,
                  borderRadius: 12,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: username.trim() ? '#00F2FE' : '#A0AEC0', fontSize: 16, fontFamily: 'Outfit_700Bold' }}>COMENZAR AVENTURA</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>

        <View style={{ width: '100%', padding: 30, paddingBottom: 50 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 30, gap: 10 }}>
            {slides.map((_, index) => (
              <View 
                key={index} 
                style={{ 
                  height: 8, 
                  width: index === currentIndex ? 24 : 8, 
                  borderRadius: 4, 
                  backgroundColor: index === currentIndex ? '#00F2FE' : 'rgba(255,255,255,0.2)',
                  shadowColor: index === currentIndex ? '#00F2FE' : 'transparent',
                  shadowOpacity: 0.8,
                  shadowRadius: 5,
                  elevation: 5
                }} 
              />
            ))}
          </View>

          <Text style={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', fontSize: 12, marginTop: 10 }}>
            {currentIndex < slides.length - 1 ? '⬅ Desliza a la izquierda para avanzar' : 'Completa tu perfil para iniciar'}
          </Text>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
