import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, ActivityIndicator, StyleSheet } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { io, Socket } from 'socket.io-client';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck, AlertTriangle, Zap, Shuffle, Search, EyeOff, Snowflake, Target, Activity, LogOut, Flag, Trophy } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import NetworkBackground from '../components/NetworkBackground';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Game'>;
  route: RouteProp<RootStackParamList, 'Game'>;
};

export default function GameScreen({ navigation, route }: Props) {
  const { pin, username, color, serverIp } = route.params;

  const [socket, setSocket] = useState<Socket | null>(null);
  const [match, setMatch] = useState<any | null>(null);
  const [connected, setConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedCol, setSelectedCol] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [lastSubmissionResult, setLastSubmissionResult] = useState<'CORRECT' | 'WRONG' | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);

  const [sabotageTargetMode, setSabotageTargetMode] = useState(false);
  const [pendingPowerUp, setPendingPowerUp] = useState<string | null>(null);

  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 100);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let connectionString = serverIp;
    if (!connectionString.startsWith('http')) {
      const isDomain = /[a-zA-Z]/.test(connectionString) && !connectionString.includes('localhost');
      connectionString = isDomain ? `https://${connectionString}` : `http://${connectionString}:4000`;
    }

    const newSocket = io(connectionString, { transports: ['polling', 'websocket'], timeout: 5000 });

    newSocket.on('connect', () => {
      setConnected(true);
      newSocket.emit('join_room', { pin, username, color });
    });

    newSocket.on('connect_error', () => {
      setIsConnecting(false);
      setErrorMessage('Error al conectar con el servidor.');
      newSocket.close();
    });

    newSocket.on('room_state', (updatedMatch: any) => {
      setIsConnecting(false);
      setMatch(updatedMatch);
    });

    newSocket.on('correct_answer', (data: any) => {
      if (data.playerId === newSocket.id) {
        setLastSubmissionResult('CORRECT');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setTimeout(() => setLastSubmissionResult(null), 1500);
      }
    });

    newSocket.on('wrong_answer', (data: any) => {
      if (data.playerId === newSocket.id) {
        setLastSubmissionResult('WRONG');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setTimeout(() => setLastSubmissionResult(null), 1500);
      }
    });

    newSocket.on('error', (msg: string) => {
      setIsConnecting(false);
      setErrorMessage(msg);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const handleToggleReady = () => {
    if (socket && match && socket.id) {
      const currentPlayer = match.players[socket.id];
      if (currentPlayer) {
        socket.emit('player_ready', { pin: match.pin, ready: !currentPlayer.ready });
      }
    }
  };

  const handleSubmitCoordinate = (col: string, row: number) => {
    if (socket && match && socket.id) {
      const currentPlayer = match.players[socket.id];
      const isFrozen = currentPlayer?.activeEffects?.some((e: any) => e.effect === 'FREEZE' && e.expiresAt > currentTime);
      if (isFrozen || currentPlayer?.roundSuccess) return;

      socket.emit('submit_coordinate', { pin: match.pin, coord: `${col}${row}` });
      setSelectedCol(null);
      setSelectedRow(null);
    }
  };

  const selectColumn = (col: string) => {
    setSelectedCol(col);
    if (selectedRow !== null) handleSubmitCoordinate(col, selectedRow);
  };

  const selectRow = (row: number) => {
    setSelectedRow(row);
    if (selectedCol !== null) handleSubmitCoordinate(selectedCol, row);
  };

  const usePowerUp = (type: string) => {
    if (!socket || !match) return;
    if (type === 'SHUFFLE') {
      socket.emit('use_powerup', { pin: match.pin, type });
    } else if (type === 'HINT') {
      socket.emit('use_powerup', { pin: match.pin, type });
      calculateAndShowHint();
    } else {
      setPendingPowerUp(type);
      setSabotageTargetMode(true);
    }
  };

  const applySabotage = (targetPlayerId: string) => {
    if (socket && match && pendingPowerUp) {
      socket.emit('use_powerup', { pin: match.pin, type: pendingPowerUp, targetPlayerId });
      setSabotageTargetMode(false);
      setPendingPowerUp(null);
    }
  };

  const calculateAndShowHint = () => {
    if (!match || !match.targetCoord) return;
    const coord = match.targetCoord;
    const col = coord.charAt(0);
    const row = parseInt(coord.substring(1), 10);
    const colRange = ['A', 'B', 'C', 'D'].includes(col) ? 'A-D' : 'E-H';
    const rowRange = row <= 4 ? '1-4' : '5-8';
    setHintText(`Radar: Columnas ${colRange}, Filas ${rowRange}.`);
    setTimeout(() => setHintText(null), 5000);
  };

  const disconnect = () => {
    if (socket) {
      if (match?.pin) {
        socket.emit('leave_room', { pin: match.pin });
      }
      socket.close();
    }
    navigation.replace('Join');
  };

  if (isConnecting) {
    return (
      <View style={{ flex: 1, backgroundColor: '#050b14' }}>
        <NetworkBackground />
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#00F2FE" />
          <Text style={{ color: '#fff', marginTop: 20, fontFamily: 'Outfit_400Regular' }}>Conectando a {serverIp}...</Text>
        </SafeAreaView>
      </View>
    );
  }

  if (errorMessage || !match) {
    return (
      <View style={{ flex: 1, backgroundColor: '#050b14' }}>
        <NetworkBackground />
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <AlertTriangle color="#ef4444" size={50} style={{ marginBottom: 20 }} />
          <Text style={{ color: '#ef4444', fontSize: 18, textAlign: 'center', marginBottom: 20, fontFamily: 'Outfit_700Bold' }}>{errorMessage || 'Desconectado'}</Text>
          <TouchableOpacity onPress={disconnect} style={{ backgroundColor: 'rgba(239,68,68,0.2)', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ef4444' }}>
            <Text style={{ color: '#ef4444', fontFamily: 'Outfit_700Bold' }}>VOLVER</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    );
  }

  const player = socket?.id ? match.players[socket.id] : null;
  if (!player) return <View style={{ flex: 1, backgroundColor: '#0A0C16' }} />;

  const isFrozen = player.activeEffects?.some((e: any) => e.effect === 'FREEZE' && e.expiresAt > currentTime);
  const isBlurred = player.activeEffects?.some((e: any) => e.effect === 'BLUR' && e.expiresAt > currentTime);
  const rivals = Object.values(match.players).filter((p: any) => p.id !== socket?.id);

  if (match.paused) {
    return (
      <View style={{ flex: 1, backgroundColor: '#050b14' }}>
        <NetworkBackground />
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ fontSize: 44, marginBottom: 15 }}>⚠️</Text>
          <Text style={{ color: '#f59e0b', fontSize: 24, fontFamily: 'Outfit_900Black', marginBottom: 10 }}>JUEGO PAUSADO</Text>
          <Text style={{ color: '#A0AEC0', textAlign: 'center', fontFamily: 'Outfit_400Regular' }}>{match.pauseReason || 'Esperando conexión...'}</Text>
        </SafeAreaView>
      </View>
    );
  }

  if (match.state === 'LOBBY') {
    return (
      <View style={{ flex: 1, backgroundColor: '#050b14' }}>
        <NetworkBackground />
        <SafeAreaView style={{ flex: 1, padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(0, 242, 254, 0.2)', paddingBottom: 15 }}>
          <Text style={{ color: '#00F2FE', fontFamily: 'Outfit_700Bold' }}><Activity size={16} color="#00F2FE" /> SALA: {match.pin}</Text>
          <TouchableOpacity onPress={disconnect} style={{ flexDirection: 'row', alignItems: 'center', padding: 5 }}>
            <LogOut size={16} color="#ef4444" />
            <Text style={{ color: '#ef4444', marginLeft: 5, fontSize: 12, fontFamily: 'Outfit_700Bold' }}>SALIR</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '100%', maxWidth: 300, backgroundColor: 'rgba(17, 24, 39, 0.75)', borderColor: player.color, borderWidth: 2, padding: 30, borderRadius: 20, alignItems: 'center', marginBottom: 40, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 40 }}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: player.color, justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ color: '#fff', fontSize: 32, fontFamily: 'Outfit_900Black' }}>{player.username.substring(0,2).toUpperCase()}</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 24, fontFamily: 'Outfit_900Black', marginBottom: 10 }}>{player.username}</Text>
            <Text style={{ color: player.ready ? '#2ecc71' : '#A0AEC0', fontFamily: 'Outfit_700Bold' }}>
              {player.ready ? '¡LISTO PARA COMBATIR!' : 'REQUIERE TU PREPARACIÓN'}
            </Text>
          </View>

          <TouchableOpacity 
            onPress={handleToggleReady}
            style={{ width: '100%', maxWidth: 300, backgroundColor: player.ready ? 'rgba(46, 204, 113, 0.2)' : 'rgba(231, 76, 60, 0.2)', padding: 18, borderRadius: 12, borderWidth: 2, borderColor: player.ready ? '#2ecc71' : '#e74c3c', alignItems: 'center' }}
          >
            <Text style={{ color: player.ready ? '#2ecc71' : '#e74c3c', fontFamily: 'Outfit_900Black', fontSize: 16 }}>
              {player.ready ? 'DESMARCAR LISTO' : '¡ESTOY LISTO!'}
            </Text>
          </TouchableOpacity>
        </View>
        </SafeAreaView>
      </View>
    );
  }

  if (match.state === 'ROUND_OVER' || match.state === 'GAME_OVER') {
    return (
      <View style={{ flex: 1, backgroundColor: '#050b14' }}>
        <NetworkBackground />
        <SafeAreaView style={{ flex: 1, padding: 20, alignItems: 'center', justifyContent: 'center' }}>
        {match.state === 'ROUND_OVER' ? <Flag size={60} color="#f1c40f" /> : <Trophy size={80} color="#f1c40f" />}
        <Text style={{ color: '#fff', fontSize: 30, fontFamily: 'Outfit_900Black', marginTop: 20, textAlign: 'center' }}>
          {match.state === 'ROUND_OVER' ? 'FIN DE LA RONDA' : 'PODIO FINAL'}
        </Text>
        
        <View style={{ width: '100%', maxWidth: 300, backgroundColor: 'rgba(17, 24, 39, 0.75)', borderColor: player.color, borderWidth: 2, padding: 30, borderRadius: 20, alignItems: 'center', marginTop: 40, marginBottom: 40 }}>
          <Text style={{ color: '#A0AEC0', fontSize: 12, fontFamily: 'Outfit_700Bold' }}>TU PUNTUACIÓN TOTAL</Text>
          <Text style={{ color: '#00F2FE', fontSize: 50, fontFamily: 'Outfit_900Black', marginVertical: 10 }}>{player.score} pts</Text>
          <Text style={{ color: '#f1c40f', fontFamily: 'Outfit_700Bold' }}>🔥 Racha final: x{player.streak}</Text>
        </View>

        {!player.ready && match.state === 'ROUND_OVER' && (
          <TouchableOpacity onPress={handleToggleReady} style={{ backgroundColor: 'rgba(46, 204, 113, 0.2)', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#2ecc71' }}>
            <Text style={{ color: '#2ecc71', fontFamily: 'Outfit_700Bold' }}>LISTO PARA LA SIGUIENTE</Text>
          </TouchableOpacity>
        )}
        {match.state === 'GAME_OVER' && (
          <View style={{ width: '100%', maxWidth: 300, gap: 15 }}>
            <TouchableOpacity onPress={handleToggleReady} style={{ backgroundColor: player.ready ? 'rgba(46, 204, 113, 0.2)' : 'rgba(0, 242, 254, 0.2)', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: player.ready ? '#2ecc71' : '#00F2FE', alignItems: 'center' }}>
              <Text style={{ color: player.ready ? '#2ecc71' : '#00F2FE', fontFamily: 'Outfit_700Bold' }}>{player.ready ? 'ESPERANDO ANFITRIÓN...' : 'VOLVER A JUGAR'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={disconnect} style={{ backgroundColor: 'rgba(231, 76, 60, 0.1)', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(231, 76, 60, 0.3)', alignItems: 'center' }}>
              <Text style={{ color: '#e74c3c', fontFamily: 'Outfit_700Bold' }}>SALIR Y VOLVER AL INICIO</Text>
            </TouchableOpacity>
          </View>
        )}
        </SafeAreaView>
      </View>
    );
  }

  // PLAYING STATE
  const cols = Array.from({ length: match.gridCols || 8 }, (_, i) => String.fromCharCode(65 + i));
  const rows = Array.from({ length: match.gridRows || 8 }, (_, i) => i + 1);

  return (
    <View style={{ flex: 1, backgroundColor: '#050b14' }}>
      <NetworkBackground />
      <SafeAreaView style={{ flex: 1 }}>
      <View style={{ opacity: isBlurred ? 0.2 : 1, flex: 1 }}>
        
        {/* HUD Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' }}>
          <View>
            <Text style={{ color: '#A0AEC0', fontSize: 10, fontFamily: 'Outfit_700Bold' }}>RONDA {match.round}</Text>
            <Text style={{ color: '#fff', fontSize: 24, fontFamily: 'Outfit_900Black' }}>{player.score} pts</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: '#A0AEC0', fontSize: 10, fontFamily: 'Outfit_700Bold' }}>TIEMPO: <Text style={{ color: match.timer <= 5 ? '#ef4444' : '#fff' }}>{match.timer}s</Text></Text>
            <Text style={{ color: '#f1c40f', fontFamily: 'Outfit_700Bold', fontSize: 12 }}>{player.streak >= 2 ? `🔥 Racha x${player.streak}` : 'Precisión Normal'}</Text>
          </View>
        </View>

        {hintText && (
          <View style={{ backgroundColor: 'rgba(52, 152, 219, 0.2)', padding: 10, margin: 15, borderRadius: 8, borderWidth: 1, borderColor: '#3498db' }}>
            <Text style={{ color: '#3498db', textAlign: 'center', fontFamily: 'Outfit_700Bold' }}>{hintText}</Text>
          </View>
        )}

        <ScrollView contentContainerStyle={{ padding: 15, flexGrow: 1, justifyContent: 'center' }}>
          {player.roundSuccess ? (
             <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
               <ShieldCheck size={80} color="#2ecc71" style={{ marginBottom: 20 }} />
               <Text style={{ color: '#2ecc71', fontSize: 24, fontFamily: 'Outfit_900Black', textAlign: 'center' }}>¡CÓDIGO ENCONTRADO!</Text>
               <Text style={{ color: '#A0AEC0', textAlign: 'center', marginTop: 10, fontFamily: 'Outfit_400Regular' }}>Espera a la siguiente fase.</Text>
             </View>
          ) : (
            <View style={{ opacity: isFrozen ? 0.5 : 1 }}>
              <Text style={{ color: '#A0AEC0', fontSize: 12, fontFamily: 'Outfit_700Bold', textAlign: 'center', marginBottom: 15, letterSpacing: 2 }}>SELECCIONA COLUMNA</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 30 }}>
                {cols.map((col) => (
                  <TouchableOpacity key={col} disabled={isFrozen} onPress={() => selectColumn(col)} style={{ width: 60, height: 60, backgroundColor: selectedCol === col ? '#00F2FE' : 'rgba(17, 24, 39, 0.75)', borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: selectedCol === col ? '#fff' : 'rgba(255,255,255,0.2)' }}>
                    <Text style={{ color: selectedCol === col ? '#000' : '#fff', fontSize: 28, fontFamily: 'Outfit_900Black' }}>{col}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={{ color: '#A0AEC0', fontSize: 12, fontFamily: 'Outfit_700Bold', textAlign: 'center', marginBottom: 15, letterSpacing: 2 }}>SELECCIONA FILA</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
                {rows.map((row) => (
                  <TouchableOpacity key={row} disabled={isFrozen} onPress={() => selectRow(row)} style={{ width: 60, height: 60, backgroundColor: selectedRow === row ? '#00F2FE' : 'rgba(17, 24, 39, 0.75)', borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: selectedRow === row ? '#fff' : 'rgba(255,255,255,0.2)' }}>
                    <Text style={{ color: selectedRow === row ? '#000' : '#fff', fontSize: 28, fontFamily: 'Outfit_900Black' }}>{row}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Arsenal */}
        <View style={{ padding: 15, backgroundColor: 'rgba(11, 15, 25, 0.9)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' }}>
          <Text style={{ color: '#A0AEC0', fontSize: 10, fontFamily: 'Outfit_700Bold', marginBottom: 10 }}>ARSENAL TÁCTICO</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {player.inventory.length === 0 ? (
              <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, fontFamily: 'Outfit_400Regular' }}>Consigue rachas para obtener poderes.</Text>
            ) : (
              player.inventory.map((power: string, idx: number) => {
                let name = ''; let Icon = Zap; let color = '#ccc';
                if (power === 'SHUFFLE') { name = 'Torbellino'; Icon = Shuffle; color = '#F1C40F'; }
                if (power === 'HINT') { name = 'Radar'; Icon = Search; color = '#3498DB'; }
                if (power === 'BLUR') { name = 'Nublar'; Icon = EyeOff; color = '#9B59B6'; }
                if (power === 'FREEZE') { name = 'Congelar'; Icon = Snowflake; color = '#2ECC71'; }

                return (
                  <TouchableOpacity key={`${power}-${idx}`} onPress={() => usePowerUp(power)} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: color, padding: 10, borderRadius: 8, alignItems: 'center' }}>
                    <Icon color={color} size={20} style={{ marginBottom: 5 }} />
                    <Text style={{ color: color, fontSize: 10, fontFamily: 'Outfit_700Bold' }}>{name}</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>
      </View>

      {/* Overlays */}
      {isFrozen && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 242, 254, 0.3)', justifyContent: 'center', alignItems: 'center', zIndex: 10 }}>
          <Snowflake color="#00F2FE" size={100} />
          <Text style={{ color: '#fff', fontSize: 32, fontFamily: 'Outfit_900Black', marginTop: 20 }}>¡CONGELADO!</Text>
        </View>
      )}

      {lastSubmissionResult === 'WRONG' && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(239, 68, 68, 0.4)', justifyContent: 'center', alignItems: 'center', zIndex: 5, pointerEvents: 'none' }}>
           <AlertTriangle color="#fff" size={80} />
        </View>
      )}

      <Modal visible={sabotageTargetMode} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(11, 15, 25, 0.95)', padding: 20, justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 24, fontFamily: 'Outfit_900Black', textAlign: 'center', marginBottom: 30 }}>¿A QUIÉN SABOTEAR?</Text>
          {rivals.length === 0 ? (
            <Text style={{ color: '#A0AEC0', textAlign: 'center', fontFamily: 'Outfit_400Regular' }}>No hay rivales en la sala.</Text>
          ) : (
            rivals.map((rival: any) => (
              <TouchableOpacity key={rival.id} onPress={() => applySabotage(rival.id)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 15, borderRadius: 10, marginBottom: 10, borderLeftWidth: 5, borderLeftColor: rival.color }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: rival.color, justifyContent: 'center', alignItems: 'center', marginRight: 15 }}>
                  <Text style={{ color: '#fff', fontFamily: 'Outfit_700Bold' }}>{rival.username.substring(0,2).toUpperCase()}</Text>
                </View>
                <Text style={{ color: '#fff', fontSize: 18, fontFamily: 'Outfit_700Bold' }}>{rival.username}</Text>
              </TouchableOpacity>
            ))
          )}
          <TouchableOpacity onPress={() => { setSabotageTargetMode(false); setPendingPowerUp(null); }} style={{ marginTop: 30, backgroundColor: '#333', padding: 15, borderRadius: 10 }}>
            <Text style={{ color: '#fff', textAlign: 'center', fontFamily: 'Outfit_700Bold' }}>CANCELAR</Text>
          </TouchableOpacity>
        </View>
      </Modal>
      </SafeAreaView>
    </View>
  );
}
