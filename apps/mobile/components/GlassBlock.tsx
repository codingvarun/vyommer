import React, { ReactNode } from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';

interface GlassBlockProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GlassBlock({ children, style }: GlassBlockProps) {
  // Expo 50+ usually supports expo-blur for actual visual blurs.
  // For standard compatibility without adding expo-blur immediately, 
  // we simulate a premium deep-space glass surface using layered translucency.
  return (
    <View style={[styles.container, style]}>
      <View style={styles.glassLayer} />
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    marginVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  glassLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(25, 25, 40, 0.6)', // Deep space indigo alpha
  },
  content: {
    padding: 20,
    position: 'relative',
    zIndex: 1,
  }
});
