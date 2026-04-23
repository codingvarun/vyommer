import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { GlassBlock } from './GlassBlock';

export function SpaceTrivia({ text }: { text: string }) {
  return (
    <GlassBlock style={styles.container}>
      <Text style={styles.title}>Daily Space Trivia</Text>
      <Text style={styles.body}>{text}</Text>
    </GlassBlock>
  );
}

const styles = StyleSheet.create({
  container: {
    borderColor: 'rgba(0, 255, 200, 0.2)',
    backgroundColor: 'rgba(10, 25, 40, 0.6)',
  },
  title: {
    fontSize: 12,
    textTransform: 'uppercase',
    color: '#00ffcc',
    letterSpacing: 2,
    marginBottom: 8,
  },
  body: {
    fontSize: 16,
    color: '#e0e0ee',
    lineHeight: 22,
    fontStyle: 'italic',
  }
});
