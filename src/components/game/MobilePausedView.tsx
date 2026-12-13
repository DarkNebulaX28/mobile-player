import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AlertTriangle, LogOut } from 'lucide-react-native';
import { Match } from '../../domain/types';
import { COLORS, FONTS } from '../../theme/tokens';
import { TactileButton } from '../TactileButton';

interface MobilePausedViewProps {
  match: Match;
  disconnect: () => void;
}

export function MobilePausedView({ match, disconnect }: MobilePausedViewProps) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconBox}>
          <AlertTriangle size={30} color={COLORS.warning} />
        </View>
        <Text style={styles.title}>JUEGO PAUSADO</Text>
        <Text style={styles.sub}>
          {match.pauseReason || 'Sincronizando estado de red con la sala...'}
        </Text>
        <TactileButton onPress={disconnect} style={styles.exitBtn}>
          <LogOut size={15} color="#FCA5A5" />
          <Text style={styles.exitText}>SALIR DE LA SALA</Text>
        </TactileButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 12 },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: COLORS.warning,
    fontFamily: FONTS.black,
    fontSize: 21,
    letterSpacing: 1.2,
  },
  sub: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  exitBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  exitText: { color: '#FCA5A5', fontFamily: FONTS.black, fontSize: 11.5, letterSpacing: 0.8 },
});
