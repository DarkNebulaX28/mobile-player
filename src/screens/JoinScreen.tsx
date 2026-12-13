import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BackHandler,
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Animated,
  StyleSheet,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gamepad2, Play, QrCode, Settings, Smartphone } from 'lucide-react-native';
import { RootStackParamList } from '../../App';
import NetworkBackground from '../components/NetworkBackground';
import { NebulaXLogo } from '../components/NebulaXLogo';
import { TactileButton } from '../components/TactileButton';
import { ConfirmExitModal } from '../components/ConfirmExitModal';
import {
  COLORS,
  FONTS,
  NEBULAX_PALETTE,
  getInitials,
  sanitizePin,
  sanitizeUsername,
} from '../theme/tokens';
import { DEFAULT_BACKEND_URL, triggerHaptic } from '../utils/network';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Join'>;
  route: RouteProp<RootStackParamList, 'Join'>;
};

export default function JoinScreen({ navigation, route }: Props) {
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('Jugador');
  const [selectedColor, setSelectedColor] = useState(NEBULAX_PALETTE[1].hex);
  const [serverIp, setServerIp] = useState(DEFAULT_BACKEND_URL);
  const [isPinFocused, setIsPinFocused] = useState(false);
  const [showAppExitConfirm, setShowAppExitConfirm] = useState(false);
  const [caretOpacity] = useState(() => new Animated.Value(1));

  const pinInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const selectedColorRef = useRef(selectedColor);
  const autoConnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;

      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (showAppExitConfirm) {
          setShowAppExitConfirm(false);
          return true;
        }
        setShowAppExitConfirm(true);
        return true;
      });

      return () => subscription.remove();
    }, [showAppExitConfirm])
  );

  useEffect(() => {
    if (!isPinFocused) {
      caretOpacity.setValue(0);
      return;
    }
    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(caretOpacity, { toValue: 1, duration: 10, useNativeDriver: true }),
        Animated.delay(490),
        Animated.timing(caretOpacity, { toValue: 0, duration: 10, useNativeDriver: true }),
        Animated.delay(490),
      ])
    );
    blinkLoop.start();
    return () => blinkLoop.stop();
  }, [caretOpacity, isPinFocused]);

  useEffect(() => {
    selectedColorRef.current = selectedColor;
  }, [selectedColor]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [storedName, storedIp, storedColor] = await Promise.all([
          AsyncStorage.getItem('@username'),
          AsyncStorage.getItem('@server_ip'),
          AsyncStorage.getItem('@player_color'),
        ]);
        if (storedName) setUsername(sanitizeUsername(storedName));
        if (storedIp) setServerIp(storedIp);
        if (storedColor && NEBULAX_PALETTE.some((c) => c.hex === storedColor)) {
          setSelectedColor(storedColor);
          selectedColorRef.current = storedColor;
        }
      } catch {
        // Keep defaults
      }
    };
    void loadData();

    return () => {
      if (autoConnectTimerRef.current) clearTimeout(autoConnectTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const paramPin = route.params?.pin;
    if (!paramPin) return;

    const cleanPin = sanitizePin(paramPin);
    const paramIp = route.params?.ip;
    const nextIp = paramIp || serverIp || DEFAULT_BACKEND_URL;
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      setPin(cleanPin);
      if (paramIp) setServerIp(paramIp);
    });

    if (cleanPin.length === 4) {
      if (autoConnectTimerRef.current) clearTimeout(autoConnectTimerRef.current);
      autoConnectTimerRef.current = setTimeout(async () => {
        if (cancelled) return;
        let finalUsername = sanitizeUsername(username).trim() || 'Jugador';
        let finalColor = selectedColorRef.current;
        try {
          const [storedName, storedColor] = await Promise.all([
            AsyncStorage.getItem('@username'),
            AsyncStorage.getItem('@player_color'),
          ]);
          if (storedName && storedName.trim()) finalUsername = sanitizeUsername(storedName).trim();
          if (storedColor && NEBULAX_PALETTE.some((c) => c.hex === storedColor)) {
            finalColor = storedColor;
          }
        } catch {
          // Use current state
        }

        navigation.navigate('Game', {
          pin: cleanPin,
          username: finalUsername,
          color: finalColor,
          serverIp: nextIp,
        });
      }, 900);
    }

    return () => {
      cancelled = true;
    };
  }, [route.params, navigation, serverIp, username]);

  const handleSelectColor = (hex: string) => {
    setSelectedColor(hex);
    selectedColorRef.current = hex;
    void AsyncStorage.setItem('@player_color', hex).catch(() => {});
  };

  const handleJoin = async () => {
    const cleanPin = sanitizePin(pin);
    const cleanName = sanitizeUsername(username).trim();
    if (cleanPin.length < 4 || !cleanName) return;

    try {
      await AsyncStorage.setItem('@username', cleanName);
    } catch {
      // Ignore storage error
    }

    if (autoConnectTimerRef.current) clearTimeout(autoConnectTimerRef.current);
    void triggerHaptic('medium');
    navigation.navigate('Game', {
      pin: cleanPin,
      username: cleanName,
      color: selectedColor,
      serverIp: serverIp || DEFAULT_BACKEND_URL,
    });
  };

  const activeColorMeta =
    NEBULAX_PALETTE.find((c) => c.hex === selectedColor) ?? NEBULAX_PALETTE[0];
  const cleanName = sanitizeUsername(username).trim();
  const isReadyToJoin = pin.length === 4 && cleanName.length > 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}>
      <NetworkBackground />
      <SafeAreaView style={styles.safeArea}>
        {/* Top Telemetry Bar */}
        <View style={styles.topBar}>
          <View style={styles.topBarTitle}>
            <Smartphone size={14} color={COLORS.cyan} />
            <Text style={styles.topBarText}>MANDO TÁCTICO</Text>
          </View>

          <TactileButton onPress={() => navigation.navigate('Settings')} style={styles.settingsBtn}>
            <Settings size={14} color={COLORS.textSecondary} />
            <Text style={styles.settingsText}>RED</Text>
          </TactileButton>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Exact Web Animated Brand Header */}
          <NebulaXLogo
            variant="stacked"
            size={66}
            coordinateTag={pin.length === 4 ? `SALA // ${pin}` : 'MÓVIL // v2.1'}
            animated
          />

          {/* Unified Tactical Card */}
          <View style={styles.loginCard}>
            {/* 01 // PIN + QR */}
            <View style={styles.sectionBox}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionLabel}>01 // CÓDIGO PIN DE SALA</Text>
                <TactileButton
                  onPress={() => navigation.navigate('Scanner')}
                  style={styles.qrInlineBtn}
                  accessibilityLabel="Escanear código QR">
                  <QrCode size={13} color={COLORS.cyan} />
                  <Text style={styles.qrInlineText}>QR</Text>
                </TactileButton>
              </View>

              <Pressable
                onPress={() => pinInputRef.current?.focus()}
                style={styles.pinSlotsRow}
                accessibilityLabel="Ingresar código PIN de 4 caracteres">
                {[0, 1, 2, 3].map((idx) => {
                  const char = pin[idx] || '';
                  const isActive = isPinFocused && idx === Math.min(pin.length, 3);
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.pinSlot,
                        char ? styles.pinSlotFilled : undefined,
                        isActive ? styles.pinSlotActive : undefined,
                      ]}>
                      {char ? (
                        <Text style={styles.pinSlotChar}>{char}</Text>
                      ) : isActive ? (
                        <Animated.View style={[styles.pinCaret, { opacity: caretOpacity }]} />
                      ) : null}
                    </View>
                  );
                })}

                <TextInput
                  ref={pinInputRef}
                  value={pin}
                  onChangeText={(val) => setPin(sanitizePin(val))}
                  onFocus={() => setIsPinFocused(true)}
                  onBlur={() => setIsPinFocused(false)}
                  maxLength={4}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={styles.hiddenPinInput}
                />
              </Pressable>
            </View>

            {/* 02 // OPERATOR IDENTITY */}
            <View style={styles.sectionBox}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionLabel}>02 // IDENTIDAD DE OPERADOR</Text>
                <Text style={styles.counterText}>{username.length}/12</Text>
              </View>

              <View style={styles.identityRow}>
                <View style={[styles.avatarBadge, { backgroundColor: selectedColor }]}>
                  <Text style={styles.avatarText}>{getInitials(cleanName || 'NX')}</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="Tu apodo (Ej. CyberNinja)"
                  placeholderTextColor={COLORS.textMuted}
                  maxLength={12}
                  value={username}
                  onChangeText={(val) => setUsername(sanitizeUsername(val))}
                />
              </View>
            </View>

            {/* 03 // COLOR PALETTE */}
            <View style={styles.sectionBox}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionLabel}>03 // FRECUENCIA CROMÁTICA</Text>
                <Text style={[styles.colorName, { color: activeColorMeta.hex }]}>
                  ● {activeColorMeta.name.toUpperCase()}
                </Text>
              </View>

              <View style={styles.paletteRow}>
                {NEBULAX_PALETTE.map((c) => {
                  const isActive = selectedColor === c.hex;
                  return (
                    <TactileButton
                      key={c.hex}
                      onPress={() => handleSelectColor(c.hex)}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: c.hex },
                        isActive ? styles.colorCircleActive : undefined,
                      ]}
                      accessibilityLabel={`Color ${c.name}`}>
                      <View />
                    </TactileButton>
                  );
                })}
              </View>
            </View>

            {/* PRIMARY CTA */}
            <TactileButton
              haptic="medium"
              disabled={!isReadyToJoin}
              onPress={handleJoin}
              style={[styles.launchBtn, !isReadyToJoin && styles.launchBtnMuted]}>
              <View style={styles.launchIconBox}>
                <Gamepad2 size={18} color={COLORS.cyan} />
              </View>
              <View style={styles.launchTextCol}>
                <Text style={styles.launchTitle}>ENTRAR A LA ARENA</Text>
                <Text style={styles.launchSub}>
                  {pin.length === 4 ? `SINCRONIZAR CON SALA ${pin}` : 'INGRESA EL PIN DE 4 DÍGITOS'}
                </Text>
              </View>
              <Play
                size={16}
                color={isReadyToJoin ? '#050811' : COLORS.textMuted}
                fill={isReadyToJoin ? '#050811' : 'none'}
              />
            </TactileButton>
          </View>
        </ScrollView>
      </SafeAreaView>
      <ConfirmExitModal
        visible={showAppExitConfirm}
        badge="CONFIRMAR SALIDA"
        title="¿SALIR DE LA APP?"
        message="¿Seguro que deseas cerrar Encuentra el Número?"
        confirmLabel="SÍ, SALIR"
        cancelLabel="CANCELAR"
        onConfirm={() => {
          setShowAppExitConfirm(false);
          BackHandler.exitApp();
        }}
        onCancel={() => setShowAppExitConfirm(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgVoid },
  safeArea: { flex: 1, paddingHorizontal: 16 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 6,
    borderRadius: 12,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.22)',
  },
  topBarTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topBarText: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  settingsText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 14,
  },
  brandHeader: { alignItems: 'center', gap: 4 },
  pillsRow: { flexDirection: 'row', gap: 6, marginTop: 6, marginBottom: 2 },
  brandPillCyan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 242, 254, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.28)',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.cyan,
  },
  brandPillTextCyan: {
    color: COLORS.cyan,
    fontFamily: FONTS.bold,
    fontSize: 9,
    letterSpacing: 1,
  },
  brandPillPurple: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: COLORS.purpleSoft,
    borderWidth: 1,
    borderColor: COLORS.purpleBorder,
  },
  brandPillTextPurple: {
    color: '#D8B4FE',
    fontFamily: FONTS.bold,
    fontSize: 9,
    letterSpacing: 1,
  },
  titleMain: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 24,
    letterSpacing: 1.5,
    lineHeight: 26,
  },
  titleSub: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 16,
    letterSpacing: 3.5,
    lineHeight: 20,
  },
  loginCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: COLORS.bgSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    padding: 16,
    gap: 12,
  },
  sectionBox: {
    backgroundColor: 'rgba(5, 8, 17, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  qrInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  qrInlineText: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  pinSlotsRow: {
    position: 'relative',
    flexDirection: 'row',
    gap: 10,
  },
  pinSlot: {
    flex: 1,
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.bgInset,
    borderWidth: 2,
    borderColor: 'rgba(0, 242, 254, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinSlotFilled: {
    borderColor: COLORS.cyan,
    backgroundColor: 'rgba(0, 242, 254, 0.14)',
  },
  pinSlotActive: {
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(0, 242, 254, 0.1)',
  },
  pinSlotChar: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 24,
  },
  pinCaret: {
    width: 2.5,
    height: 22,
    borderRadius: 2,
    backgroundColor: COLORS.cyan,
  },
  hiddenPinInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.01,
    fontSize: 20,
    color: 'transparent',
  },
  counterText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10,
  },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarBadge: {
    width: 44,
    height: 44,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 15 },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.bgInset,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    borderRadius: 10,
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  colorName: {
    fontFamily: FONTS.black,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  paletteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  colorCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  colorCircleActive: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.1 }],
  },
  launchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: COLORS.cyan,
  },
  launchBtnMuted: {
    backgroundColor: 'rgba(0, 242, 254, 0.25)',
  },
  launchIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(5, 8, 17, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  launchTextCol: { flex: 1 },
  launchTitle: {
    color: '#050811',
    fontFamily: FONTS.black,
    fontSize: 14,
    letterSpacing: 0.8,
  },
  launchSub: {
    color: 'rgba(5, 8, 17, 0.78)',
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
});
