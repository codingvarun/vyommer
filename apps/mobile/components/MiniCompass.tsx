import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Dimensions, Platform } from 'react-native';
import * as Location from 'expo-location';
import { Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_W } = Dimensions.get('window');
const DIAL_SIZE = SCREEN_W * 0.72;
const DIAL_R = DIAL_SIZE / 2;

const ALPHA = 0.15;
const DEADBAND = 1.5;

function getDirection(deg: number) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

export function MiniCompass() {
    const [heading, setHeading] = useState(0);
    const [expanded, setExpanded] = useState(false);
    const smoothed = useRef(0);
    const lastEmitted = useRef(0);

    const updateHeading = useCallback((raw: number) => {
        let prev = smoothed.current;
        let delta = raw - prev;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        let newSmoothed = prev + ALPHA * delta;
        newSmoothed = ((newSmoothed % 360) + 360) % 360;
        smoothed.current = newSmoothed;

        let emitDelta = Math.abs(newSmoothed - lastEmitted.current);
        if (emitDelta > 180) emitDelta = 360 - emitDelta;
        if (emitDelta >= DEADBAND) {
            lastEmitted.current = newSmoothed;
            setHeading(Math.round(newSmoothed));
        }
    }, []);

    useEffect(() => {
        let headingSub: Location.LocationSubscription | null = null;
        let magSub: any;
        let usingNativeHeading = false;

        const subscribe = async () => {
            try {
                if (Platform.OS !== 'web') {
                    const { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        headingSub = await Location.watchHeadingAsync((data) => {
                            usingNativeHeading = true;
                            const h = data.trueHeading >= 0 ? data.trueHeading : data.magHeading;
                            updateHeading(h);
                        });
                    }
                }
            } catch (e) {
                console.warn('MiniCompass: native heading unavailable', e);
            }
            try {
                const available = await Magnetometer.isAvailableAsync();
                if (available) {
                    Magnetometer.setUpdateInterval(200);
                    magSub = Magnetometer.addListener(data => {
                        if (usingNativeHeading) return;
                        let angle = Math.atan2(data.y, data.x) * (180 / Math.PI);
                        let bearing = (90 - angle + 360) % 360;
                        updateHeading(bearing);
                    });
                }
            } catch (e) {
                console.warn('MiniCompass: magnetometer unavailable', e);
            }
        };
        subscribe();
        return () => {
            if (headingSub) headingSub.remove();
            if (magSub) magSub.remove();
        };
    }, [updateHeading]);

    const dialRotStr = `${-heading}deg`;
    // The Ionicons compass-outline icon points up by default (North).
    // We want the arrow to always point "up" in the mini circle,
    // but the dial context should tell the user the direction.
    // Actually for the mini header we just show direction text, 
    // and a simple north-indicator needle that rotates.
    const needleRotStr = `${-heading}deg`;

    return (
        <>
            <TouchableOpacity style={styles.miniContainer} onPress={() => setExpanded(true)} activeOpacity={0.7}>
                <View style={styles.miniRing}>
                    {/* Simple needle: red line pointing to North */}
                    <View style={[styles.miniNeedle, { transform: [{ rotate: needleRotStr }] }]}>
                        <View style={styles.miniNeedleN} />
                        <View style={styles.miniNeedleS} />
                    </View>
                </View>
                <Text style={styles.miniText}>{getDirection(heading)}</Text>
            </TouchableOpacity>

            <Modal visible={expanded} transparent animationType="fade" onRequestClose={() => setExpanded(false)}>
                <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setExpanded(false)}>
                    <View style={styles.card} onStartShouldSetResponder={() => true}>
                        {/* Fixed north pointer triangle at top */}
                        <View style={styles.northPointer}>
                            <View style={styles.northTriangle} />
                        </View>

                        {/* Rotating compass dial */}
                        <View style={styles.dialContainer}>
                            <View style={[styles.dial, { transform: [{ rotate: dialRotStr }] }]}>
                                {/* Tick marks — positioned with trig, no transformOrigin */}
                                {Array.from({ length: 72 }, (_, i) => {
                                    const deg = i * 5;
                                    const isCardinal = deg % 90 === 0;
                                    const isIntercardinal = deg % 45 === 0 && !isCardinal;
                                    const isMajor = deg % 30 === 0;

                                    const tickH = isCardinal ? 18 : isIntercardinal ? 14 : isMajor ? 10 : 6;
                                    const tickW = isCardinal ? 2.5 : isMajor ? 1.5 : 0.8;
                                    const tickColor = deg === 0 ? '#EF4444'
                                        : isCardinal ? '#fff'
                                        : isIntercardinal ? 'rgba(255,255,255,0.7)'
                                        : isMajor ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.18)';

                                    // Place tick center at radius from dial center
                                    const rad = (deg - 90) * Math.PI / 180;
                                    const tickCenterR = DIAL_R - 4 - tickH / 2; // inset from edge
                                    const cx = DIAL_R + Math.cos(rad) * tickCenterR - tickW / 2;
                                    const cy = DIAL_R + Math.sin(rad) * tickCenterR - tickH / 2;

                                    return (
                                        <View
                                            key={deg}
                                            style={{
                                                position: 'absolute',
                                                width: tickW,
                                                height: tickH,
                                                backgroundColor: tickColor,
                                                borderRadius: 1,
                                                left: cx,
                                                top: cy,
                                                transform: [{ rotate: `${deg}deg` }],
                                            }}
                                        />
                                    );
                                })}

                                {/* Cardinal labels: N E S W */}
                                {([
                                    { label: 'N', deg: 0, color: '#EF4444', size: 20 },
                                    { label: 'E', deg: 90, color: '#fff', size: 18 },
                                    { label: 'S', deg: 180, color: '#fff', size: 18 },
                                    { label: 'W', deg: 270, color: '#fff', size: 18 },
                                ] as const).map(c => {
                                    const rad = (c.deg - 90) * Math.PI / 180;
                                    const r = DIAL_R - 44;
                                    return (
                                        <Text key={c.label} style={{
                                            position: 'absolute',
                                            left: DIAL_R + Math.cos(rad) * r - 12,
                                            top: DIAL_R + Math.sin(rad) * r - 12,
                                            width: 24,
                                            textAlign: 'center',
                                            lineHeight: 24,
                                            color: c.color,
                                            fontSize: c.size,
                                            fontWeight: '800',
                                        }}>
                                            {c.label}
                                        </Text>
                                    );
                                })}

                                {/* Intercardinal labels */}
                                {([
                                    { label: 'NE', deg: 45 },
                                    { label: 'SE', deg: 135 },
                                    { label: 'SW', deg: 225 },
                                    { label: 'NW', deg: 315 },
                                ] as const).map(c => {
                                    const rad = (c.deg - 90) * Math.PI / 180;
                                    const r = DIAL_R - 44;
                                    return (
                                        <Text key={c.label} style={{
                                            position: 'absolute',
                                            left: DIAL_R + Math.cos(rad) * r - 12,
                                            top: DIAL_R + Math.sin(rad) * r - 9,
                                            width: 24,
                                            textAlign: 'center',
                                            color: 'rgba(255,255,255,0.45)',
                                            fontSize: 11,
                                            fontWeight: '600',
                                        }}>
                                            {c.label}
                                        </Text>
                                    );
                                })}

                                {/* Degree numbers at 30° intervals (non-cardinal, non-intercardinal) */}
                                {[30, 60, 120, 150, 210, 240, 300, 330].map(deg => {
                                    const rad = (deg - 90) * Math.PI / 180;
                                    const r = DIAL_R - 44;
                                    return (
                                        <Text key={deg} style={{
                                            position: 'absolute',
                                            left: DIAL_R + Math.cos(rad) * r - 16,
                                            top: DIAL_R + Math.sin(rad) * r - 8,
                                            width: 32,
                                            textAlign: 'center',
                                            color: 'rgba(255,255,255,0.28)',
                                            fontSize: 10,
                                            fontWeight: '500',
                                        }}>
                                            {deg}°
                                        </Text>
                                    );
                                })}
                            </View>

                            {/* Fixed center crosshair */}
                            <View style={styles.centerCross}>
                                <View style={styles.crossH} />
                                <View style={styles.crossV} />
                                <View style={styles.centerDot} />
                            </View>
                        </View>

                        {/* Readout */}
                        <View style={styles.readout}>
                            <Text style={styles.readoutDeg}>{heading}°</Text>
                            <Text style={styles.readoutDir}>{getDirection(heading)}</Text>
                        </View>
                        <Text style={styles.hint}>Tap outside to close</Text>
                    </View>
                </TouchableOpacity>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    miniContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        marginRight: 15,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    miniRing: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 6,
    },
    miniNeedle: {
        width: 2,
        height: 14,
        alignItems: 'center',
    },
    miniNeedleN: {
        width: 2,
        height: 7,
        backgroundColor: '#EF4444',
        borderTopLeftRadius: 2,
        borderTopRightRadius: 2,
    },
    miniNeedleS: {
        width: 2,
        height: 7,
        backgroundColor: 'rgba(255,255,255,0.35)',
        borderBottomLeftRadius: 2,
        borderBottomRightRadius: 2,
    },
    miniText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
        width: 20,
        textAlign: 'center',
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.88)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        alignItems: 'center',
        paddingBottom: 30,
    },
    northPointer: {
        alignItems: 'center',
        marginBottom: -1,
        zIndex: 10,
    },
    northTriangle: {
        width: 0,
        height: 0,
        borderLeftWidth: 10,
        borderRightWidth: 10,
        borderBottomWidth: 16,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: '#EF4444',
    },
    dialContainer: {
        width: DIAL_SIZE,
        height: DIAL_SIZE,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dial: {
        width: DIAL_SIZE,
        height: DIAL_SIZE,
        borderRadius: DIAL_R,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.15)',
        backgroundColor: 'rgba(10,15,30,0.95)',
    },
    centerCross: {
        position: 'absolute',
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    crossH: {
        position: 'absolute',
        width: 30,
        height: 1,
        backgroundColor: 'rgba(0,210,255,0.5)',
    },
    crossV: {
        position: 'absolute',
        width: 1,
        height: 30,
        backgroundColor: 'rgba(0,210,255,0.5)',
    },
    centerDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#00d2ff',
    },
    readout: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginTop: 20,
        gap: 10,
    },
    readoutDeg: {
        color: '#fff',
        fontSize: 42,
        fontWeight: '200',
        fontVariant: ['tabular-nums'],
        letterSpacing: 2,
    },
    readoutDir: {
        color: '#00d2ff',
        fontSize: 24,
        fontWeight: '700',
        letterSpacing: 2,
    },
    hint: {
        color: 'rgba(255,255,255,0.3)',
        fontSize: 12,
        marginTop: 16,
    },
});
