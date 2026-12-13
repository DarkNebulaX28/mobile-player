import React from 'react';
import Svg, { Defs, LinearGradient, Polygon, Circle, Path, Stop } from 'react-native-svg';

interface NebulaXMarkProps {
  size?: number;
}

export function NebulaXMark({ size = 44 }: NebulaXMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="nxGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#00F2FE" />
          <Stop offset="55%" stopColor="#38BDF8" />
          <Stop offset="100%" stopColor="#A855F7" />
        </LinearGradient>
      </Defs>

      <Polygon
        points="32,4 56,18 56,46 32,60 8,46 8,18"
        stroke="url(#nxGrad)"
        strokeWidth="2.5"
        fill="rgba(0, 242, 254, 0.08)"
      />
      <Path
        d="M21 20L32 32L21 44M43 20L32 32L43 44"
        stroke="url(#nxGrad)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="32" cy="32" r="4" fill="#00F2FE" />
    </Svg>
  );
}
