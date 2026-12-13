import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { io, Socket } from 'socket.io-client';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertTriangle } from 'lucide-react-native';
import { RootStackParamList } from '../../App';
import NetworkBackground from '../components/NetworkBackground';
import { TactileButton } from '../components/TactileButton';
import { ConfirmExitModal } from '../components/ConfirmExitModal';
import { MobileLobbyView } from '../components/game/MobileLobbyView';
import { MobilePlayingView } from '../components/game/MobilePlayingView';
import { MobileResultView } from '../components/game/MobileResultView';
import { MobilePausedView } from '../components/game/MobilePausedView';
import {
  CorrectAnswerEvent,
  HintRevealedEvent,
  Match,
  PlayerSessionEvent,
  PowerUpType,
  SELF_POWERUPS,
  TimerTickEvent,
  WrongAnswerEvent,
} from '../domain/types';
import { COLORS, FONTS } from '../theme/tokens';
import { resolveSocketUrl, triggerHaptic } from '../utils/network';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Game'>;
  route: RouteProp<RootStackParamList, 'Game'>;
};

export default function GameScreen({ navigation, route }: Props) {
  const { pin, username, color, serverIp } = route.params;

  const [socket, setSocket] = useState<Socket | null>(null);
  const [socketId, setSocketId] = useState<string>('');
  const [match, setMatch] = useState<Match | null>(null);
  const [isConnecting, setIsConnecting] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inGameNotice, setInGameNotice] = useState<string | null>(null);

  const [selectedCol, setSelectedCol] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [lastSubmissionResult, setLastSubmissionResult] = useState<'CORRECT' | 'WRONG' | null>(
    null
  );
  const [hintText, setHintText] = useState<string | null>(null);
  const [overheatedUntil, setOverheatedUntil] = useState(0);

  const [sabotageTargetMode, setSabotageTargetMode] = useState(false);
  const [pendingPowerUp, setPendingPowerUp] = useState<PowerUpType | null>(null);

  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const allowExitRef = useRef(false);
  const isJoinedRef = useRef(false);
  const playerTokenRef = useRef<string | null>(null);
  const prevRoundRef = useRef<number | null>(null);
  const submissionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((msg: string) => {
    setInGameNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setInGameNotice(null), 3200);
  }, []);

  const currentPlayer = socketId && match ? match.players[socketId] : undefined;
  const hasTimedEffects = Boolean(
    currentPlayer?.activeEffects && currentPlayer.activeEffects.length > 0
  );
  const isOverheatedActive = overheatedUntil > currentTime;

  // Run effect countdown clock only while active effects or thermal overheat are running
  useEffect(() => {
    if (!hasTimedEffects && !isOverheatedActive) return;
    const timer = setInterval(() => setCurrentTime(Date.now()), 250);
    return () => clearInterval(timer);
  }, [hasTimedEffects, isOverheatedActive]);

  useEffect(() => {
    const endpoint = resolveSocketUrl(serverIp);
    const newSocket = io(endpoint, {
      transports: ['polling', 'websocket'],
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
      timeout: 6000,
    });

    newSocket.on('connect', () => {
      setSocketId(newSocket.id || '');
      if (isJoinedRef.current && playerTokenRef.current) {
        newSocket.emit('reconnect_player', {
          pin,
          username,
          playerToken: playerTokenRef.current,
        });
      } else {
        newSocket.emit('join_room', { pin, username, color });
      }
    });

    newSocket.on('player_session', (data: PlayerSessionEvent) => {
      playerTokenRef.current = data.playerToken;
      isJoinedRef.current = true;
    });

    newSocket.on('connect_error', () => {
      setIsConnecting(false);
      if (!isJoinedRef.current) {
        setErrorMessage(`No se pudo conectar con ${endpoint}.`);
      } else {
        showNotice('Reconectando con el servidor...');
      }
    });

    newSocket.on('room_state', (updatedMatch: Match) => {
      setIsConnecting(false);
      isJoinedRef.current = true;
      if (updatedMatch.state !== 'PLAYING' || updatedMatch.round !== prevRoundRef.current) {
        setSelectedCol(null);
        setSelectedRow(null);
      }
      prevRoundRef.current = updatedMatch.round;
      setMatch(updatedMatch);
    });

    newSocket.on('timer_tick', (tick: TimerTickEvent) => {
      setMatch((prev) => {
        if (!prev || prev.pin !== tick.pin) return prev;
        return {
          ...prev,
          timer: tick.timer,
          state: tick.state,
          paused: tick.paused,
        };
      });
    });

    newSocket.on('hint_revealed', (data: HintRevealedEvent) => {
      setHintText(data.hint);
      void triggerHaptic('light');
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      hintTimerRef.current = setTimeout(() => setHintText(null), 5000);
    });

    newSocket.on('correct_answer', (data: CorrectAnswerEvent) => {
      if (data.playerId === newSocket.id) {
        setLastSubmissionResult('CORRECT');
        void triggerHaptic('success');
        if (submissionTimerRef.current) clearTimeout(submissionTimerRef.current);
        submissionTimerRef.current = setTimeout(() => setLastSubmissionResult(null), 1300);
      }
    });

    newSocket.on('wrong_answer', (data: WrongAnswerEvent) => {
      if (data.playerId === newSocket.id) {
        setLastSubmissionResult('WRONG');
        void triggerHaptic('error');
        if (data.overheated) {
          setOverheatedUntil(Date.now() + 1500);
        }
        if (submissionTimerRef.current) clearTimeout(submissionTimerRef.current);
        submissionTimerRef.current = setTimeout(() => setLastSubmissionResult(null), 1200);
      }
    });

    newSocket.on('match_ended', (reason: string) => {
      setErrorMessage(reason || 'La sala ha sido cerrada por el anfitrión.');
    });

    newSocket.on('kicked', (reason: string) => {
      setErrorMessage(reason || 'Fuiste expulsado de la sala.');
    });

    newSocket.on('error', (msg: string) => {
      setIsConnecting(false);
      if (isJoinedRef.current) {
        showNotice(msg);
      } else {
        setErrorMessage(msg);
      }
    });

    setSocket(newSocket);

    return () => {
      if (submissionTimerRef.current) clearTimeout(submissionTimerRef.current);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      newSocket.close();
    };
  }, [pin, username, color, serverIp, showNotice]);

  const handleToggleReady = () => {
    if (socket && match && currentPlayer) {
      socket.emit('player_ready', { pin: match.pin, ready: !currentPlayer.ready });
    }
  };

  const handleSendTaunt = (emoji: string) => {
    if (socket && match) {
      socket.emit('send_taunt', { pin: match.pin, emoji });
    }
  };

  const handleSubmitCoordinate = (col: string, row: number) => {
    if (!socket || !match || !currentPlayer) return;
    const now = Date.now();
    const isFrozen = currentPlayer.activeEffects?.some(
      (e) => e.effect === 'FREEZE' && e.expiresAt > now
    );
    if (isFrozen || overheatedUntil > now || currentPlayer.roundSuccess) return;

    socket.emit('submit_coordinate', { pin: match.pin, coord: `${col}${row}` });
    setSelectedCol(null);
    setSelectedRow(null);
  };

  const selectColumn = (col: string) => {
    if (selectedRow !== null) {
      handleSubmitCoordinate(col, selectedRow);
      return;
    }
    setSelectedCol((prev) => (prev === col ? null : col));
  };

  const selectRow = (row: number) => {
    if (selectedCol !== null) {
      handleSubmitCoordinate(selectedCol, row);
      return;
    }
    setSelectedRow((prev) => (prev === row ? null : row));
  };

  const handleUsePowerUp = (type: PowerUpType) => {
    if (!socket || !match) return;
    if (SELF_POWERUPS.has(type)) {
      socket.emit('use_powerup', { pin: match.pin, type });
    } else {
      setPendingPowerUp(type);
      setSabotageTargetMode(true);
    }
  };

  const applySabotage = (targetPlayerId: string) => {
    if (socket && match && pendingPowerUp) {
      socket.emit('use_powerup', {
        pin: match.pin,
        type: pendingPowerUp,
        targetPlayerId,
      });
      setSabotageTargetMode(false);
      setPendingPowerUp(null);
    }
  };

  const performDisconnect = useCallback(() => {
    allowExitRef.current = true;
    setShowExitConfirm(false);
    if (socket) {
      if (match?.pin) {
        socket.emit('leave_room', { pin: match.pin });
      }
      socket.close();
    }
    navigation.reset({
      index: 0,
      routes: [{ name: 'Join' }],
    });
  }, [match, navigation, socket]);

  const requestDisconnect = useCallback(() => {
    void triggerHaptic('light');
    setShowExitConfirm(true);
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (allowExitRef.current || Boolean(errorMessage) || !match) {
        if (socket) {
          if (match?.pin) {
            socket.emit('leave_room', { pin: match.pin });
          }
          socket.close();
        }
        return;
      }

      e.preventDefault();
      setShowExitConfirm(true);
    });

    return unsubscribe;
  }, [errorMessage, match, navigation, socket]);

  if (isConnecting) {
    return (
      <View style={styles.root}>
        <NetworkBackground />
        <SafeAreaView style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.cyan} />
          <Text style={styles.loadingText}>Conectando a sala {pin}...</Text>
        </SafeAreaView>
      </View>
    );
  }

  if (errorMessage || !match) {
    return (
      <View style={styles.root}>
        <NetworkBackground />
        <SafeAreaView style={styles.center}>
          <View style={styles.errorCard}>
            <AlertTriangle color={COLORS.danger} size={44} />
            <Text style={styles.errorTitle}>CONEXIÓN INTERRUMPIDA</Text>
            <Text style={styles.errorSub}>{errorMessage || 'Desconectado de la sala.'}</Text>
            <TactileButton onPress={performDisconnect} style={styles.errorBtn}>
              <Text style={styles.errorBtnText}>VOLVER AL INICIO</Text>
            </TactileButton>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  if (!currentPlayer) {
    return (
      <View style={styles.root}>
        <NetworkBackground />
        <SafeAreaView style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.cyan} />
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <NetworkBackground />
      <SafeAreaView style={styles.safeArea}>
        {match.paused ? (
          <MobilePausedView match={match} disconnect={requestDisconnect} />
        ) : match.state === 'LOBBY' ? (
          <MobileLobbyView
            match={match}
            player={currentPlayer}
            socketId={socketId}
            disconnect={requestDisconnect}
            handleToggleReady={handleToggleReady}
            onSendTaunt={handleSendTaunt}
          />
        ) : match.state === 'ROUND_OVER' || match.state === 'GAME_OVER' ? (
          <MobileResultView
            match={match}
            player={currentPlayer}
            onToggleReady={() => {
              if (socket && match.pin) {
                socket.emit('player_ready', { pin: match.pin, ready: true });
              }
            }}
            disconnect={requestDisconnect}
          />
        ) : (
          <MobilePlayingView
            match={match}
            player={currentPlayer}
            socketId={socketId}
            currentTime={currentTime}
            overheatedUntil={overheatedUntil}
            inGameNotice={inGameNotice}
            lastSubmissionResult={lastSubmissionResult}
            hintText={hintText}
            selectedCol={selectedCol}
            selectedRow={selectedRow}
            selectColumn={selectColumn}
            selectRow={selectRow}
            handleUsePowerUp={handleUsePowerUp}
            sabotageTargetMode={sabotageTargetMode}
            pendingPowerUp={pendingPowerUp}
            applySabotage={applySabotage}
            closeSabotageModal={() => {
              setSabotageTargetMode(false);
              setPendingPowerUp(null);
            }}
          />
        )}
      </SafeAreaView>
      <ConfirmExitModal
        visible={showExitConfirm}
        title={
          match.state === 'PLAYING' || match.state === 'ROUND_OVER'
            ? '¿ABANDONAR PARTIDA?'
            : '¿SALIR DE LA SALA?'
        }
        message={
          match.state === 'PLAYING' || match.state === 'ROUND_OVER'
            ? `Si sales ahora perderás tu puntuación y progreso en la sala ${match.pin}.`
            : `Te desconectarás de la sala ${match.pin} y volverás a la pantalla de inicio.`
        }
        confirmLabel="SÍ, SALIR"
        cancelLabel="QUEDARME"
        onConfirm={performDisconnect}
        onCancel={() => setShowExitConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgVoid },
  safeArea: { flex: 1, paddingHorizontal: 14, paddingVertical: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
    marginTop: 16,
  },
  errorCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.bgSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  errorTitle: {
    color: '#FCA5A5',
    fontFamily: FONTS.black,
    fontSize: 16,
    letterSpacing: 1,
  },
  errorSub: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  errorBtn: {
    marginTop: 8,
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.danger,
    alignItems: 'center',
  },
  errorBtnText: {
    color: '#FCA5A5',
    fontFamily: FONTS.black,
    fontSize: 12.5,
    letterSpacing: 1,
  },
});
