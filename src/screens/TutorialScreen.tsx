import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Animated,
  PanResponder,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Crosshair, QrCode, ShieldAlert, UserCheck, Zap } from 'lucide-react-native';
import { RootStackParamList } from '../../App';
import NetworkBackground from '../components/NetworkBackground';
import { NebulaXLogo } from '../components/NebulaXLogo';
import { TactileButton } from '../components/TactileButton';
import { COLORS, FONTS, getInitials, sanitizeUsername } from '../theme/tokens';
import { triggerHaptic } from '../utils/network';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Tutorial'>;
};

const SLIDES = [
  {
    key: 'welcome',
    badge: 'ARENA MULTIJUGADOR',
    title: 'ENCUENTRA EL NÚMERO',
    description:
      'Convierte tu móvil en un mando táctico de alta velocidad. Crea una sala en juego.nebulaxstudio.top y compite en tiempo real.',
    accent: COLORS.cyan,
    Icon: QrCode,
    isForm: false,
  },
  {
    key: 'controller',
    badge: 'VECTOR DE PUNTERÍA',
    title: 'MANDO INSTANTÁNEO',
    description:
      'Elige columna (letra) y fila (número) con precisión milimétrica. Resuelve cálculos mentales y dispara antes que tus rivales.',
    accent: '#38BDF8',
    Icon: Crosshair,
    isForm: false,
  },
  {
    key: 'powerups',
    badge: '9 PODERES TÁCTICOS',
    title: 'SABOTEA Y DEFIENDE',
    description:
      'Encadena aciertos para recargar Radar, Escudo, Torbellino, Congelar o Espejo. Evita fallar 3 veces seguidas para no sobrecalentarte.',
    accent: COLORS.purple,
    Icon: Zap,
    isForm: false,
  },
  {
    key: 'identity',
    badge: 'IDENTIDAD DE OPERADOR',
    title: 'IDENTIFÍCATE',
    description: 'Elige el apodo con el que aparecerás en la pantalla principal y el podio.',
    accent: COLORS.success,
    Icon: UserCheck,
    isForm: true,
  },
] as const;

export default function TutorialScreen({ navigation }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [username, setUsername] = useState('');
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(28));

  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(24);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentIndex, fadeAnim, slideAnim]);

  const completeTutorial = async () => {
    const cleanName = sanitizeUsername(username).trim();
    if (!cleanName) return;
    try {
      await AsyncStorage.setItem('@username', cleanName);
      await AsyncStorage.setItem('@has_seen_tutorial', 'true');
      void triggerHaptic('success');
      navigation.reset({
        index: 0,
        routes: [{ name: 'Join' }],
      });
    } catch {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Join' }],
      });
    }
  };

  const skipToIdentity = () => {
    setCurrentIndex(SLIDES.length - 1);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: (_e, gestureState) => {
          if (Math.abs(gestureState.dx) < 12 && Math.abs(gestureState.dy) < 12) return false;
          if (currentIndex === SLIDES.length - 1 && gestureState.dx < 0) return false;
          return true;
        },
        onPanResponderRelease: (_e, gestureState) => {
          if (gestureState.dx < -45 && currentIndex < SLIDES.length - 1) {
            void triggerHaptic('light');
            setCurrentIndex(currentIndex + 1);
          } else if (gestureState.dx > 45 && currentIndex > 0) {
            void triggerHaptic('light');
            setCurrentIndex(currentIndex - 1);
          }
        },
      }),
    [currentIndex]
  );

  const slide = SLIDES[currentIndex];
  const IconComp = slide.Icon;
  const cleanName = sanitizeUsername(username).trim();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}>
      <NetworkBackground />
      <SafeAreaView style={styles.safeArea} {...panResponder.panHandlers}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <NebulaXLogo variant="mark" size={28} animated={false} />
            <Text style={styles.brandLabel}>NEBULAX STUDIO</Text>
          </View>
          {currentIndex < SLIDES.length - 1 && (
            <TactileButton onPress={skipToIdentity} style={styles.skipBtn}>
              <Text style={styles.skipText}>OMITIR</Text>
            </TactileButton>
          )}
        </View>

        {/* Main Slide Card */}
        <Animated.View
          style={[styles.stage, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={[styles.iconHalo, { borderColor: `${slide.accent}66` }]}>
            {currentIndex === 0 ? (
              <NebulaXLogo variant="mark" size={76} animated />
            ) : (
              <IconComp color={slide.accent} size={42} />
            )}
          </View>

          <View style={[styles.badgePill, { borderColor: `${slide.accent}55` }]}>
            <Text style={[styles.badgeText, { color: slide.accent }]}>{slide.badge}</Text>
          </View>

          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.description}>{slide.description}</Text>

          {slide.isForm && (
            <View style={styles.formBox}>
              <View style={styles.inputRow}>
                <View style={styles.avatarPreview}>
                  <Text style={styles.avatarText}>{getInitials(cleanName || 'NX')}</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="Tu apodo (Ej. CyberNinja)"
                  placeholderTextColor={COLORS.textMuted}
                  value={username}
                  onChangeText={(val) => setUsername(sanitizeUsername(val))}
                  maxLength={12}
                  returnKeyType="done"
                  onSubmitEditing={completeTutorial}
                />
              </View>

              <View style={styles.helperRow}>
                <ShieldAlert size={13} color={COLORS.textSecondary} />
                <Text style={styles.helperText}>
                  Máximo 12 caracteres. Editable luego en Ajustes.
                </Text>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Bottom Progress + Primary CTA */}
        <View style={styles.footer}>
          <View style={styles.dotsRow}>
            {SLIDES.map((s, idx) => (
              <View
                key={s.key}
                style={[
                  styles.dot,
                  idx === currentIndex
                    ? { width: 26, backgroundColor: COLORS.cyan }
                    : { width: 8, backgroundColor: 'rgba(255,255,255,0.2)' },
                ]}
              />
            ))}
          </View>

          {slide.isForm ? (
            <TactileButton
              haptic="medium"
              disabled={!cleanName}
              onPress={completeTutorial}
              style={[
                styles.primaryBtn,
                cleanName ? styles.primaryBtnReady : styles.primaryBtnDisabled,
              ]}>
              <Text
                style={[
                  styles.primaryBtnText,
                  { color: cleanName ? '#050811' : COLORS.textMuted },
                ]}>
                COMENZAR AVENTURA
              </Text>
              <ArrowRight size={18} color={cleanName ? '#050811' : COLORS.textMuted} />
            </TactileButton>
          ) : (
            <TactileButton
              onPress={() => setCurrentIndex((prev) => Math.min(SLIDES.length - 1, prev + 1))}
              style={[styles.primaryBtn, styles.primaryBtnReady]}>
              <Text style={[styles.primaryBtnText, { color: '#050811' }]}>SIGUIENTE</Text>
              <ArrowRight size={18} color="#050811" />
            </TactileButton>
          )}
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgVoid },
  safeArea: { flex: 1, paddingHorizontal: 20, justifyContent: 'space-between' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandLabel: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 11,
    letterSpacing: 1.5,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  skipText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 1,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  iconHalo: {
    width: 104,
    height: 104,
    borderRadius: 28,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    marginBottom: 12,
  },
  badgeText: {
    fontFamily: FONTS.black,
    fontSize: 10,
    letterSpacing: 1.4,
  },
  title: {
    color: COLORS.textPrimary,
    fontFamily: FONTS.black,
    fontSize: 27,
    textAlign: 'center',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  description: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    maxWidth: 340,
  },
  formBox: {
    width: '100%',
    maxWidth: 360,
    marginTop: 24,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    padding: 16,
    gap: 10,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarPreview: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#3B82F6',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontFamily: FONTS.black,
    fontSize: 15,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.bgInset,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    borderRadius: 10,
    color: '#fff',
    fontFamily: FONTS.bold,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  helperRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  helperText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 11.5,
  },
  footer: { paddingBottom: 16, gap: 16 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { height: 7, borderRadius: 999 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
  },
  primaryBtnReady: {
    backgroundColor: COLORS.cyan,
  },
  primaryBtnDisabled: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  primaryBtnText: {
    fontFamily: FONTS.black,
    fontSize: 14,
    letterSpacing: 1.2,
  },
});
