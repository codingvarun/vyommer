import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { Line, Circle } from 'react-native-svg';

interface Point { x: number; y: number; }
interface Edge { from: number; to: number; }

export const CONSTELLATION_DATA: Record<string, { points: Point[], edges: Edge[] }> = {
    'ursa_major': {
        points: [
            { x: 0.1, y: 0.8 }, { x: 0.3, y: 0.6 }, { x: 0.45, y: 0.5 }, { x: 0.6, y: 0.55 },
            { x: 0.65, y: 0.3 }, { x: 0.9, y: 0.25 }, { x: 0.85, y: 0.6 }
        ],
        edges: [
            { from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 },
            { from: 3, to: 4 }, { from: 4, to: 5 }, { from: 5, to: 6 }, { from: 6, to: 3 }
        ]
    },
    'cassiopeia': {
        points: [
            { x: 0.1, y: 0.3 }, { x: 0.3, y: 0.7 }, { x: 0.5, y: 0.4 },
            { x: 0.7, y: 0.8 }, { x: 0.9, y: 0.2 }
        ],
        edges: [
            { from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }
        ]
    },
    'orion': {
        points: [
            { x: 0.2, y: 0.1 }, { x: 0.8, y: 0.15 }, // Shoulders
            { x: 0.35, y: 0.5 }, { x: 0.5, y: 0.48 }, { x: 0.65, y: 0.45 }, // Belt
            { x: 0.25, y: 0.9 }, { x: 0.75, y: 0.85 }, // Feet
            { x: 0.5, y: 0.7 } // Sword
        ],
        edges: [
            { from: 0, to: 2 }, { from: 1, to: 4 }, { from: 2, to: 3 }, { from: 3, to: 4 },
            { from: 2, to: 5 }, { from: 4, to: 6 }, { from: 3, to: 7 }
        ]
    },
    'scorpius': {
        points: [
            { x: 0.8, y: 0.1 }, { x: 0.6, y: 0.15 }, { x: 0.7, y: 0.3 }, // Claws/Head
            { x: 0.5, y: 0.4 }, { x: 0.4, y: 0.55 }, { x: 0.35, y: 0.7 }, // Body
            { x: 0.4, y: 0.85 }, { x: 0.6, y: 0.9 }, { x: 0.75, y: 0.8 }, { x: 0.8, y: 0.65 } // Tail/Stinger
        ],
        edges: [
            { from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 },
            { from: 3, to: 4 }, { from: 4, to: 5 }, { from: 5, to: 6 },
            { from: 6, to: 7 }, { from: 7, to: 8 }, { from: 8, to: 9 }
        ]
    }
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedLine = Animated.createAnimatedComponent(Line);

export function ConstellationSVG({ name, width = 100, height = 100 }: { name: string, width?: number, height?: number }) {
    const data = CONSTELLATION_DATA[name.toLowerCase().replace(' ', '_')];
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
        }).start();
    }, []);

    if (!data) return null;

    return (
        <View style={{ width, height, backgroundColor: '#050510', borderRadius: 12, overflow: 'hidden' }}>
            {/* Starry Background Base */}
            <View style={styles.starryBg}>
                {[...Array(20)].map((_, i) => (
                    <View key={i} style={[styles.randomStar, {
                        left: `${Math.random() * 100}%`,
                        top: `${Math.random() * 100}%`,
                        opacity: Math.random() * 0.5 + 0.1
                    }]} />
                ))}
            </View>
            
            <Svg width="100%" height="100%">
                {/* Draw Edges */}
                {data.edges.map((edge, i) => {
                    const p1 = data.points[edge.from];
                    const p2 = data.points[edge.to];
                    return (
                        <AnimatedLine
                            key={`edge-${i}`}
                            x1={p1.x * width}
                            y1={p1.y * height}
                            x2={p2.x * width}
                            y2={p2.y * height}
                            stroke="rgba(0, 210, 255, 0.4)"
                            strokeWidth="2"
                            opacity={fadeAnim}
                        />
                    );
                })}
                {/* Draw Vertices (Stars) */}
                {data.points.map((p, i) => (
                    <AnimatedCircle
                        key={`star-${i}`}
                        cx={p.x * width}
                        cy={p.y * height}
                        r="3"
                        fill="#ffffff"
                        opacity={fadeAnim}
                    />
                ))}
            </Svg>
        </View>
    );
}

const styles = StyleSheet.create({
    starryBg: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#020205',
    },
    randomStar: {
        position: 'absolute',
        width: 1.5,
        height: 1.5,
        backgroundColor: '#fff',
        borderRadius: 1,
    }
});
