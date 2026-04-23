import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AQISummary } from 'shared-types';

interface AQIBadgeProps {
    aqi: AQISummary;
    compact?: boolean;
}

export function AQIBadge({ aqi, compact = false }: AQIBadgeProps) {
    if (compact) {
        return (
            <View style={styles.compactContainer}>
                <View style={[styles.dot, { backgroundColor: aqi.aqi_color }]} />
                <Text style={styles.compactValue}>AQI {aqi.aqi_value}</Text>
                <Text style={styles.compactCategory}>{aqi.aqi_category}</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { borderColor: aqi.aqi_color + '40' }]}>
            <View style={styles.header}>
                <View style={[styles.dot, { backgroundColor: aqi.aqi_color }]} />
                <Text style={styles.label}>AIR QUALITY</Text>
            </View>
            <View style={styles.valueRow}>
                <Text style={[styles.aqiValue, { color: aqi.aqi_color }]}>{aqi.aqi_value}</Text>
                <Text style={styles.category}>{aqi.aqi_category}</Text>
            </View>
            {(aqi.pm25 !== null || aqi.pm10 !== null) && (
                <View style={styles.particulates}>
                    {aqi.pm25 !== null && (
                        <Text style={styles.particulate}>PM2.5: {aqi.pm25?.toFixed(1)} µg/m³</Text>
                    )}
                    {aqi.pm10 !== null && (
                        <Text style={styles.particulate}>PM10: {aqi.pm10?.toFixed(1)} µg/m³</Text>
                    )}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'rgba(10, 10, 25, 0.5)',
        borderRadius: 16,
        padding: 16,
        marginVertical: 8,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
    label: { fontSize: 11, color: '#8888aa', letterSpacing: 2, textTransform: 'uppercase' },
    valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
    aqiValue: { fontSize: 36, fontWeight: '800' },
    category: { fontSize: 16, color: '#cccccc', flex: 1 },
    particulates: { flexDirection: 'row', gap: 16, marginTop: 10 },
    particulate: { fontSize: 13, color: '#777799' },
    // Compact variant
    compactContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
    compactValue: { fontSize: 14, color: '#ffffff', fontWeight: '700' },
    compactCategory: { fontSize: 13, color: '#aaaaaa' },
});
