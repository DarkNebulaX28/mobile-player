import React, { useState, useEffect } from 'react';
import { View, Text, Alert, Animated, StyleSheet } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ArrowLeft, Camera, Flashlight, FlashlightOff } from 'lucide-react-native';
import { RootStackParamList } from '../../App';
import NetworkBackground from '../components/NetworkBackground';
import { TactileButton } from '../components/TactileButton';
import { COLORS, FONTS } from '../theme/tokens';
import { parseScannedQr, triggerHaptic } from '../utils/network';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Scanner'>;
};

export default function ScannerScreen({ navigation }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [laserAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(laserAnim, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [laserAnim]);

  if (!permission) {
    return <View style={styles.root} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.root}>
        <NetworkBackground />
        <SafeAreaView style={styles.permSafe}>
          <View style={styles.permCard}>
            <View style={styles.permIconWrap}>
              <Camera size={32} color={COLORS.cyan} />
            </View>
            <Text style={styles.permTitle}>ACCESO A CÁMARA</Text>
            <Text style={styles.permDesc}>
              Necesitamos permiso para escanear el código QR mostrado en la pantalla del anfitrión.
            </Text>

            <TactileButton
              haptic="medium"
              onPress={requestPermission}
              style={styles.permPrimaryBtn}>
              <Text style={styles.permPrimaryText}>CONCEDER PERMISO</Text>
            </TactileButton>

            <TactileButton onPress={() => navigation.goBack()} style={styles.permBackBtn}>
              <Text style={styles.permBackText}>VOLVER</Text>
            </TactileButton>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const handleBarCodeScanned = ({ data }: { type: string; data: string }) => {
    setScanned(true);
    const parsed = parseScannedQr(data);

    if (!parsed.ok) {
      void triggerHaptic('error');
      if (parsed.reason === 'LOCALHOST') {
        Alert.alert(
          'Dirección local no válida',
          'Estás escaneando un QR de "localhost". Abre la web en tu PC usando su IP local (ej. 192.168.1.52) o el dominio público.',
          [{ text: 'Entendido', onPress: () => setScanned(false) }]
        );
      } else {
        Alert.alert(
          'Código QR no válido',
          'Este código no pertenece a una sala activa de Encuentra el Número.',
          [{ text: 'Intentar de nuevo', onPress: () => setScanned(false) }]
        );
      }
      return;
    }

    void triggerHaptic('success');
    navigation.navigate('Join', {
      pin: parsed.pin,
      ip: parsed.ip,
    });
  };

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 238],
  });

  return (
    <View style={styles.root}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torchOn}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />

      {/* 4-Side Darkened Scrim with Clear Center Viewfinder */}
      <View style={styles.overlayContainer} pointerEvents="none">
        <View style={styles.scrimTop} />
        <View style={styles.middleRow}>
          <View style={styles.scrimSide} />
          <View style={styles.viewfinder}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
            <Animated.View
              style={[styles.laserLine, { transform: [{ translateY: laserTranslateY }] }]}
            />
          </View>
          <View style={styles.scrimSide} />
        </View>
        <View style={styles.scrimBottom}>
          <Text style={styles.hintTitle}>APUNTA AL CÓDIGO QR</Text>
          <Text style={styles.hintSub}>La sala se sincronizará automáticamente</Text>
        </View>
      </View>

      {/* Safe-Area Top Controls */}
      <SafeAreaView style={styles.controlsOverlay} pointerEvents="box-none">
        <View style={styles.topControls}>
          <TactileButton onPress={() => navigation.goBack()} style={styles.circleBtn}>
            <ArrowLeft color="#FFFFFF" size={20} />
            <Text style={styles.circleBtnText}>VOLVER</Text>
          </TactileButton>

          <TactileButton
            onPress={() => setTorchOn((prev) => !prev)}
            style={[styles.circleBtn, torchOn && styles.circleBtnActive]}>
            {torchOn ? (
              <Flashlight color={COLORS.cyan} size={20} />
            ) : (
              <FlashlightOff color="#FFFFFF" size={20} />
            )}
            <Text style={[styles.circleBtnText, torchOn && { color: COLORS.cyan }]}>LINTERNA</Text>
          </TactileButton>
        </View>
      </SafeAreaView>
    </View>
  );
}

const SCRIM_COLOR = 'rgba(5, 7, 16, 0.72)';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgVoid },
  permSafe: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  permCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  permIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 18,
    letterSpacing: 1,
  },
  permDesc: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  permPrimaryBtn: {
    width: '100%',
    backgroundColor: COLORS.cyan,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  permPrimaryText: {
    color: '#050811',
    fontFamily: FONTS.black,
    fontSize: 13,
    letterSpacing: 1,
  },
  permBackBtn: { paddingVertical: 8 },
  permBackText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  circleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(11, 15, 28, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  circleBtnActive: {
    borderColor: COLORS.cyan,
    backgroundColor: 'rgba(0, 242, 254, 0.16)',
  },
  circleBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFill,
  },
  scrimTop: { flex: 1, backgroundColor: SCRIM_COLOR },
  middleRow: { flexDirection: 'row', height: 256 },
  scrimSide: { flex: 1, backgroundColor: SCRIM_COLOR },
  viewfinder: {
    width: 256,
    height: 256,
    position: 'relative',
    overflow: 'hidden',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: COLORS.cyan,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 10 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 10 },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 10,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 10,
  },
  laserLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 2,
    backgroundColor: COLORS.cyan,
    opacity: 0.85,
  },
  scrimBottom: {
    flex: 1,
    backgroundColor: SCRIM_COLOR,
    alignItems: 'center',
    paddingTop: 24,
    gap: 4,
  },
  hintTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 15,
    letterSpacing: 1.2,
  },
  hintSub: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 12.5,
  },
});
