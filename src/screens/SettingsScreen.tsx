import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Switch,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Check, Globe, RefreshCw, Save, Vibrate } from 'lucide-react-native';
import { RootStackParamList } from '../../App';
import NetworkBackground from '../components/NetworkBackground';
import { TactileButton } from '../components/TactileButton';
import { COLORS, FONTS, sanitizeUsername } from '../theme/tokens';
import {
  DEFAULT_BACKEND_URL,
  loadHapticsPreference,
  resolveSocketUrl,
  setHapticsPreference,
  triggerHaptic,
} from '../utils/network';
import { AppUpdateInfo, checkForAppUpdate, getCurrentAppVersion } from '../updates/updateService';
import { UpdatePromptModal } from '../updates/UpdatePromptModal';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Settings'>;
};

export default function SettingsScreen({ navigation }: Props) {
  const [username, setUsername] = useState('');
  const [serverIp, setServerIp] = useState(DEFAULT_BACKEND_URL);
  const [hapticsOn, setHapticsOn] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatusText, setUpdateStatusText] = useState<string | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<AppUpdateInfo | null>(null);

  const appVersion = getCurrentAppVersion();

  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [storedName, storedIp, haptics] = await Promise.all([
          AsyncStorage.getItem('@username'),
          AsyncStorage.getItem('@server_ip'),
          loadHapticsPreference(),
        ]);
        if (storedName) setUsername(sanitizeUsername(storedName));
        if (storedIp) setServerIp(storedIp);
        setHapticsOn(haptics);
      } catch {
        // Keep defaults
      }
    };
    void loadData();

    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const handleSave = async () => {
    const cleanName = sanitizeUsername(username).trim() || 'Jugador';
    const resolvedUrl = resolveSocketUrl(serverIp);

    try {
      await AsyncStorage.setItem('@username', cleanName);
      await AsyncStorage.setItem('@server_ip', resolvedUrl);
      await setHapticsPreference(hapticsOn);
      setUsername(cleanName);
      setServerIp(resolvedUrl);
      setSavedNotice(true);
      void triggerHaptic('success');

      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => {
        setSavedNotice(false);
        navigation.goBack();
      }, 650);
    } catch {
      navigation.goBack();
    }
  };

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateStatusText(null);
    try {
      const update = await checkForAppUpdate({ ignoreSkipped: true });
      if (update) {
        setAvailableUpdate(update);
      } else {
        setUpdateStatusText(`Ya tienes la última versión (v${appVersion}).`);
      }
    } catch {
      setUpdateStatusText('No se pudo comprobar actualizaciones. Verifica tu conexión.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}>
      <NetworkBackground />
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TactileButton onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft color="#FFFFFF" size={18} />
          </TactileButton>
          <View>
            <Text style={styles.headerTitle}>CONFIGURACIÓN</Text>
            <Text style={styles.headerSub}>RED Y PREFERENCIAS MÓVILES</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            {/* Username */}
            <View style={styles.fieldBlock}>
              <View style={styles.fieldHead}>
                <Text style={styles.fieldLabel}>APODO POR DEFECTO</Text>
                <Text style={styles.counter}>{username.length}/12</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Ej. CyberNinja"
                placeholderTextColor={COLORS.textMuted}
                maxLength={12}
                value={username}
                onChangeText={(val) => setUsername(sanitizeUsername(val))}
              />
            </View>

            {/* Server URL */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>SERVIDOR BACKEND (URL O IP LAN)</Text>
              <TextInput
                style={styles.input}
                placeholder={DEFAULT_BACKEND_URL}
                placeholderTextColor={COLORS.textMuted}
                value={serverIp}
                onChangeText={setServerIp}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <TactileButton
                onPress={() => setServerIp(DEFAULT_BACKEND_URL)}
                style={styles.presetBtn}>
                <Globe size={13} color={COLORS.cyan} />
                <Text style={styles.presetText}>USAR SERVIDOR OFICIAL ({DEFAULT_BACKEND_URL})</Text>
              </TactileButton>
            </View>

            {/* Haptics Toggle */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleMeta}>
                <View style={styles.toggleIcon}>
                  <Vibrate size={18} color={COLORS.cyan} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleTitle}>Vibración háptica</Text>
                  <Text style={styles.toggleSub}>
                    Feedback táctil al pulsar coordenadas y poderes
                  </Text>
                </View>
              </View>
              <Switch
                value={hapticsOn}
                onValueChange={(val) => {
                  setHapticsOn(val);
                  void setHapticsPreference(val);
                  if (val) void triggerHaptic('light');
                }}
                trackColor={{ false: '#1E293B', true: 'rgba(0, 242, 254, 0.45)' }}
                thumbColor={hapticsOn ? COLORS.cyan : '#64748B'}
              />
            </View>

            {/* Save Button */}
            <TactileButton
              haptic="medium"
              onPress={handleSave}
              style={[styles.saveBtn, savedNotice && styles.saveBtnSuccess]}>
              {savedNotice ? (
                <>
                  <Check size={18} color="#050811" />
                  <Text style={[styles.saveBtnText, { color: '#050811' }]}>
                    ¡CONFIGURACIÓN GUARDADA!
                  </Text>
                </>
              ) : (
                <>
                  <Save size={18} color={COLORS.success} />
                  <Text style={styles.saveBtnText}>GUARDAR CAMBIOS</Text>
                </>
              )}
            </TactileButton>
          </View>

          <View style={[styles.card, { marginTop: 14 }]}>
            <View style={styles.fieldHead}>
              <Text style={styles.fieldLabel}>ACTUALIZACIONES DE LA APP</Text>
              <Text style={styles.versionTag}>v{appVersion}</Text>
            </View>
            <Text style={styles.toggleSub}>
              Comprueba si existe un nuevo lanzamiento oficial en GitHub Releases.
            </Text>
            {updateStatusText && <Text style={styles.updateStatusText}>{updateStatusText}</Text>}
            <TactileButton
              haptic="light"
              onPress={handleCheckUpdate}
              style={styles.updateBtn}
              disabled={checkingUpdate}>
              <RefreshCw size={15} color={COLORS.cyan} />
              <Text style={styles.updateBtnText}>
                {checkingUpdate ? 'COMPROBANDO...' : 'BUSCAR ACTUALIZACIONES'}
              </Text>
            </TactileButton>
          </View>
        </ScrollView>
      </SafeAreaView>
      <UpdatePromptModal update={availableUpdate} onClose={() => setAvailableUpdate(null)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgVoid },
  safeArea: { flex: 1, paddingHorizontal: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 10,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 20,
    letterSpacing: 1,
  },
  headerSub: {
    color: COLORS.cyan,
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  scrollContent: { paddingBottom: 28 },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    padding: 18,
    gap: 18,
  },
  fieldBlock: { gap: 8 },
  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 1,
  },
  counter: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10,
  },
  input: {
    backgroundColor: COLORS.bgInset,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 11,
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  presetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  presetText: {
    color: COLORS.cyan,
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(5, 8, 17, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  toggleMeta: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: COLORS.cyanSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  toggleSub: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 11,
    marginTop: 1,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 13,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1.5,
    borderColor: COLORS.success,
  },
  saveBtnSuccess: {
    backgroundColor: COLORS.success,
  },
  saveBtnText: {
    color: COLORS.success,
    fontFamily: FONTS.black,
    fontSize: 14,
    letterSpacing: 1,
  },
  versionTag: {
    color: COLORS.cyan,
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  updateStatusText: {
    color: '#CBD5E1',
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  updateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  updateBtnText: {
    color: COLORS.cyan,
    fontFamily: FONTS.bold,
    fontSize: 12,
    letterSpacing: 0.7,
  },
});
