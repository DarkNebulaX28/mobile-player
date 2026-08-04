import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect, Pattern, Line, Circle } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

export default function NetworkBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#050b14', overflow: 'hidden' }]}>
      
      {/* Cyan Glow - Left */}
      <View style={{
        position: 'absolute',
        left: -width * 0.3,
        top: height * 0.2,
        width: width * 0.8,
        height: width * 0.8,
        borderRadius: width * 0.4,
        backgroundColor: 'rgba(0, 242, 254, 0.15)',
        opacity: 0.8,
        // En iOS el blurRadius funciona directo, en Android requiere un workaround o simple opacidad,
        // pero Expo soporta shadow properties
        shadowColor: '#00F2FE',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 100,
        elevation: 10,
        transform: [{ scale: 1.5 }]
      }} />

      {/* Purple Glow - Right */}
      <View style={{
        position: 'absolute',
        right: -width * 0.3,
        top: height * 0.1,
        width: width * 0.8,
        height: width * 0.8,
        borderRadius: width * 0.4,
        backgroundColor: 'rgba(155, 89, 182, 0.15)',
        opacity: 0.8,
        shadowColor: '#9b59b6',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 100,
        elevation: 10,
        transform: [{ scale: 1.5 }]
      }} />

      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <Line x1="0" y1="0" x2="40" y2="0" stroke="rgba(0, 242, 254, 0.05)" strokeWidth="1" />
            <Line x1="0" y1="0" x2="0" y2="40" stroke="rgba(0, 242, 254, 0.05)" strokeWidth="1" />
            <Circle cx="0" cy="0" r="1.5" fill="rgba(255, 255, 255, 0.2)" />
          </Pattern>
        </Defs>

        <Rect width="100%" height="100%" fill="url(#grid)" />
      </Svg>
    </View>
  );
}
