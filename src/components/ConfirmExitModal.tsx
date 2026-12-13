import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, LogOut } from 'lucide-react-native';
import { COLORS, FONTS } from '../theme/tokens';
import { TactileButton } from './TactileButton';

interface ConfirmExitModalProps {
  visible: boolean;
  badge?: string;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmExitModal({
  visible,
  badge = 'CONFIRMAR SALIDA',
  title,
  message,
  confirmLabel = 'SÍ, SALIR',
  cancelLabel = 'QUEDARME',
  onConfirm,
  onCancel,
}: ConfirmExitModalProps) {
  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.topAccent} />

          <View style={styles.header}>
            <View style={styles.iconPod}>
              <AlertTriangle size={20} color={COLORS.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.badge}>{badge}</Text>
              <Text style={styles.title}>{title}</Text>
            </View>
          </View>

          <Text style={styles.message}>{message}</Text>

          <View style={styles.actionsRow}>
            <TactileButton haptic="light" onPress={onCancel} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>{cancelLabel}</Text>
            </TactileButton>

            <TactileButton haptic="medium" onPress={onConfirm} style={styles.confirmBtn}>
              <LogOut size={15} color="#FCA5A5" />
              <Text style={styles.confirmBtnText}>{confirmLabel}</Text>
            </TactileButton>
          </View>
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
    maxWidth: 380,
    borderRadius: 22,
    backgroundColor: '#0C1224',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.42)',
    padding: 18,
    overflow: 'hidden',
    gap: 14,
  },
  topAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: COLORS.danger,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconPod: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    color: '#FCA5A5',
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
  message: {
    color: '#CBD5E1',
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  cancelBtnText: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 11.5,
    letterSpacing: 0.7,
  },
  confirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  confirmBtnText: {
    color: '#FCA5A5',
    fontFamily: FONTS.black,
    fontSize: 11.5,
    letterSpacing: 0.7,
  },
});
