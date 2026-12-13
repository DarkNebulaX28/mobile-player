import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { File } from 'expo-file-system';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react-native';
import { TactileButton } from '../components/TactileButton';
import { COLORS, FONTS } from '../theme/tokens';
import {
  AppUpdateInfo,
  ApkDownloadProgress,
  downloadApkUpdate,
  formatBytes,
  installDownloadedApk,
  openReleaseInBrowser,
  skipUpdateVersion,
} from './updateService';

type ModalPhase = 'prompt' | 'downloading' | 'ready' | 'error';

interface UpdatePromptModalProps {
  update: AppUpdateInfo | null;
  onClose: () => void;
}

export function UpdatePromptModal({ update, onClose }: UpdatePromptModalProps) {
  if (!update) return null;
  return <UpdatePromptContent key={update.tagName} update={update} onClose={onClose} />;
}

function UpdatePromptContent({ update, onClose }: { update: AppUpdateInfo; onClose: () => void }) {
  const [phase, setPhase] = useState<ModalPhase>('prompt');
  const [progress, setProgress] = useState<ApkDownloadProgress>({
    percent: 0,
    bytesWritten: 0,
    totalBytes: update.apkSizeBytes,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const downloadedFileRef = useRef<File | null>(null);
  const cancelDownloadRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelDownloadRef.current?.();
      cancelDownloadRef.current = null;
    };
  }, []);

  const canDirectDownload = Platform.OS === 'android' && Boolean(update.apkDownloadUrl);

  const handleClose = () => {
    cancelDownloadRef.current?.();
    cancelDownloadRef.current = null;
    onClose();
  };

  const handleSkip = async () => {
    await skipUpdateVersion(update.latestVersion);
    handleClose();
  };

  const handleOpenGitHub = async () => {
    try {
      await openReleaseInBrowser(update.releaseUrl);
    } catch {
      setErrorMessage('No se pudo abrir el navegador para ir a GitHub Releases.');
      setPhase('error');
    }
  };

  const handleLaunchInstaller = async () => {
    const file = downloadedFileRef.current;
    if (!file) return;
    try {
      await installDownloadedApk(file, `Actualizar a ${update.tagName}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No se pudo abrir el instalador de Android. Verifica el permiso de apps desconocidas.'
      );
      setPhase('error');
    }
  };

  const handleDownloadAndInstall = async () => {
    setPhase('downloading');
    setErrorMessage(null);
    setProgress({
      percent: 0,
      bytesWritten: 0,
      totalBytes: update.apkSizeBytes,
    });

    const { promise, cancel } = downloadApkUpdate(update, (nextProgress) => {
      setProgress(nextProgress);
    });
    cancelDownloadRef.current = cancel;

    try {
      const file = await promise;
      cancelDownloadRef.current = null;
      downloadedFileRef.current = file;
      setPhase('ready');
      await installDownloadedApk(file, `Actualizar a ${update.tagName}`);
    } catch (err) {
      cancelDownloadRef.current = null;
      const msg = err instanceof Error ? err.message : 'Error al descargar la actualización.';
      if (/cancel/i.test(msg)) {
        setPhase('prompt');
        return;
      }
      setErrorMessage(msg);
      setPhase('error');
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.topAccent} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconPod}>
              {phase === 'error' ? (
                <AlertTriangle size={20} color={COLORS.warning} />
              ) : phase === 'ready' ? (
                <CheckCircle2 size={20} color={COLORS.success} />
              ) : (
                <Sparkles size={20} color={COLORS.cyan} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.badge}>ACTUALIZACIÓN DISPONIBLE</Text>
              <Text style={styles.title} numberOfLines={2}>
                {update.title}
              </Text>
            </View>
            {phase !== 'downloading' && (
              <TactileButton onPress={handleClose} style={styles.closeBtn}>
                <X size={16} color={COLORS.textSecondary} />
              </TactileButton>
            )}
          </View>

          {/* Version comparison pill */}
          <View style={styles.versionRow}>
            <Text style={styles.versionPill}>
              v{update.currentVersion} → v{update.latestVersion}
            </Text>
            {update.apkSizeBytes > 0 && (
              <Text style={styles.sizePill}>~{formatBytes(update.apkSizeBytes)}</Text>
            )}
          </View>

          {/* Body by phase */}
          {phase === 'prompt' && (
            <>
              <Text style={styles.questionText}>
                Hay una nueva versión disponible. ¿Deseas descargarla e instalarla ahora?
              </Text>
              <ScrollView
                style={styles.notesBox}
                contentContainerStyle={styles.notesContent}
                showsVerticalScrollIndicator={false}>
                <Text style={styles.notesText}>{update.releaseNotes}</Text>
              </ScrollView>

              <View style={styles.actions}>
                {canDirectDownload && (
                  <TactileButton
                    haptic="medium"
                    onPress={handleDownloadAndInstall}
                    style={styles.primaryBtn}>
                    <Download size={17} color="#050811" />
                    <Text style={styles.primaryBtnText}>DESCARGAR E INSTALAR AQUÍ</Text>
                  </TactileButton>
                )}

                <TactileButton
                  haptic="light"
                  onPress={handleOpenGitHub}
                  style={canDirectDownload ? styles.secondaryBtn : styles.primaryBtn}>
                  <ExternalLink size={16} color={canDirectDownload ? COLORS.cyan : '#050811'} />
                  <Text style={canDirectDownload ? styles.secondaryBtnText : styles.primaryBtnText}>
                    ABRIR EN GITHUB RELEASES
                  </Text>
                </TactileButton>

                <View style={styles.footerRow}>
                  <TactileButton onPress={handleClose} style={styles.ghostBtn}>
                    <Text style={styles.ghostBtnText}>MÁS TARDE</Text>
                  </TactileButton>
                  <TactileButton onPress={handleSkip} style={styles.ghostBtn}>
                    <Text style={styles.ghostBtnText}>OMITIR v{update.latestVersion}</Text>
                  </TactileButton>
                </View>
              </View>
            </>
          )}

          {phase === 'downloading' && (
            <View style={styles.progressSection}>
              <Text style={styles.progressPercent}>{progress.percent}%</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progress.percent}%` }]} />
              </View>
              <Text style={styles.progressDetail}>
                {formatBytes(progress.bytesWritten)}
                {progress.totalBytes > 0 ? ` / ${formatBytes(progress.totalBytes)}` : ''}
              </Text>
              <Text style={styles.progressHint}>
                Descargando APK oficial desde GitHub Releases...
              </Text>

              <TactileButton onPress={handleClose} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>CANCELAR DESCARGA</Text>
              </TactileButton>
            </View>
          )}

          {phase === 'ready' && (
            <View style={styles.actions}>
              <Text style={styles.readyText}>
                APK descargado correctamente. Si Android te pidió habilitar{' '}
                <Text style={{ color: '#FFFFFF', fontFamily: FONTS.interfaceBold }}>
                  Instalar apps desconocidas
                </Text>
                , actívalo y vuelve a pulsar Abrir instalador.
              </Text>
              <TactileButton
                haptic="medium"
                onPress={handleLaunchInstaller}
                style={styles.primaryBtn}>
                <Download size={17} color="#050811" />
                <Text style={styles.primaryBtnText}>ABRIR INSTALADOR</Text>
              </TactileButton>
              <TactileButton onPress={handleOpenGitHub} style={styles.secondaryBtn}>
                <ExternalLink size={16} color={COLORS.cyan} />
                <Text style={styles.secondaryBtnText}>ABRIR EN GITHUB RELEASES</Text>
              </TactileButton>
              <TactileButton onPress={handleClose} style={styles.ghostBtnFull}>
                <Text style={styles.ghostBtnText}>CERRAR</Text>
              </TactileButton>
            </View>
          )}

          {phase === 'error' && (
            <View style={styles.actions}>
              <Text style={styles.errorText}>
                {errorMessage || 'No se pudo completar la actualización.'}
              </Text>
              {canDirectDownload && (
                <TactileButton
                  haptic="medium"
                  onPress={handleDownloadAndInstall}
                  style={styles.primaryBtn}>
                  <RefreshCw size={16} color="#050811" />
                  <Text style={styles.primaryBtnText}>REINTENTAR DESCARGA</Text>
                </TactileButton>
              )}
              <TactileButton onPress={handleOpenGitHub} style={styles.secondaryBtn}>
                <ExternalLink size={16} color={COLORS.cyan} />
                <Text style={styles.secondaryBtnText}>ABRIR EN GITHUB RELEASES</Text>
              </TactileButton>
              <TactileButton onPress={handleClose} style={styles.ghostBtnFull}>
                <Text style={styles.ghostBtnText}>CERRAR</Text>
              </TactileButton>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 16, 0.84)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 22,
    backgroundColor: '#0C1224',
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    padding: 18,
    overflow: 'hidden',
    gap: 12,
  },
  topAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: COLORS.cyan,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconPod: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    color: COLORS.cyan,
    fontFamily: FONTS.extraBold,
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  title: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 15,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  versionPill: {
    color: COLORS.cyan,
    fontFamily: FONTS.bold,
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  sizePill: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  questionText: {
    color: '#E2E8F0',
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    lineHeight: 19,
  },
  notesBox: {
    maxHeight: 135,
    borderRadius: 12,
    backgroundColor: COLORS.bgInset,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  notesContent: {
    padding: 12,
  },
  notesText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  actions: {
    gap: 9,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.cyan,
  },
  primaryBtnText: {
    color: '#050811',
    fontFamily: FONTS.black,
    fontSize: 12,
    letterSpacing: 0.7,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  secondaryBtnText: {
    color: COLORS.cyan,
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    letterSpacing: 0.6,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ghostBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  ghostBtnFull: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  ghostBtnText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
  progressSection: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  progressPercent: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 28,
  },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.cyan,
    borderRadius: 999,
  },
  progressDetail: {
    color: '#FFFFFF',
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  progressHint: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    textAlign: 'center',
  },
  cancelBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 11,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    marginTop: 4,
  },
  cancelBtnText: {
    color: '#FCA5A5',
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    letterSpacing: 0.6,
  },
  readyText: {
    color: '#CBD5E1',
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  errorText: {
    color: '#FECACA',
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    lineHeight: 18,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderRadius: 10,
    padding: 10,
  },
});
