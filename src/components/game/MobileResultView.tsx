import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Activity, Award, Flag, Lightbulb, LogOut, RotateCcw, Trophy } from 'lucide-react-native';
import { Match, Player } from '../../domain/types';
import { COLORS, FONTS, cleanMentalTip, getInitials } from '../../theme/tokens';
import { NebulaXMark } from '../NebulaXMark';
import { TactileButton } from '../TactileButton';

interface MobileResultViewProps {
  match: Match;
  player: Player;
  onToggleReady: () => void;
  disconnect: () => void;
}

export function MobileResultView({
  match,
  player,
  onToggleReady,
  disconnect,
}: MobileResultViewProps) {
  const isGameOver = match.state === 'GAME_OVER';
  const sortedPlayers = Object.values(match.players || {}).sort((a, b) => b.score - a.score);
  const rank = sortedPlayers.findIndex((p) => p.id === player.id) + 1;
  const cleanTip = cleanMentalTip(match.mentalTip);

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <NebulaXMark size={26} />
          <Text style={styles.topLabel}>
            {isGameOver ? 'MISIÓN CONCLUIDA' : `RONDA ${match.round} COMPLETADA`}
          </Text>
        </View>
        <Text style={[styles.rankBadge, rank === 1 && { color: '#FACC15' }]}>
          {isGameOver ? `RANKING #${rank || 1}` : `PUESTO #${rank || 1}`}
        </Text>
      </View>

      <View style={styles.stage}>
        <View style={styles.headerBlock}>
          {isGameOver ? <Trophy size={48} color="#FACC15" /> : <Flag size={42} color="#FACC15" />}
          <Text style={styles.title}>
            {isGameOver ? (rank === 1 ? '¡VICTORIA MAGISTRAL!' : 'PODIO FINAL') : 'FIN DE LA RONDA'}
          </Text>
          <Text style={styles.sub}>
            {isGameOver
              ? 'Revisa las medallas en la pantalla del anfitrión'
              : match.targetCoord
                ? `Respuesta: ${match.targetNumber ?? ''} en [${match.targetCoord}]`
                : 'Consulta la tabla general en la pantalla principal'}
          </Text>

          {!isGameOver && cleanTip && (
            <View style={styles.tipChip}>
              <Lightbulb size={13} color={COLORS.cyan} />
              <Text style={styles.tipText}>{cleanTip}</Text>
            </View>
          )}
        </View>

        {/* Holographic Player Card */}
        <View style={[styles.card, { borderColor: `${player.color}66` }]}>
          <View style={[styles.avatar, { backgroundColor: player.color }]}>
            <Text style={styles.avatarText}>{getInitials(player.username)}</Text>
          </View>
          <Text style={styles.scoreLabel}>
            {isGameOver ? 'TU PUNTUACIÓN FINAL' : 'PUNTUACIÓN ACUMULADA'}
          </Text>
          <Text style={styles.scoreVal}>{player.score} PTS</Text>

          <View style={styles.statsRow}>
            <Text style={styles.streakText}>🔥 RACHA ×{player.streak}</Text>
            <View style={styles.rankPill}>
              <Award size={13} color="#C084FC" />
              <Text style={styles.rankPillText}>POSICIÓN #{rank || 1}</Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {!player.ready ? (
            <TactileButton haptic="medium" onPress={onToggleReady} style={styles.primaryBtn}>
              {isGameOver && <RotateCcw size={16} color="#050811" />}
              <Text style={styles.primaryBtnText}>
                {isGameOver ? 'JUGAR REVANCHA' : 'CONTINUAR A LA SIGUIENTE RONDA'}
              </Text>
            </TactileButton>
          ) : (
            <View style={styles.waitPill}>
              <Activity size={14} color={COLORS.cyan} />
              <Text style={styles.waitText}>
                {isGameOver ? 'LISTO PARA LA REVANCHA...' : 'ESPERANDO AL RESTO DEL ESCUADRÓN...'}
              </Text>
            </View>
          )}

          {isGameOver && (
            <TactileButton onPress={disconnect} style={styles.dangerBtn}>
              <LogOut size={16} color="#FCA5A5" />
              <Text style={styles.dangerBtnText}>ABANDONAR SALA</Text>
            </TactileButton>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 12 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topLabel: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  rankBadge: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 11,
  },
  stage: { flex: 1, justifyContent: 'center', gap: 16 },
  headerBlock: { alignItems: 'center', gap: 6 },
  title: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 25,
    letterSpacing: 1,
    textAlign: 'center',
  },
  sub: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    textAlign: 'center',
  },
  tipChip: {
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tipText: { color: COLORS.cyan, fontFamily: FONTS.bold, fontSize: 11 },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 20,
    borderWidth: 1.5,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: { color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 22 },
  scoreLabel: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 1.6,
  },
  scoreVal: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 40,
    marginVertical: 6,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  streakText: { color: COLORS.warning, fontFamily: FONTS.black, fontSize: 13 },
  rankPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rankPillText: { color: '#C084FC', fontFamily: FONTS.black, fontSize: 12 },
  actions: { gap: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: COLORS.cyan,
  },
  primaryBtnText: {
    color: '#050811',
    fontFamily: FONTS.black,
    fontSize: 13.5,
    letterSpacing: 0.9,
  },
  waitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  waitText: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 11.5,
    letterSpacing: 0.8,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  dangerBtnText: {
    color: '#FCA5A5',
    fontFamily: FONTS.black,
    fontSize: 12.5,
    letterSpacing: 0.9,
  },
});
