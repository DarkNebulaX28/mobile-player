import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Animated, StyleSheet } from 'react-native';
import {
  AlertTriangle,
  Bot,
  Clock,
  Layers,
  LogOut,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react-native';
import { Match, Player } from '../../domain/types';
import { COLORS, FONTS, getInitials } from '../../theme/tokens';
import { NebulaXMark } from '../NebulaXMark';
import { TactileButton } from '../TactileButton';
import { triggerHaptic } from '../../utils/network';

interface MobileLobbyViewProps {
  match: Match;
  player: Player;
  socketId: string;
  disconnect: () => void;
  handleToggleReady: () => void;
  onSendTaunt: (emoji: string) => void;
}

const TAUNT_EMOJIS = ['🔥', '⚡', '🎯', '🧠', '👑', '🚀'];

const MODE_LABELS: Record<string, string> = {
  MIX: 'MIXTO',
  MATH: 'MATEMÁTICAS',
  CLASSIC: 'CLÁSICO',
  COLOR: 'COLORES',
};

export function MobileLobbyView({
  match,
  player,
  socketId,
  disconnect,
  handleToggleReady,
  onSendTaunt,
}: MobileLobbyViewProps) {
  const [lastTaunt, setLastTaunt] = useState<string | null>(null);
  const [readyPulse] = useState(() => new Animated.Value(1));
  const tauntTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tauntTimerRef.current) clearTimeout(tauntTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (player.ready) {
      readyPulse.setValue(1);
      return;
    }
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(readyPulse, { toValue: 1.02, duration: 1100, useNativeDriver: true }),
        Animated.timing(readyPulse, { toValue: 1, duration: 1100, useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [player.ready, readyPulse]);

  const rivals = Object.values(match.players || {}).filter((p) => p.id !== socketId);
  const activeMode = match.settingsMode ?? match.mode ?? 'MIX';
  const modeLabel = MODE_LABELS[activeMode] ?? activeMode;

  const triggerTaunt = (emoji: string) => {
    setLastTaunt(emoji);
    onSendTaunt(emoji);
    void triggerHaptic('light');
    if (tauntTimerRef.current) clearTimeout(tauntTimerRef.current);
    tauntTimerRef.current = setTimeout(() => setLastTaunt(null), 900);
  };

  return (
    <View style={styles.container}>
      {/* 1. TOP BAR */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <NebulaXMark size={26} />
          <Text style={styles.pinText}>
            SALA: <Text style={{ color: '#FFFFFF' }}>{match.pin}</Text>
          </Text>
        </View>
        <TactileButton onPress={disconnect} style={styles.exitBtn}>
          <LogOut size={12} color="#F87171" />
          <Text style={styles.exitText}>SALIR</Text>
        </TactileButton>
      </View>

      {/* 1.5 LIVE MATCH RULES STRIP */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rulesStrip}
        style={styles.rulesScroll}>
        <View style={styles.ruleChip}>
          <Layers size={11} color={COLORS.cyan} />
          <Text style={styles.ruleChipText}>{modeLabel}</Text>
        </View>
        <View style={styles.ruleChip}>
          <Text style={styles.ruleChipText}>{match.totalRounds} RONDAS</Text>
        </View>
        <View style={styles.ruleChip}>
          <Clock size={11} color={COLORS.cyan} />
          <Text style={styles.ruleChipText}>{match.maxTimer}s</Text>
        </View>
        {match.practiceMode && (
          <View style={[styles.ruleChip, styles.ruleChipAccent]}>
            <Text style={styles.ruleChipAccentText}>PRÁCTICA</Text>
          </View>
        )}
        {match.eliminationMode && (
          <View style={[styles.ruleChip, styles.ruleChipAccent]}>
            <Text style={styles.ruleChipAccentText}>ELIMINACIÓN</Text>
          </View>
        )}
        {match.blinkingMode && (
          <View style={[styles.ruleChip, styles.ruleChipAccent]}>
            <Text style={styles.ruleChipAccentText}>PARPADEO</Text>
          </View>
        )}
      </ScrollView>

      {/* 2. HOLOGRAPHIC COMBATANT CARD */}
      <View
        style={[
          styles.heroCard,
          { borderColor: player.ready ? 'rgba(16, 185, 129, 0.55)' : `${player.color}66` },
        ]}>
        <View style={styles.avatarWrap}>
          <View style={[styles.avatar, { backgroundColor: player.color }]}>
            <Text style={styles.avatarText}>{getInitials(player.username)}</Text>
          </View>
          {lastTaunt && <Text style={styles.tauntPop}>{lastTaunt}</Text>}
        </View>

        <Text style={styles.username}>{player.username}</Text>

        <View style={[styles.statusPill, player.ready ? styles.statusReady : styles.statusPending]}>
          {player.ready ? (
            <>
              <ShieldCheck size={14} color={COLORS.success} />
              <Text style={[styles.statusText, { color: COLORS.success }]}>
                ¡LISTO PARA EL COMBATE!
              </Text>
            </>
          ) : (
            <>
              <AlertTriangle size={14} color={COLORS.warning} />
              <Text style={[styles.statusText, { color: COLORS.warning }]}>
                CONFIRMA TU PREPARACIÓN
              </Text>
            </>
          )}
        </View>

        {/* EMOJI TAUNTS */}
        <View style={styles.tauntSection}>
          <View style={styles.tauntHead}>
            <Sparkles size={11} color={COLORS.cyan} />
            <Text style={styles.tauntTitle}>ENVIAR REACCIÓN A LA PANTALLA</Text>
          </View>
          <View style={styles.tauntBar}>
            {TAUNT_EMOJIS.map((emoji) => (
              <TactileButton
                key={emoji}
                onPress={() => triggerTaunt(emoji)}
                style={styles.tauntBtn}>
                <Text style={styles.tauntEmoji}>{emoji}</Text>
              </TactileButton>
            ))}
          </View>
        </View>
      </View>

      {/* 3. SQUADRON ROSTER */}
      <View style={styles.rosterCard}>
        <View style={styles.rosterHead}>
          <Users size={13} color={COLORS.cyan} />
          <Text style={styles.rosterTitle}>ESCUADRÓN EN SALA ({rivals.length} RIVALES)</Text>
        </View>

        {rivals.length === 0 ? (
          <Text style={styles.rosterEmpty}>Esperando rivales o Bots IA desde el Anfitrión...</Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rosterRow}>
            {rivals.map((p) => (
              <View key={p.id} style={styles.rivalItem}>
                <View
                  style={[
                    styles.rivalAvatar,
                    {
                      backgroundColor: p.color,
                      borderColor: p.ready ? COLORS.success : 'rgba(255,255,255,0.2)',
                      opacity: p.connected === false ? 0.4 : 1,
                    },
                  ]}>
                  {p.isBot ? (
                    <Bot size={15} color="#FFFFFF" />
                  ) : (
                    <Text style={styles.rivalInitials}>{getInitials(p.username)}</Text>
                  )}
                </View>
                <Text style={styles.rivalName} numberOfLines={1}>
                  {p.username}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* 4. THUMB-ZONE READY CTA */}
      <Animated.View style={!player.ready ? { transform: [{ scale: readyPulse }] } : undefined}>
        <TactileButton
          haptic="medium"
          onPress={handleToggleReady}
          style={[styles.readyBtn, player.ready ? styles.readyBtnCancel : styles.readyBtnGo]}>
          {player.ready ? (
            <Text style={[styles.readyBtnText, { color: '#FCA5A5' }]}>CANCELAR PREPARACIÓN</Text>
          ) : (
            <>
              <Zap size={18} color={COLORS.success} />
              <Text style={styles.readyBtnText}>¡ESTOY LISTO PARA JUGAR!</Text>
            </>
          )}
        </TactileButton>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 10, justifyContent: 'space-between' },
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
  pinText: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 12,
    letterSpacing: 1,
  },
  exitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  exitText: {
    color: '#F87171',
    fontFamily: FONTS.black,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  rulesScroll: { flexGrow: 0 },
  rulesStrip: { gap: 6, paddingVertical: 2 },
  ruleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.cyanBorder,
  },
  ruleChipText: {
    color: '#E2E8F0',
    fontFamily: FONTS.black,
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  ruleChipAccent: {
    backgroundColor: COLORS.warningSoft,
    borderColor: 'rgba(245, 158, 11, 0.42)',
  },
  ruleChipAccentText: {
    color: '#FCD34D',
    fontFamily: FONTS.black,
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  heroCard: {
    flex: 1,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: { position: 'relative', marginBottom: 10 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 26 },
  tauntPop: { position: 'absolute', top: -8, right: -10, fontSize: 24 },
  username: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 22,
    letterSpacing: 0.8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 8,
  },
  statusReady: {
    backgroundColor: COLORS.successSoft,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  statusPending: {
    backgroundColor: COLORS.warningSoft,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  statusText: { fontFamily: FONTS.black, fontSize: 10, letterSpacing: 0.8 },
  tauntSection: {
    width: '100%',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    gap: 8,
  },
  tauntHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tauntTitle: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
    fontSize: 9.5,
    letterSpacing: 1,
  },
  tauntBar: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  tauntBtn: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tauntEmoji: { fontSize: 18 },
  rosterCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  rosterHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rosterTitle: {
    color: COLORS.cyan,
    fontFamily: FONTS.black,
    fontSize: 10,
    letterSpacing: 1,
  },
  rosterEmpty: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    textAlign: 'center',
    paddingVertical: 6,
  },
  rosterRow: { gap: 12 },
  rivalItem: { alignItems: 'center', width: 54 },
  rivalAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rivalInitials: { color: '#FFFFFF', fontFamily: FONTS.black, fontSize: 11.5 },
  rivalName: {
    color: '#E2E8F0',
    fontFamily: FONTS.bold,
    fontSize: 10,
    marginTop: 4,
    maxWidth: 54,
  },
  readyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  readyBtnGo: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: COLORS.success,
  },
  readyBtnCancel: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.danger,
  },
  readyBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.black,
    fontSize: 14,
    letterSpacing: 1,
  },
});
