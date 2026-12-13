import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect, Pattern, Line, Circle } from 'react-native-svg';
import { COLORS } from '../theme/tokens';

function NetworkBackgroundBase() {
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.bgVoid }]}
      pointerEvents="none">
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="cyanGlow" cx="15%" cy="10%" r="58%">
            <Stop offset="0%" stopColor="#00F2FE" stopOpacity="0.16" />
            <Stop offset="100%" stopColor="#00F2FE" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="purpleGlow" cx="88%" cy="85%" r="55%">
            <Stop offset="0%" stopColor="#A855F7" stopOpacity="0.18" />
            <Stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
          </RadialGradient>
          <Pattern id="nxGrid" width="44" height="44" patternUnits="userSpaceOnUse">
            <Line x1="0" y1="0" x2="44" y2="0" stroke="rgba(0, 242, 254, 0.045)" strokeWidth="1" />
            <Line x1="0" y1="0" x2="0" y2="44" stroke="rgba(0, 242, 254, 0.045)" strokeWidth="1" />
            <Circle cx="0" cy="0" r="1.2" fill="rgba(255, 255, 255, 0.14)" />
          </Pattern>
        </Defs>

        <Rect width="100%" height="100%" fill="url(#cyanGlow)" />
        <Rect width="100%" height="100%" fill="url(#purpleGlow)" />
        <Rect width="100%" height="100%" fill="url(#nxGrid)" />
      </Svg>
    </View>
  );
}

export default React.memo(NetworkBackgroundBase);
