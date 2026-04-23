import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export function MetricGridCard({ title, icon, children }: { title: string, icon: string, children: React.ReactNode }) {
    return (
        <View style={styles.gridCard}>
            <View style={styles.cardHeader}>
                <FontAwesome name={icon as any} size={12} color="rgba(255,255,255,0.7)" />
                <Text style={styles.cardTitle}>{title}</Text>
            </View>
            <View style={styles.cardContent}>
                {children}
            </View>
        </View>
    );
}

export function ProgressBar({ progress, colors, height = 8 }: { progress: number, colors: string[], height?: number }) {
    return (
        <View style={[styles.progressTrack, { height }]}>
            <LinearGradient
                colors={colors as [string, string]}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, progress * 100))}%` }]}
            />
        </View>
    );
}

export function UVIndexCard({ uvIndex }: { uvIndex: number }) {
    let uvText = 'Low right now';
    if (uvIndex > 2) uvText = 'Moderate right now';
    if (uvIndex > 5) uvText = 'High right now';
    if (uvIndex > 7) uvText = 'Very High right now';

    return (
        <MetricGridCard title="UV index" icon="sun-o">
            <Text style={styles.cardSubtitle}>{uvText}</Text>
            <View style={styles.cardBottom}>
                <Text style={styles.cardValue}>{uvIndex}</Text>
                <ProgressBar progress={uvIndex / 11} colors={['#a8ff78', '#78ffd6', '#fdbb2d', '#b21f1f', '#1a2a6c']} />
            </View>
        </MetricGridCard>
    );
}

export function HumidityCard({ humidity }: { humidity: number }) {
    return (
        <MetricGridCard title="Humidity" icon="tint">
            <Text style={styles.cardSubtitle}>The dew point is feeling comfortable.</Text>
            <View style={styles.cardBottom}>
                <Text style={styles.cardValue}>{humidity}%</Text>
                <ProgressBar progress={humidity / 100} colors={['#3A82EE', '#7DC0FF']} />
            </View>
        </MetricGridCard>
    );
}

export function WindCard({ speed, direction }: { speed: number, direction: number }) {
    // A simple circle for wind
    return (
        <MetricGridCard title="Wind" icon="flag">
            <Text style={styles.cardSubtitle}>It's breezy.</Text>
            <View style={[styles.cardBottom, { alignItems: 'center' }]}>
                <View style={styles.compassCircle}>
                    <View style={[styles.compassArrow, { transform: [{ rotate: `${direction}deg` }] }]} />
                    <View style={styles.compassCenter}>
                        <Text style={styles.compassSpeed}>{Math.round(speed)}</Text>
                        <Text style={styles.compassUnit}>km/h</Text>
                    </View>
                </View>
            </View>
        </MetricGridCard>
    );
}

export function PressureCard({ pressure }: { pressure: number }) {
    return (
        <MetricGridCard title="Pressure" icon="tachometer">
            <Text style={styles.cardSubtitle}>Standard pressure</Text>
            <View style={styles.cardBottom}>
                <Text style={styles.cardValue}>{Math.round(pressure)} <Text style={{fontSize: 16}}>mb</Text></Text>
            </View>
        </MetricGridCard>
    );
}

export function DewPointCard({ temp }: { temp: number }) {
    return (
        <MetricGridCard title="Dew point" icon="tint">
            <Text style={styles.cardSubtitle}>Humid</Text>
            <View style={styles.cardBottom}>
                <Text style={styles.cardValue}>{Math.round(temp)}°</Text>
            </View>
        </MetricGridCard>
    );
}

export function VisibilityCard({ visibilityKm }: { visibilityKm: number }) {
    return (
        <MetricGridCard title="Visibility" icon="eye">
            <Text style={styles.cardSubtitle}>Clear</Text>
            <View style={styles.cardBottom}>
                <Text style={styles.cardValue}>{visibilityKm.toFixed(1)} <Text style={{fontSize: 16}}>km</Text></Text>
            </View>
        </MetricGridCard>
    );
}

const styles = StyleSheet.create({
    gridCard: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 16,
        padding: 14,
        margin: 4,
        minHeight: 160,
        justifyContent: 'space-between',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    cardTitle: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 12,
        fontWeight: '600',
    },
    cardSubtitle: {
        color: '#fff',
        fontSize: 13,
        lineHeight: 18,
    },
    cardContent: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    cardBottom: {
        gap: 12,
        marginTop: 10,
    },
    cardValue: {
        color: '#fff',
        fontSize: 32,
        fontWeight: '500',
    },
    progressTrack: {
        width: '100%',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 10,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 10,
    },
    compassCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    compassCenter: {
        alignItems: 'center',
    },
    compassSpeed: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '700',
    },
    compassUnit: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 12,
    },
    compassArrow: {
        position: 'absolute',
        top: 4,
        width: 0,
        height: 0,
        borderLeftWidth: 6,
        borderRightWidth: 6,
        borderBottomWidth: 10,
        borderStyle: 'solid',
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: '#ff3b30',
        transformOrigin: '50% 46px' as any,
    }
});
