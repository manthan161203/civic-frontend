import React, { useEffect } from 'react';
import { Pressable, Text, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { PRESSED_SCALE, springConfig } from '../lib/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPINNER_TURN_MS = 1000;
const PRESS_SPRING = springConfig('effectsFast');

const LoadingButton = ({
  children,
  isLoading = false,
  disabled = false,
  onPress,
  style,
  variant = 'primary',
  size = 'md',
  loadingText = 'Loading...',
  ...props
}) => {
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (isLoading) {
      rotation.set(0);
      rotation.set(withRepeat(
        withTiming(360, { duration: SPINNER_TURN_MS, easing: Easing.linear }),
        -1,
      ));
    } else {
      cancelAnimation(rotation);
      rotation.set(0);
    }
  }, [isLoading, rotation]);

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  // Pressed buttons shrink a little on a stiff spring (docs/DESIGN-SYSTEM.md, section 4).
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const variantStyles = {
    primary: {
      button: styles.primaryBtn,
      text: styles.primaryText,
    },
    danger: {
      button: styles.dangerBtn,
      text: styles.dangerText,
    },
    success: {
      button: styles.successBtn,
      text: styles.successText,
    },
    secondary: {
      button: styles.secondaryBtn,
      text: styles.secondaryText,
    },
    outline: {
      button: styles.outlineBtn,
      text: styles.outlineText,
    },
  };

  const sizeStyles = {
    sm: {
      button: styles.smButton,
      text: styles.smText,
    },
    md: {
      button: styles.mdButton,
      text: styles.mdText,
    },
    lg: {
      button: styles.lgButton,
      text: styles.lgText,
    },
  };

  const isDisabled = disabled || isLoading;

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      onPressIn={() => {
        scale.set(withSpring(PRESSED_SCALE, PRESS_SPRING));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, PRESS_SPRING));
      }}
      style={[
        styles.base,
        variantStyles[variant].button,
        sizeStyles[size].button,
        isDisabled && styles.disabledButton,
        style,
        pressStyle,
      ]}
      {...props}
    >
      <View style={styles.content}>
        {isLoading && (
          <Animated.View style={[styles.spinner, spinnerStyle]}>
            <Svg width={16} height={16} viewBox="0 0 16 16">
              <Circle
                cx="8"
                cy="8"
                r="6"
                stroke={
                  variant === 'outline' || variant === 'secondary'
                    ? '#374151'
                    : '#ffffff'
                }
                strokeWidth="2"
                fill="none"
                strokeDasharray="20"
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>
        )}
        <Text
          style={[
            variantStyles[variant].text,
            sizeStyles[size].text,
            isDisabled && styles.disabledText,
          ]}
        >
          {isLoading ? loadingText : children}
        </Text>
      </View>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  spinner: {
    marginRight: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  base: {
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Variants
  primaryBtn: {
    backgroundColor: '#2563eb',
  },
  primaryText: {
    color: '#fff',
    fontWeight: '600',
  },
  dangerBtn: {
    backgroundColor: '#dc2626',
  },
  dangerText: {
    color: '#fff',
    fontWeight: '600',
  },
  successBtn: {
    backgroundColor: '#16a34a',
  },
  successText: {
    color: '#fff',
    fontWeight: '600',
  },
  secondaryBtn: {
    backgroundColor: '#e5e7eb',
  },
  secondaryText: {
    color: '#111827',
    fontWeight: '600',
  },
  outlineBtn: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#d1d5db',
  },
  outlineText: {
    color: '#374151',
    fontWeight: '600',
  },
  // Sizes
  smButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  smText: {
    fontSize: 12,
  },
  mdButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  mdText: {
    fontSize: 14,
  },
  lgButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  lgText: {
    fontSize: 16,
  },
  // Disabled
  disabledButton: {
    opacity: 0.6,
  },
  disabledText: {
    opacity: 0.7,
  },
});

export default LoadingButton;
