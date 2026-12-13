import React from 'react';
import { NebulaXLogo } from './NebulaXLogo';

interface NebulaXMarkProps {
  size?: number;
  animated?: boolean;
}

export function NebulaXMark({ size = 44, animated = false }: NebulaXMarkProps) {
  return <NebulaXLogo variant="mark" size={size} animated={animated} />;
}
