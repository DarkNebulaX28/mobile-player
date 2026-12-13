import React, { useState } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { triggerHaptic } from '../utils/network';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TactileButtonProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  haptic?: 'light' | 'medium' | 'none';
  scaleTo?: number;
  children: React.ReactNode;
}

export function TactileButton({
  style,
  haptic = 'light',
  scaleTo = 0.96,
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: TactileButtonProps) {
  const [scaleAnim] = useState(() => new Animated.Value(1));

  const handlePressIn: PressableProps['onPressIn'] = (e) => {
    Animated.spring(scaleAnim, {
      toValue: scaleTo,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();
    onPressIn?.(e);
  };

  const handlePressOut: PressableProps['onPressOut'] = (e) => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 32,
      bounciness: 4,
    }).start();
    onPressOut?.(e);
  };

  const handlePress: PressableProps['onPress'] = (e) => {
    if (disabled) return;
    if (haptic !== 'none') {
      void triggerHaptic(haptic);
    }
    onPress?.(e);
  };

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        style,
        {
          transform: [{ scale: scaleAnim }],
          opacity: disabled ? 0.55 : 1,
        },
      ]}
      {...rest}>
      {children}
    </AnimatedPressable>
  );
}
