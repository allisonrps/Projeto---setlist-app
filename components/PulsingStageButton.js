import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  Animated,
  StyleSheet,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';

export default function PulsingStageButton({
  onPress,
  label,
  size = 'medium',
  variant = 'button', // 'button' | 'icon'
  iconName = 'play',
  color,
  style,
  textStyle,
}) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const btnColor = color || colors.primary || '#0ea5e9';
  const secondaryAccent =
    colors.secondary && colors.secondary.toLowerCase() !== btnColor.toLowerCase()
      ? colors.secondary
      : '#a855f7';

  // Continuous shimmering sweep ("degradê cintilante") across the button
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  // Smooth luminous halo glow around the button
  const glowAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    shimmerAnim.setValue(0);
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1550,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(550),
      ])
    );

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.95,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.4,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    shimmerLoop.start();
    glowLoop.start();

    return () => {
      shimmerLoop.stop();
      glowLoop.stop();
    };
  }, []);

  if (variant === 'icon') {
    const iconShimmerX = shimmerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-46, 54],
    });

    return (
      <View style={[{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }, style]}>
        {/* Luminous outer glow ring */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: 42,
            height: 42,
            borderRadius: 21,
            borderWidth: 1.8,
            borderColor: '#ffffff',
            backgroundColor: btnColor + '38',
            opacity: glowAnim,
          }}
        />

        <Pressable
          onPress={onPress}
          hitSlop={6}
          style={({ pressed }) => [
            {
              width: 38,
              height: 38,
              borderRadius: 19,
              overflow: 'hidden',
              transform: [{ scale: pressed ? 0.91 : 1 }],
              elevation: 6,
              shadowColor: btnColor,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.65,
              shadowRadius: 7,
            },
          ]}
        >
          <LinearGradient
            colors={[btnColor, secondaryAccent, btnColor]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconGradientFill}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.shimmerBandIcon,
                {
                  transform: [{ translateX: iconShimmerX }, { rotate: '22deg' }],
                },
              ]}
            >
              <LinearGradient
                colors={[
                  'rgba(255,255,255,0)',
                  'rgba(255,255,255,0.52)',
                  'rgba(255,255,255,0)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <Ionicons name={iconName === 'mic' ? 'mic' : 'play'} size={19} color="#ffffff" />
          </LinearGradient>
        </Pressable>
      </View>
    );
  }

  const buttonLabel = label || t('startStageBtn');
  const iconSize = size === 'small' ? 14 : size === 'large' ? 20 : 16;
  const paddingVertical = size === 'small' ? 7 : size === 'large' ? 14 : 10;
  const paddingHorizontal = size === 'small' ? 14 : size === 'large' ? 26 : 18;
  const fontSize = size === 'small' ? 11.5 : size === 'large' ? 15 : 13;

  const pillShimmerX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-95, 165],
  });

  return (
    <View style={[styles.outerWrapper, style]}>
      {/* Uniform glowing outer aura around the entire pill (no faint dot on top) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowHaloPill,
          {
            backgroundColor: btnColor + '36',
            borderColor: secondaryAccent + 'CC',
            opacity: glowAnim,
          },
        ]}
      />

      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.buttonPressable,
          {
            transform: [{ scale: pressed ? 0.95 : 1 }],
            shadowColor: btnColor,
          },
        ]}
      >
        <LinearGradient
          colors={[btnColor, secondaryAccent, btnColor]}
          locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.buttonGradient,
            {
              paddingVertical,
              paddingHorizontal,
            },
          ]}
        >
          {/* Shimmering diagonal light sheen ("degradê cintilante") */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shimmerBandPill,
              {
                transform: [{ translateX: pillShimmerX }, { rotate: '22deg' }],
              },
            ]}
          >
            <LinearGradient
              colors={[
                'rgba(255,255,255,0)',
                'rgba(255,255,255,0.48)',
                'rgba(255,255,255,0)',
              ]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          <Ionicons
            name={iconName === 'mic' ? 'mic' : 'play'}
            size={iconSize}
            color="#ffffff"
            style={styles.buttonIcon}
          />
          <Text style={[styles.buttonText, { fontSize }, textStyle]} numberOfLines={1}>
            {buttonLabel}
          </Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  glowHaloPill: {
    position: 'absolute',
    top: -2.5,
    bottom: -2.5,
    left: -2.5,
    right: -2.5,
    borderRadius: 26,
    borderWidth: 1.5,
  },
  buttonPressable: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.52)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 6,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    overflow: 'hidden',
  },
  iconGradientFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.48)',
    overflow: 'hidden',
  },
  shimmerBandPill: {
    position: 'absolute',
    top: -18,
    bottom: -18,
    width: 44,
  },
  shimmerBandIcon: {
    position: 'absolute',
    top: -14,
    bottom: -14,
    width: 24,
  },
  buttonIcon: {
    marginRight: 5,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '900',
    letterSpacing: 0.8,
    includeFontPadding: false,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0,0,0,0.32)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
