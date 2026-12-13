import React, { useEffect, useId, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, Line, Stop } from 'react-native-svg';
import { COLORS, FONTS } from '../theme/tokens';
import { triggerHaptic } from '../utils/network';

export interface NebulaXLogoProps {
  variant?: 'mark' | 'stacked';
  size?: number;
  badgeText?: string;
  coordinateTag?: string;
  animated?: boolean;
}

export function NebulaXLogo({
  variant = 'stacked',
  size = 64,
  badgeText = 'NEBULAX STUDIO',
  coordinateTag = 'GRID // B2',
  animated = true,
}: NebulaXLogoProps) {
  const uid = useId().replace(/:/g, '');
  const cyanGradId = `nx-cyan-${uid}`;
  const purpleGradId = `nx-purple-${uid}`;
  const sweepGradId = `nx-sweep-${uid}`;
  const coreBgId = `nx-bg-${uid}`;

  // All animation handles stored via lazy useState for React 19 compiler safety
  const [outerSpin] = useState(() => new Animated.Value(0));
  const [innerSpin] = useState(() => new Animated.Value(0));
  const [sweepSpin] = useState(() => new Animated.Value(0));
  const [sonar1] = useState(() => new Animated.Value(0));
  const [sonar2] = useState(() => new Animated.Value(0));
  const [corePulse] = useState(() => new Animated.Value(1));
  const [entryAnim] = useState(() => new Animated.Value(animated ? 0 : 1));
  const [scannerAnim] = useState(() => new Animated.Value(0));
  const [badgeDotAnim] = useState(() => new Animated.Value(1));
  const [recalibrateTick, setRecalibrateTick] = useState(0);

  useEffect(() => {
    if (!animated) {
      entryAnim.setValue(1);
      return;
    }

    entryAnim.setValue(0);
    Animated.timing(entryAnim, {
      toValue: 1,
      duration: 460,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [animated, entryAnim, recalibrateTick]);

  useEffect(() => {
    if (!animated) return;

    const loops = [
      Animated.loop(
        Animated.timing(outerSpin, {
          toValue: 1,
          duration: 26000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ),
      Animated.loop(
        Animated.timing(innerSpin, {
          toValue: 1,
          duration: 16000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ),
      Animated.loop(
        Animated.timing(sweepSpin, {
          toValue: 1,
          duration: 5500,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(corePulse, {
            toValue: 1.32,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(corePulse, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ),
      Animated.loop(
        Animated.timing(sonar1, {
          toValue: 1,
          duration: 2600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      ),
      Animated.loop(
        Animated.sequence([
          Animated.delay(1300),
          Animated.timing(sonar2, {
            toValue: 1,
            duration: 2600,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ])
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(scannerAnim, {
            toValue: 1,
            duration: 1600,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.delay(1600),
        ])
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(badgeDotAnim, {
            toValue: 1.32,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(badgeDotAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ),
    ];

    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [
    animated,
    badgeDotAnim,
    corePulse,
    innerSpin,
    outerSpin,
    scannerAnim,
    sonar1,
    sonar2,
    sweepSpin,
  ]);

  const outerRotate = outerSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });
  const innerRotate = innerSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const sweepRotate = sweepSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const sonar1Scale = sonar1.interpolate({ inputRange: [0, 1], outputRange: [0.9, 2.45] });
  const sonar1Opacity = sonar1.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0] });
  const sonar2Scale = sonar2.interpolate({ inputRange: [0, 1], outputRange: [0.9, 2.45] });
  const sonar2Opacity = sonar2.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0] });

  const entryScale = entryAnim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });
  const textTranslateY = entryAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const scannerTranslateX = scannerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-72, 160],
  });

  const renderMark = (markSize: number) => {
    const coreNodeSize = Math.round(markSize * 0.22);
    return (
      <Animated.View
        style={{
          width: markSize,
          height: markSize,
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: entryAnim,
          transform: [{ scale: entryScale }],
        }}>
        {/* Outer Counter-Rotating Orbital Telemetry Ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            animated ? { transform: [{ rotate: outerRotate }] } : undefined,
          ]}>
          <Svg width={markSize} height={markSize} viewBox="0 0 256 256" fill="none">
            <Circle
              cx="128"
              cy="128"
              r="122"
              stroke="#00F2FE"
              strokeOpacity="0.34"
              strokeWidth="2"
              strokeDasharray="6 10 18 10"
            />
            <Circle cx="128" cy="6" r="4" fill="#00F2FE" />
            <Circle cx="128" cy="250" r="4" fill="#C084FC" />
            <Circle cx="6" cy="128" r="3.5" fill="#38BDF8" />
            <Circle cx="250" cy="128" r="3.5" fill="#38BDF8" />
          </Svg>
        </Animated.View>

        {/* Inner Clockwise Segmented Radar Arc */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            animated ? { transform: [{ rotate: innerRotate }] } : undefined,
          ]}>
          <Svg width={markSize} height={markSize} viewBox="0 0 256 256" fill="none">
            <Defs>
              <LinearGradient id={purpleGradId} x1="100%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#F472B6" />
                <Stop offset="45%" stopColor="#C084FC" />
                <Stop offset="100%" stopColor="#00F2FE" />
              </LinearGradient>
            </Defs>
            <Circle
              cx="128"
              cy="128"
              r="113"
              stroke={`url(#${purpleGradId})`}
              strokeOpacity="0.44"
              strokeWidth="2.5"
              strokeDasharray="36 52"
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>

        {/* Static Octagon Chassis + Coordinate Grid + Brackets + N/X Prism */}
        <Svg width={markSize} height={markSize} viewBox="0 0 256 256" fill="none">
          <Defs>
            <LinearGradient id={cyanGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#00F2FE" />
              <Stop offset="50%" stopColor="#38BDF8" />
              <Stop offset="100%" stopColor="#6366F1" />
            </LinearGradient>
            <LinearGradient id={`${purpleGradId}-prism`} x1="100%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#F472B6" />
              <Stop offset="45%" stopColor="#C084FC" />
              <Stop offset="100%" stopColor="#00F2FE" />
            </LinearGradient>
            <LinearGradient id={coreBgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#0F172A" />
              <Stop offset="100%" stopColor="#050811" />
            </LinearGradient>
          </Defs>

          {/* Outer Tactical Octagon Chassis */}
          <Polygon
            points="78,22 178,22 234,78 234,178 178,234 78,234 22,178 22,78"
            fill={`url(#${coreBgId})`}
            stroke={`url(#${cyanGradId})`}
            strokeWidth="7"
            strokeLinejoin="round"
          />

          {/* Coordinate Matrix Hairlines */}
          <Line
            x1="94"
            y1="36"
            x2="94"
            y2="220"
            stroke="#00F2FE"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <Line
            x1="162"
            y1="36"
            x2="162"
            y2="220"
            stroke="#00F2FE"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <Line
            x1="36"
            y1="94"
            x2="220"
            y2="94"
            stroke="#00F2FE"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <Line
            x1="36"
            y1="162"
            x2="220"
            y2="162"
            stroke="#00F2FE"
            strokeOpacity="0.22"
            strokeWidth="2"
          />

          {/* 4 Corner Reticle Brackets */}
          <Path d="M52 76 V52 H76" stroke="#00F2FE" strokeWidth="5" strokeLinecap="square" />
          <Path d="M180 52 H204 V76" stroke="#00F2FE" strokeWidth="5" strokeLinecap="square" />
          <Path d="M204 180 V204 H180" stroke="#00F2FE" strokeWidth="5" strokeLinecap="square" />
          <Path d="M76 204 H52 V180" stroke="#00F2FE" strokeWidth="5" strokeLinecap="square" />

          {/* Primary N-Prism Stroke */}
          <Path
            d="M72 182 V74 L184 182 V74"
            stroke={`url(#${cyanGradId})`}
            strokeWidth="17"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Cross X-Axis Vector */}
          <Path
            d="M72 182 L184 74"
            stroke={`url(#${purpleGradId}-prism)`}
            strokeWidth="11.5"
            strokeLinecap="round"
          />
        </Svg>

        {/* Rotating Radar Cone Sweep */}
        {animated && (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { transform: [{ rotate: sweepRotate }] }]}>
            <Svg width={markSize} height={markSize} viewBox="0 0 256 256" fill="none">
              <Defs>
                <LinearGradient id={sweepGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#00F2FE" stopOpacity="0.28" />
                  <Stop offset="60%" stopColor="#A855F7" stopOpacity="0.06" />
                  <Stop offset="100%" stopColor="#00F2FE" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Path d="M128 128 L128 32 A96 96 0 0 1 212 80 Z" fill={`url(#${sweepGradId})`} />
            </Svg>
          </Animated.View>
        )}

        {/* Expanding Sonar Lock Rings + Core Target Node */}
        {animated && (
          <>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sonarRing,
                {
                  width: coreNodeSize,
                  height: coreNodeSize,
                  borderRadius: coreNodeSize / 2,
                  borderColor: COLORS.cyan,
                  opacity: sonar1Opacity,
                  transform: [{ scale: sonar1Scale }],
                },
              ]}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sonarRing,
                {
                  width: coreNodeSize,
                  height: coreNodeSize,
                  borderRadius: coreNodeSize / 2,
                  borderColor: COLORS.success,
                  opacity: sonar2Opacity,
                  transform: [{ scale: sonar2Scale }],
                },
              ]}
            />
          </>
        )}

        {/* Center Dark Target Node + Pulsing Emerald Core */}
        <View
          pointerEvents="none"
          style={[
            styles.coreRing,
            {
              width: Math.max(8, Math.round(markSize * 0.175)),
              height: Math.max(8, Math.round(markSize * 0.175)),
              borderRadius: Math.max(4, Math.round(markSize * 0.09)),
              borderWidth: Math.max(1.5, markSize * 0.018),
            },
          ]}>
          <Animated.View
            style={[
              styles.coreDot,
              {
                width: Math.max(4, Math.round(markSize * 0.072)),
                height: Math.max(4, Math.round(markSize * 0.072)),
                borderRadius: Math.max(2, Math.round(markSize * 0.036)),
                transform: animated ? [{ scale: corePulse }] : undefined,
              },
            ]}
          />
        </View>
      </Animated.View>
    );
  };

  if (variant === 'mark') {
    return <View style={styles.markWrap}>{renderMark(size)}</View>;
  }

  const handleRecalibrate = () => {
    if (!animated) return;
    void triggerHaptic('light');
    setRecalibrateTick((prev) => prev + 1);
  };

  return (
    <Pressable onPress={handleRecalibrate} style={styles.stackedRoot}>
      {renderMark(size)}

      <Animated.View
        style={[
          styles.stackedTextWrap,
          { opacity: entryAnim, transform: [{ translateY: textTranslateY }] },
        ]}>
        <View style={styles.badgesRow}>
          <View style={styles.badgeCyan}>
            <Animated.View
              style={[
                styles.liveDot,
                animated ? { transform: [{ scale: badgeDotAnim }] } : undefined,
              ]}
            />
            <Text style={styles.badgeCyanText}>{badgeText}</Text>
          </View>

          {coordinateTag ? (
            <View style={styles.badgePurple}>
              <Text style={styles.badgePurpleText}>[{coordinateTag}]</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.titleTop}>ENCUENTRA</Text>
        <Text style={styles.titleBottom}>EL NÚMERO</Text>

        <View style={styles.scannerTrack}>
          {animated && (
            <Animated.View
              style={[styles.scannerBeam, { transform: [{ translateX: scannerTranslateX }] }]}
            />
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  markWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sonarRing: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  coreRing: {
    position: 'absolute',
    backgroundColor: '#050811',
    borderColor: COLORS.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreDot: {
    backgroundColor: COLORS.success,
  },
  stackedRoot: {
    alignItems: 'center',
    gap: 8,
  },
  stackedTextWrap: {
    alignItems: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  badgeCyan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 242, 254, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.35)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.cyan,
  },
  badgeCyanText: {
    fontFamily: FONTS.extraBold,
    fontSize: 9,
    letterSpacing: 1.8,
    color: COLORS.cyan,
  },
  badgePurple: {
    backgroundColor: 'rgba(168, 85, 247, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgePurpleText: {
    fontFamily: FONTS.extraBold,
    fontSize: 8.5,
    letterSpacing: 1,
    color: '#F3E8FF',
  },
  titleTop: {
    fontFamily: FONTS.black,
    fontSize: 23,
    letterSpacing: 1.8,
    color: '#FFFFFF',
    lineHeight: 26,
  },
  titleBottom: {
    fontFamily: FONTS.black,
    fontSize: 16,
    letterSpacing: 4,
    color: COLORS.cyan,
    lineHeight: 20,
    marginTop: 2,
  },
  scannerTrack: {
    width: 160,
    height: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 242, 254, 0.14)',
    overflow: 'hidden',
    marginTop: 6,
    position: 'relative',
  },
  scannerBeam: {
    width: 72,
    height: '100%',
    backgroundColor: COLORS.cyan,
  },
});
