import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Modal, Pressable, Animated, StyleSheet } from 'react-native';
import {
  AlertTriangle,
  Bomb,
  Crosshair,
  EyeOff,
  Flame,
  FlipHorizontal,
  Lightbulb,
  Search,
  Shield,
  ShieldCheck,
  Shuffle,
  Snowflake,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import { Match, Player, PowerUpType } from '../../domain/types';
import { COLORS, FONTS, NEBULAX_PALETTE, cleanMentalTip, getInitials } from '../../theme/tokens';
import { TactileButton } from '../TactileButton';

interface MobilePlayingViewProps {
  match: Match;
  player: Player;
  socketId: string;
  currentTime: number;
  overheatedUntil: number;
  inGameNotice: string | null;
  lastSubmissionResult: 'CORRECT' | 'WRONG' | null;
  hintText: string | null;
  selectedCol: string | null;
  selectedRow: number | null;
  selectColumn: (col: string) => void;
  selectRow: (row: number) => void;
  handleUsePowerUp: (type: PowerUpType) => void;
  sabotageTargetMode: boolean;
  pendingPowerUp: PowerUpType | null;
  applySabotage: (targetId: string) => void;
  closeSabotageModal: () => void;
}

const POWERUP_META: Record<
  PowerUpType,
  { name: string; Icon: React.ComponentType<{ size?: number; color?: string }>; color: string }
> = {
  SHUFFLE: { name: 'Torbellino', Icon: Shuffle, color: '#F59E0B' },
  HINT: { name: 'Radar', Icon: Search, color: '#38BDF8' },
  BLUR: { name: 'Nublar', Icon: EyeOff, color: '#A855F7' },
  FREEZE: { name: 'Congelar', Icon: Snowflake, color: '#00F2FE' },
  SHIELD: { name: 'Escudo', Icon: Shield, color: '#10B981' },
  MIRROR: { name: 'Espejo', Icon: FlipHorizontal, color: '#EC4899' },
  EARTHQUAKE: { name: 'Terremoto', Icon: Flame, color: '#EF4444' },
  GHOST: { name: 'Fantasma', Icon: TrendingUp, color: '#C084FC' },
  FAKE_TARGET: { name: 'Señuelo', Icon: Bomb, color: '#F97316' },
};

export function MobilePlayingView({
  match,
  player,
  socketId,
  currentTime,
  overheatedUntil,
  inGameNotice,
  lastSubmissionResult,
  hintText,
  selectedCol,
  selectedRow,
  selectColumn,
  selectRow,
  handleUsePowerUp,
  sabotageTargetMode,
  pendingPowerUp,
  applySabotage,
  closeSabotageModal,
}: MobilePlayingViewProps) {
  const gridColsCount = match.gridCols || 8;
  const gridRowsCount = match.gridRows || 8;

  const isFrozen = player.activeEffects?.some(
    (e) => e.effect === 'FREEZE' && e.expiresAt > currentTime
  );
  const isBlurred = player.activeEffects?.some(
    (e) => e.effect === 'BLUR' && e.expiresAt > currentTime
  );
  const isMirrored = player.activeEffects?.some(
    (e) => e.effect === 'MIRROR' && e.expiresAt > currentTime
  );
  const hasShield = player.activeEffects?.some(
    (e) => e.effect === 'SHIELD' && e.expiresAt > currentTime
  );
  const isGhost = player.activeEffects?.some(
    (e) => e.effect === 'GHOST' && e.expiresAt > currentTime
  );
  const isEarthquake = player.activeEffects?.some(
    (e) => e.effect === 'EARTHQUAKE' && e.expiresAt > currentTime
  );
  const isOverheated = overheatedUntil > currentTime;

  const [quakeX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!isEarthquake) {
      quakeX.setValue(0);
      return;
    }
    const shakeLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(quakeX, { toValue: -5, duration: 55, useNativeDriver: true }),
        Animated.timing(quakeX, { toValue: 5, duration: 55, useNativeDriver: true }),
        Animated.timing(quakeX, { toValue: -4, duration: 55, useNativeDriver: true }),
        Animated.timing(quakeX, { toValue: 0, duration: 55, useNativeDriver: true }),
      ])
    );
    shakeLoop.start();
    return () => shakeLoop.stop();
  }, [isEarthquake, quakeX]);

  const baseCols = Array.from({ length: gridColsCount }, (_, i) => String.fromCharCode(65 + i));
  const baseRows = Array.from({ length: gridRowsCount }, (_, i) => i + 1);
  const cols = isMirrored ? [...baseCols].reverse() : baseCols;
  const rows = isMirrored ? [...baseRows].reverse() : baseRows;

  const rivals = Object.values(match.players || {}).filter(
    (p) => p.id !== socketId && p.connected !== false && !p.eliminated
  );

  const isInputDisabled = Boolean(isFrozen || isOverheated);
  const cleanTip = cleanMentalTip(match.mentalTip);
  const colBtnWidth = cols.length > 8 ? '18%' : '22.5%';
  const rowBtnWidth = rows.length > 8 ? '18%' : '22.5%';

  const targetColorHex =
    NEBULAX_PALETTE.find((c) => c.name === match.targetColor)?.hex || COLORS.cyan;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.mainShell,
          isBlurred && { opacity: 0.22 },
          isEarthquake ? { transform: [{ translateX: quakeX }] } : undefined,
        ]}>
        {/* 1. TOP HUD */}
        <View style={styles.hudHeader}>
          <View>
            <Text style={styles.hudSub}>
              RONDA {match.round} DE {match.totalRounds}
            </Text>
            <Text style={styles.hudPoints}>{player.score} PTS</Text>
          </View>

          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.hudSub}>
              TIEMPO:{' '}
              <Text style={{ color: match.timer <= 5 ? COLORS.danger : COLORS.cyan, fontSize: 13 }}>
                {match.timer}s
              </Text>
            </Text>
            <Text style={styles.hudStreak}>
              {hasShield ? '🛡️ ESCUDO · ' : ''}
              {player.streak >= 2 ? `🔥 RACHA ×${player.streak}` : 'PRECISIÓN ACTIVA'}
            </Text>
          </View>
        </View>

        {inGameNotice && (
          <View style={styles.noticeBanner}>
            <Text style={styles.noticeText}>{inGameNotice}</Text>
          </View>
        )}

        {/* 2. TARGET DISPLAY */}
        <View style={styles.targetPanel}>
          <View style={styles.targetLabelRow}>
            <Target size={12} color={COLORS.cyan} />
            <Text style={styles.targetLabel}>BUSCA EN LA PANTALLA PRINCIPAL</Text>
          </View>

          {match.mode === 'CLASSIC' && <Text style={styles.targetMain}>{match.targetNumber}</Text>}

          {match.mode === 'MATH' && (
            <View style={{ alignItems: 'center' }}>
              <Text style={[styles.targetMain, { color: '#38BDF8', fontSize: 26 }]}>
                {match.equation}
              </Text>
              {cleanTip && (
                <View style={styles.mentalTipChip}>
                  <Lightbulb size={12} color={COLORS.cyan} />
                  <Text style={styles.mentalTipText}>{cleanTip}</Text>
                </View>
              )}
            </View>
          )}

          {match.mode === 'COLOR' && (
            <Text style={[styles.targetMain, { color: targetColorHex, fontSize: 28 }]}>
              {match.targetColor} {match.targetNumber}
            </Text>
          )}
        </View>

        {/* 3. COORDINATE CONTROLLER */}
        <View style={styles.controllerWrap}>
          {player.roundSuccess ? (
            <View style={styles.successCard}>
              <ShieldCheck size={46} color={COLORS.success} />
              <Text style={styles.successTitle}>¡COORDENADA CONFIRMADA!</Text>
              <Text style={styles.successSub}>
                Sincronización completada. Espera la siguiente ronda o activa tu arsenal.
              </Text>
            </View>
          ) : (
            <View style={styles.controllerCard}>
              <View style={styles.armedBar}>
                <View style={styles.armedLeft}>
                  <Crosshair size={12} color={COLORS.cyan} />
                  <Text style={[styles.armedLabel, isMirrored && { color: '#EC4899' }]}>
                    {isMirrored ? '⚠️ CONTROLES EN ESPEJO' : 'VECTOR DE PUNTERÍA'}
                  </Text>
                </View>
                <Text style={styles.armedValue}>
                  [{selectedCol || '_'} : {selectedRow ?? '_'}]
                </Text>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.keypadScroll}>
                <View style={{ opacity: isGhost ? 0.32 : 1, gap: 6 }}>
                  <Text style={styles.gridLabel}>1. COLUMNA (LETRA)</Text>
                  <View style={styles.gridWrap}>
                    {cols.map((col) => {
                      const active = selectedCol === col;
                      return (
                        <TactileButton
                          key={col}
                          disabled={isInputDisabled}
                          onPress={() => selectColumn(col)}
                          style={[
                            styles.coordBtn,
                            { width: colBtnWidth },
                            active && styles.coordBtnActive,
                          ]}>
                          <Text style={[styles.coordBtnText, active && { color: '#050811' }]}>
                            {col}
                          </Text>
                        </TactileButton>
                      );
                    })}
                  </View>
                </View>

                <View style={{ opacity: isGhost ? 0.32 : 1, gap: 6 }}>
                  <Text style={styles.gridLabel}>2. FILA (NÚMERO)</Text>
                  <View style={styles.gridWrap}>
                    {rows.map((row) => {
                      const active = selectedRow === row;
                      return (
                        <TactileButton
                          key={row}
                          disabled={isInputDisabled}
                          onPress={() => selectRow(row)}
                          style={[
                            styles.coordBtn,
                            { width: rowBtnWidth },
                            active && styles.coordBtnActive,
                          ]}>
                          <Text style={[styles.coordBtnText, active && { color: '#050811' }]}>
                            {row}
                          </Text>
                        </TactileButton>
                      );
                    })}
                  </View>
                </View>
              </ScrollView>
            </View>
          )}
        </View>

        {hintText && (
          <View style={styles.hintBox}>
            <Search size={13} color="#38BDF8" />
            <Text style={styles.hintText}>{hintText}</Text>
          </View>
        )}

        {/* 4. 9-POWERUP ARSENAL DOCK */}
        <View style={styles.powerUpBar}>
          <View style={styles.powerBarHead}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Zap size={11} color={COLORS.cyan} />
              <Text style={styles.powerBarTitle}>
                ARSENAL TÁCTICO ({player.inventory?.length || 0}/3)
              </Text>
            </View>
            <Text style={styles.powerBarSub}>RACHA CADA 2 ACIERTOS</Text>
          </View>

          {!player.inventory || player.inventory.length === 0 ? (
            <Text style={styles.noPowersText}>
              Encadena 2 aciertos seguidos para recargar habilidades.
            </Text>
          ) : (
            <View style={styles.powersRow}>
              {player.inventory.map((power, idx) => {
                const meta = POWERUP_META[power] || {
                  name: power,
                  Icon: Zap,
                  color: COLORS.cyan,
                };
                const IconComp = meta.Icon;
                return (
                  <TactileButton
                    key={`${power}-${idx}`}
                    haptic="medium"
                    onPress={() => handleUsePowerUp(power)}
                    style={[styles.powerBtn, { borderColor: `${meta.color}88` }]}>
                    <IconComp size={15} color={meta.color} />
                    <Text style={[styles.powerLabel, { color: meta.color }]} numberOfLines={1}>
                      {meta.name}
                    </Text>
                  </TactileButton>
                );
              })}
            </View>
          )}
        </View>
      </Animated.View>

      {/* OVERLAYS */}
      {isFrozen && (
        <View style={styles.fullOverlay}>
          <Snowflake size={56} color={COLORS.cyan} />
          <Text style={styles.overlayTitle}>¡CONGELADO!</Text>
          <Text style={styles.overlaySub}>Sistemas bloqueados por sabotaje rival</Text>
        </View>
      )}

      {isOverheated && !isFrozen && (
        <View style={[styles.fullOverlay, { backgroundColor: 'rgba(69, 10, 10, 0.9)' }]}>
          <Flame size={56} color={COLORS.danger} />
          <Text style={[styles.overlayTitle, { color: '#FCA5A5' }]}>¡SOBRECALENTAMIENTO!</Text>
          <Text style={styles.overlaySub}>Enfriando mando (1.5s)...</Text>
        </View>
      )}

      {lastSubmissionResult === 'CORRECT' && (
        <View
          style={[styles.fullOverlay, { backgroundColor: 'rgba(16, 185, 129, 0.92)' }]}
          pointerEvents="none">
          <ShieldCheck size={52} color="#FFFFFF" />
          <Text style={styles.overlayTitle}>¡OBJETIVO NEUTRALIZADO!</Text>
        </View>
      )}

      {lastSubmissionResult === 'WRONG' && (
        <View
          style={[styles.fullOverlay, { backgroundColor: 'rgba(239, 68, 68, 0.92)' }]}
          pointerEvents="none">
          <AlertTriangle size={52} color="#FFFFFF" />
          <Text style={styles.overlayTitle}>¡COORDENADA INCORRECTA!</Text>
        </View>
      )}

      {/* SABOTAGE TARGET MODAL */}
      <Modal
        visible={sabotageTargetMode}
        transparent
        animationType="slide"
        onRequestClose={closeSabotageModal}>
        <Pressable style={styles.modalBackdrop} onPress={closeSabotageModal}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>SELECCIONA OBJETIVO DE SABOTAJE</Text>
            <Text style={styles.modalSub}>
              PODER ACTIVO:{' '}
              {(pendingPowerUp && POWERUP_META[pendingPowerUp]?.name.toUpperCase()) ||
                pendingPowerUp}
            </Text>

            <ScrollView style={styles.rivalsList}>
              {rivals.length === 0 ? (
                <Text style={styles.noRivalsText}>No hay rivales disponibles para sabotear.</Text>
              ) : (
                rivals.map((rival) => (
                  <TactileButton
                    key={rival.id}
                    onPress={() => applySabotage(rival.id)}
                    style={[styles.rivalItem, { borderLeftColor: rival.color }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[styles.rivalAvatar, { backgroundColor: rival.color }]}>
                        <Text style={styles.rivalInitials}>{getInitials(rival.username)}</Text>
                      </View>
                      <Text style={styles.rivalName}>{rival.username}</Text>
                    </View>
                    <Text style={styles.rivalScore}>{rival.score} pts</Text>
                  </TactileButton>
                ))
              )}
            </ScrollView>

            <TactileButton onPress={closeSabotageModal} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>CANCELAR</Text>
            </TactileButton>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mainShell: { flex: 1, gap: 9, justifyContent: 'space-between' },
  hudHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.2)',
  },
  hudSub: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.black,
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  hudPoints: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 21,
  },
  hudStreak: {
    color: COLORS.warning,
    fontFamily: FONTS.black,
    fontSize: 10.5,
    marginTop: 2,
  },
  noticeBanner: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  noticeText: {
    color: '#FDE68A',
    fontFamily: FONTS.bold,
    fontSize: 11,
    textAlign: 'center',
  },
  targetPanel: {
    backgroundColor: 'rgba(20, 18, 44, 0.9)',
    borderWidth: 1,
    borderColor: COLORS.purpleBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  targetLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  targetLabel: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.black,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  targetMain: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 32,
    marginTop: 2,
  },
  mentalTipChip: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mentalTipText: { color: COLORS.cyan, fontFamily: FONTS.bold, fontSize: 10.5 },
  controllerWrap: { flex: 1, minHeight: 0 },
  successCard: {
    flex: 1,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  successTitle: {
    color: COLORS.success,
    fontFamily: FONTS.black,
    fontSize: 18,
    letterSpacing: 1,
    textAlign: 'center',
  },
  successSub: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    textAlign: 'center',
  },
  controllerCard: {
    flex: 1,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.2)',
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  armedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.bgInset,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  armedLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  armedLabel: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.black,
    fontSize: 9.5,
    letterSpacing: 1,
  },
  armedValue: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 13,
    letterSpacing: 1.8,
  },
  keypadScroll: { flexGrow: 1, justifyContent: 'space-around', gap: 12 },
  gridLabel: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.black,
    fontSize: 9.5,
    letterSpacing: 1.3,
    textAlign: 'center',
  },
  gridWrap: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
  },
  coordBtn: {
    minHeight: 46,
    aspectRatio: 1.25,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coordBtnActive: {
    backgroundColor: COLORS.cyan,
    borderColor: '#FFFFFF',
  },
  coordBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 18,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  hintText: { color: '#38BDF8', fontFamily: FONTS.black, fontSize: 10.5 },
  powerUpBar: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 7,
  },
  powerBarHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  powerBarTitle: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.black,
    fontSize: 9.5,
    letterSpacing: 1,
  },
  powerBarSub: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 9,
  },
  noPowersText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 11,
    textAlign: 'center',
    paddingVertical: 4,
  },
  powersRow: { flexDirection: 'row', gap: 8 },
  powerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
  },
  powerLabel: { fontFamily: FONTS.black, fontSize: 10 },
  fullOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 28, 48, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
    zIndex: 50,
  },
  overlayTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 23,
    letterSpacing: 2,
    textAlign: 'center',
  },
  overlaySub: {
    color: 'rgba(255,255,255,0.8)',
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#090D1A',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderTopColor: COLORS.cyanBorder,
    padding: 20,
    gap: 10,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 15,
    textAlign: 'center',
    letterSpacing: 1,
  },
  modalSub: {
    color: COLORS.purple,
    fontFamily: FONTS.black,
    fontSize: 10.5,
    textAlign: 'center',
    letterSpacing: 1,
  },
  rivalsList: { maxHeight: 240, marginVertical: 4 },
  noRivalsText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 16,
  },
  rivalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderLeftWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    marginBottom: 8,
  },
  rivalAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rivalInitials: { color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 11 },
  rivalName: { color: '#FFFFFF', fontFamily: FONTS.bold, fontSize: 13.5 },
  rivalScore: { color: COLORS.cyan, fontFamily: FONTS.black, fontSize: 12 },
  cancelBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.black,
    fontSize: 12,
    letterSpacing: 1,
  },
});
