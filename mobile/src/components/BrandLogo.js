import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { COLORS } from '../theme';

export function BrandLogo({ size = 34, showWordmark = true }) {
  return (
    <View style={styles.wrap}>
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Rect width="64" height="64" rx="16" fill="#F97316" />
        <Path d="M14 31.5L32 16L50 31.5" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <Path
          d="M21 29.5V46C21 47.6569 22.3431 49 24 49H40C41.6569 49 43 47.6569 43 46V29.5"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path d="M28 49V39C28 37.3431 29.3431 36 31 36H33C34.6569 36 36 37.3431 36 39V49" fill="#FFFFFF" />
        <Circle cx="44" cy="20" r="4" fill="#FFF7ED" />
      </Svg>
      {showWordmark && (
        <Text style={styles.wordmark}>
          RENT<Text style={{ color: COLORS.brand }}>PRO</Text>
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordmark: { fontSize: 20, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.5 },
});
