import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, Platform } from 'react-native';
import { Magnetometer, MagnetometerMeasurement, Accelerometer, AccelerometerMeasurement } from 'expo-sensors';
import * as Location from 'expo-location';
import { FontAwesome } from '@expo/vector-icons';

export interface CompassTarget {
    id: string;
    name: string;
    type: string;
    targetAzimuth: number;
    targetAltitude?: number;
    distanceText?: string;
}

interface CompassGuideProps {
    visible: boolean;
    onClose: () => void;
    target: CompassTarget | null;
}

export function CompassGuide({ visible, onClose, target }: CompassGuideProps) {
    const [heading, setHeading] = useState(0);
    const [pitch, setPitch] = useState(0);

    useEffect(() => {
        if (!visible) return;
        
        let headingSub: Location.LocationSubscription | null = null;
        let magSub: any;
        let accSub: any;
        let useFallback = true;
        
        const subscribe = async () => {
            try {
                if (Platform.OS !== 'web') {
                    const { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        headingSub = await Location.watchHeadingAsync((data) => {
                            useFallback = false;
                            setHeading(Math.round(data.trueHeading >= 0 ? data.trueHeading : data.magHeading));
                        });
                    }
                }
            } catch (e) {
                console.warn("Location heading error:", e);
            }

            try {
                Magnetometer.setUpdateInterval(100);
                magSub = Magnetometer.addListener((data: MagnetometerMeasurement) => {
                    if (!useFallback) return;
                    let angle = Math.atan2(data.y, data.x) * (180 / Math.PI);
                    angle = angle >= 0 ? angle : angle + 360;
                    setHeading(Math.round(angle));
                });
            } catch (e) {
                console.warn("Magnetometer error:", e);
            }

            try {
                Accelerometer.setUpdateInterval(100);
                accSub = Accelerometer.addListener((data: AccelerometerMeasurement) => {
                    const p = Math.atan2(data.y, data.z) * (180 / Math.PI);
                    setPitch(Math.round(p));
                });
            } catch (e) {
                console.warn("Accelerometer error:", e);
            }
        };
        
        subscribe();
        return () => {
            if (headingSub) headingSub.remove();
            if (magSub) magSub.remove();
            if (accSub) accSub.remove();
        };
    }, [visible]);

    // Slide up animation logic
    const slideAnim = useRef(new Animated.Value(Dimensions.get('window').height)).current;
    
    useEffect(() => {
        if (visible) {
            Animated.spring(slideAnim, {
                toValue: 0,
                useNativeDriver: true,
                speed: 14,
                bounciness: 4
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: Dimensions.get('window').height,
                duration: 200,
                useNativeDriver: true
            }).start();
        }
    }, [visible]);

    if (!visible || !target) return null;

    let deltaAzimuth = target.targetAzimuth - heading;
    if (deltaAzimuth < -180) deltaAzimuth += 360;
    if (deltaAzimuth > 180) deltaAzimuth -= 360;

    const targetAlt = target.targetAltitude ?? 0;
    let deltaAltitude = targetAlt - pitch;

    // Check locking
    const isLockedAzimuth = Math.abs(deltaAzimuth) < 5;
    const isLockedAltitude = Math.abs(deltaAltitude) < 5;
    const isFullyLocked = isLockedAzimuth && (target.targetAltitude === undefined || isLockedAltitude);

    const getAzimuthHint = () => {
        if (isLockedAzimuth) return "On Target";
        return deltaAzimuth > 0 ? `Turn Right ${Math.abs(Math.round(deltaAzimuth))}°` : `Turn Left ${Math.abs(Math.round(deltaAzimuth))}°`;
    };

    const getAltitudeHint = () => {
        if (target?.targetAltitude === undefined) return "";
        if (isLockedAltitude) return "Level Good";
        return deltaAltitude > 0 ? `Tilt UP ${Math.abs(Math.round(deltaAltitude))}°` : `Tilt DOWN ${Math.abs(Math.round(deltaAltitude))}°`;
    };

    // We render always but translate it off-screen when not visible
    return (
        <Animated.View style={[
            StyleSheet.absoluteFill, 
            { zIndex: 9999, elevation: 9999, transform: [{ translateY: slideAnim }] }
        ]} pointerEvents={visible ? 'auto' : 'none'}>
            <View style={styles.overlay}>
                <View style={styles.hudContainer}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.targetName}>{target?.name}</Text>
                            <Text style={styles.targetType}>{target?.type}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <FontAwesome name="times" size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>

                    {/* Central Reticle */}
                    <View style={styles.reticleContainer}>
                        <View style={[styles.reticleOuter, isFullyLocked && styles.reticleOuterLocked]}>
                            <View style={[styles.reticleInner, isFullyLocked && styles.reticleInnerLocked]}>
                                {isFullyLocked && <FontAwesome name="check" size={32} color="#00ffcc" />}
                            </View>
                        </View>
                        {/* Directional Arrows */}
                        {!isLockedAzimuth && (
                            <FontAwesome 
                                name={deltaAzimuth > 0 ? "chevron-right" : "chevron-left"} 
                                size={40} 
                                color="rgba(255,255,255,0.5)" 
                                style={[styles.arrow, deltaAzimuth > 0 ? styles.arrowRight : styles.arrowLeft]}
                            />
                        )}
                        {target?.targetAltitude !== undefined && !isLockedAltitude && (
                            <FontAwesome 
                                name={deltaAltitude > 0 ? "chevron-up" : "chevron-down"} 
                                size={40} 
                                color="rgba(255,255,255,0.5)" 
                                style={[styles.arrow, deltaAltitude > 0 ? styles.arrowUp : styles.arrowDown]}
                            />
                        )}
                    </View>

                    {/* Telemetry Footer */}
                    <View style={styles.telemetryContainer}>
                        <View style={styles.telemetryBox}>
                            <Text style={styles.telLabel}>HEADING</Text>
                            <Text style={[styles.telValue, isLockedAzimuth && styles.lockedText]}>
                                {heading}°
                            </Text>
                            <Text style={styles.telHint}>{getAzimuthHint()}</Text>
                        </View>
                        <View style={styles.telemetryBox}>
                            <Text style={styles.telLabel}>PITCH</Text>
                            <Text style={[styles.telValue, isLockedAltitude && styles.lockedText]}>
                                {pitch}°
                            </Text>
                            <Text style={styles.telHint}>{getAltitudeHint()}</Text>
                        </View>
                    </View>
                    
                    {target?.distanceText && (
                        <Text style={styles.distanceText}>{target.distanceText}</Text>
                    )}
                </View>
            </View>
        </Animated.View>
    );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center' },
    hudContainer: { flex: 1, padding: 30, paddingTop: 60, paddingBottom: 60, justifyContent: 'space-between' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    targetName: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: 1 },
    targetType: { fontSize: 16, color: '#00d2ff', fontWeight: '600', marginTop: 4 },
    closeBtn: { padding: 10 },
    
    reticleContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', position: 'relative' },
    reticleOuter: { width: width * 0.7, height: width * 0.7, borderRadius: width * 0.35, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
    reticleInner: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', justifyContent: 'center', alignItems: 'center' },
    reticleOuterLocked: { borderColor: 'rgba(0,255,204,0.4)', backgroundColor: 'rgba(0,255,204,0.05)' },
    reticleInnerLocked: { borderColor: '#00ffcc', backgroundColor: 'rgba(0,255,204,0.2)' },
    
    arrow: { position: 'absolute' },
    arrowLeft: { left: 20 },
    arrowRight: { right: 20 },
    arrowUp: { top: 40 },
    arrowDown: { bottom: 40 },

    telemetryContainer: { flexDirection: 'row', justifyContent: 'space-between' },
    telemetryBox: { flex: 1, alignItems: 'center' },
    telLabel: { fontSize: 12, color: '#888', fontWeight: 'bold', letterSpacing: 2, marginBottom: 8 },
    telValue: { fontSize: 36, color: '#fff', fontWeight: '300', fontVariant: ['tabular-nums'] },
    lockedText: { color: '#00ffcc', fontWeight: '700' },
    telHint: { fontSize: 14, color: '#aaa', marginTop: 8, fontWeight: '500' },
    distanceText: { textAlign: 'center', color: '#aaaaaa', fontSize: 16, marginTop: 20 }
});
