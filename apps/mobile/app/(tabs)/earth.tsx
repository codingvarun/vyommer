import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocation } from '../../contexts/LocationContext';
import { fetchEarthData, fetchDashboardData } from '../../services/api';
import { EarthSciencePayload } from 'shared-types';
import { CompassGuide, CompassTarget } from '../../components/CompassGuide';
import { Colors, getAQIColor, getMagColor, timeSince, getBearing } from '../../constants/DesignSystem';

const { width } = Dimensions.get('window');
const C = Colors.earth;

function GlassCard({ children, style, infoTitle, infoText }: { children: React.ReactNode; style?: any; infoTitle?: string; infoText?: string }) {
    const [showInfo, setShowInfo] = useState(false);
    return (
        <View style={[styles.glassCard, style]}>
            {!showInfo ? (
                <>
                    {children}
                    {infoText && (
                        <TouchableOpacity 
                            style={{ position: 'absolute', top: 12, right: 12, zIndex: 10, padding: 4 }} 
                            onPress={(e) => { e.stopPropagation(); setShowInfo(true); }}
                        >
                            <Ionicons name="information-circle-outline" size={18} color={C.textMuted} />
                        </TouchableOpacity>
                    )}
                </>
            ) : (
                <TouchableOpacity 
                    style={{ flex: 1, justifyContent: 'center', minHeight: 80 }} 
                    activeOpacity={0.8}
                    onPress={(e) => { e.stopPropagation(); setShowInfo(false); }}
                >
                    <Text style={{ color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 8 }}>{infoTitle}</Text>
                    <Text style={{ color: C.textMuted, fontSize: 13, lineHeight: 18 }}>{infoText}</Text>
                    <View style={{ marginTop: 12 }}>
                        <Text style={{ color: C.accent, fontSize: 12, fontWeight: '700' }}>Tap to return</Text>
                    </View>
                </TouchableOpacity>
            )}
        </View>
    );
}

function MetricRow({ icon, label, value, valueColor, sub }: { icon: string; label: string; value: string; valueColor?: string; sub?: string }) {
    return (
        <View style={styles.metricRow}>
            <View style={styles.metricLeft}>
                <MaterialCommunityIcons name={icon as any} size={16} color={C.textMuted} />
                <Text style={styles.metricLabel}>{label}</Text>
            </View>
            <View style={styles.metricRight}>
                <Text style={[styles.metricValue, valueColor ? { color: valueColor } : {}]}>{value}</Text>
                {sub && <Text style={styles.metricSub}>{sub}</Text>}
            </View>
        </View>
    );
}

export default function EarthScreen() {
    const { location, loading, city } = useLocation();
    const [data, setData] = useState<EarthSciencePayload | null>(null);
    const [fetching, setFetching] = useState(false);
    const [compassTarget, setCompassTarget] = useState<CompassTarget | null>(null);
    const [aqiExpanded, setAqiExpanded] = useState(false);
    const [alertsExpanded, setAlertsExpanded] = useState(false);

    useEffect(() => {
        if (!location) return;
        setFetching(true);
        Promise.all([
            fetchEarthData(location.latitude, location.longitude),
            fetchDashboardData(location.latitude, location.longitude)
        ]).then(([earthData, dashData]) => {
            if (earthData && dashData && dashData.weather && dashData.weather.daily.length > 0) {
                if (earthData.uv_index == null) {
                    const uv = dashData.weather.daily[0].uv_index_max;
                    earthData.uv_index = uv;
                    earthData.uv_category = uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very High' : 'Extreme';
                }
            }
            setData(earthData);
        }).finally(() => setFetching(false));
    }, [location]);

    if (loading || !location) {
        return (
            <View style={[styles.container, styles.center]}>
                <LinearGradient colors={C.gradient} style={StyleSheet.absoluteFillObject} />
                <MaterialCommunityIcons name="satellite-uplink" size={40} color={C.accent} />
                <Text style={styles.loadingText}>Acquiring GPS Signal...</Text>
            </View>
        );
    }

    if (fetching && !data) {
        return (
            <View style={[styles.container, styles.center]}>
                <LinearGradient colors={C.gradient} style={StyleSheet.absoluteFillObject} />
                <MaterialCommunityIcons name="earth" size={40} color={C.accent} />
                <Text style={styles.loadingText}>Loading Environmental Data...</Text>
            </View>
        );
    }

    const aqi = data?.aqi;
    const earthquakes = data?.earthquakes ?? [];
    const alerts = data?.global_alerts ?? [];
    const ocean = data?.ocean;

    const aqiColor = aqi ? getAQIColor(aqi.aqi_value) : '#ffffff';
    const aqiPercent = aqi ? Math.min(aqi.aqi_value / 300, 1) : 0;

    const nearestQuake = earthquakes.length > 0
        ? earthquakes.reduce((prev, curr) => prev.distance_km < curr.distance_km ? prev : curr)
        : null;
    const tsunamiQuakes = earthquakes.filter(q => q.tsunami);

    return (
        <View style={styles.container}>
            <LinearGradient colors={C.gradient} style={StyleSheet.absoluteFillObject} />

            {compassTarget && (
                <CompassGuide
                    target={compassTarget}
                    visible={true}
                    onClose={() => setCompassTarget(null)}
                />
            )}

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <MaterialCommunityIcons name="earth" size={20} color={C.accent} />
                        <Text style={styles.headerTitle}>Biosphere</Text>
                    </View>
                    <Text style={styles.headerSub}>{city || 'Detecting location...'}</Text>
                </View>

                {/* GDACS Global Alerts - high impact */}
                {alerts.length > 0 && (
                    <GlassCard 
                        style={{ marginBottom: 12, borderColor: alerts.some(a => a.severity === 'Extreme') ? '#EF444460' : '#F59E0B60' }}
                        infoTitle="GDACS Alerts"
                        infoText="Global Disaster Alert and Coordination System provides near real-time alerts about natural disasters worldwide to assist in humanitarian coordination."
                    >
                        <TouchableOpacity onPress={() => setAlertsExpanded(!alertsExpanded)} activeOpacity={0.85}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                <Text style={styles.sectionLabel}>🌐 GLOBAL DISASTERS</Text>
                                <View style={[styles.countBadge, { backgroundColor: alerts.some(a => a.severity === 'Extreme') ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)' }]}>
                                    <Text style={[styles.countBadgeText, { color: alerts.some(a => a.severity === 'Extreme') ? '#EF4444' : '#F59E0B' }]}>{alerts.length} active</Text>
                                </View>
                            </View>
                            
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                <View style={[styles.quakeStat, { borderColor: '#EF444440' }]}>
                                    <Text style={[styles.quakeStatNum, { color: '#EF4444' }]}>{alerts.filter(a => a.severity === 'Extreme').length}</Text>
                                    <Text style={styles.quakeStatLabel}>Extreme</Text>
                                </View>
                                <View style={[styles.quakeStat, { borderColor: '#F59E0B40' }]}>
                                    <Text style={[styles.quakeStatNum, { color: '#F59E0B' }]}>{alerts.filter(a => a.severity === 'Severe').length}</Text>
                                    <Text style={styles.quakeStatLabel}>Severe</Text>
                                </View>
                                <View style={[styles.quakeStat, { borderColor: C.accent + '40' }]}>
                                    <Text style={[styles.quakeStatNum, { color: C.accent }]}>{alerts.filter(a => a.severity === 'Moderate' || a.severity === 'Minor' || a.severity === 'Unknown').length}</Text>
                                    <Text style={styles.quakeStatLabel}>Moderate+</Text>
                                </View>
                            </View>

                            {!alertsExpanded && (
                                <Text style={[styles.quakeTrackHint, { textAlign: 'center', marginTop: 12 }]}>Tap to expand details</Text>
                            )}
                        </TouchableOpacity>

                        {alertsExpanded && (
                            <View style={{ marginTop: 16 }}>
                                {alerts.map((alert, idx) => {
                                    const isExtreme = alert.severity === 'Extreme';
                                    const borderColor = isExtreme ? '#EF4444' : '#F59E0B';
                                    return (
                                        <View key={idx} style={[styles.alertCard, { borderColor }]}>
                                            <LinearGradient
                                                colors={isExtreme ? ['rgba(239,68,68,0.15)', 'transparent'] : ['rgba(245,158,11,0.15)', 'transparent']}
                                                style={StyleSheet.absoluteFillObject}
                                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                                            />
                                            <View style={styles.alertTop}>
                                                <Ionicons name="warning" size={16} color={borderColor} />
                                                <Text style={[styles.alertEvent, { color: borderColor }]}>{alert.event}</Text>
                                                <View style={[styles.severityBadge, { backgroundColor: borderColor + '33', borderColor }]}>
                                                    <Text style={[styles.severityText, { color: borderColor }]}>{alert.severity.toUpperCase()}</Text>
                                                </View>
                                            </View>
                                            <Text style={styles.alertHeadline}>{alert.headline}</Text>
                                        </View>
                                    );
                                })}
                                <TouchableOpacity style={{ marginTop: 8, alignSelf: 'center', padding: 8 }} onPress={() => setAlertsExpanded(false)}>
                                    <Text style={{ color: C.accent, fontSize: 12, fontWeight: '700' }}>Collapse</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </GlassCard>
                )}

                {/* Tsunami Warning Banner */}
                {tsunamiQuakes.length > 0 && (
                    <View style={[styles.alertCard, { borderColor: '#EF4444', marginBottom: 12 }]}>
                        <LinearGradient colors={['rgba(239,68,68,0.2)', 'transparent']} style={StyleSheet.absoluteFillObject} />
                        <View style={styles.alertTop}>
                            <MaterialCommunityIcons name="waves" size={18} color="#EF4444" />
                            <Text style={[styles.alertEvent, { color: '#EF4444' }]}>TSUNAMI RISK DETECTED</Text>
                        </View>
                        <Text style={styles.alertHeadline}>{tsunamiQuakes.length} earthquake(s) in range triggered tsunami warnings.</Text>
                    </View>
                )}

                {/* AQI Card - expandable */}
                <TouchableOpacity onPress={() => setAqiExpanded(!aqiExpanded)} activeOpacity={0.85}>
                    <GlassCard 
                        style={[styles.aqiCard, { borderColor: aqiColor + '60' }]}
                        infoTitle="Air Quality Index (AQI)"
                        infoText="Measures air pollution from 0 to 500. Higher values indicate greater health risks from particulate matter (PM2.5, PM10) and other airborne pollutants."
                    >
                        <View style={styles.aqiTop}>
                            <View>
                                <Text style={styles.sectionLabel}>💨 AIR QUALITY INDEX</Text>
                                <Text style={[styles.aqiValue, { color: aqiColor }]}>
                                    {aqi?.aqi_value ?? '—'}
                                </Text>
                                <Text style={[styles.aqiCategory, { color: aqiColor }]}>
                                    {aqi?.aqi_category ?? 'No Data'}
                                </Text>
                            </View>
                            <View style={styles.aqiGauge}>
                                <View style={styles.aqiTrack}>
                                    <View style={[styles.aqiFill, { width: `${aqiPercent * 100}%`, backgroundColor: aqiColor }]} />
                                </View>
                            </View>
                        </View>
                        {aqiExpanded && aqi && (
                            <View style={styles.aqiDetails}>
                                <View style={styles.divider} />
                                <MetricRow icon="alpha-p-circle" label="PM 2.5" value={aqi.pm25 != null ? `${aqi.pm25.toFixed(1)} µg/m³` : '—'} />
                                <MetricRow icon="circle-outline" label="PM 10" value={aqi.pm10 != null ? `${aqi.pm10.toFixed(1)} µg/m³` : '—'} />
                                <Text style={styles.aqiNote}>
                                    {aqi.aqi_value <= 50 ? '✓ Safe to breathe outdoors.' :
                                     aqi.aqi_value <= 100 ? '⚠ Acceptable. Sensitive groups should limit prolonged outdoor exertion.' :
                                     aqi.aqi_value <= 150 ? '⚠ Unhealthy for sensitive groups. Reduce outdoor activity.' :
                                     '🚨 Unhealthy. Limit outdoor exposure and wear a mask.'}
                                </Text>
                            </View>
                        )}
                    </GlassCard>
                </TouchableOpacity>

                {/* 2-Column Env Grid */}
                <View style={styles.grid}>
                    {/* Nearest Earthquake */}
                    <GlassCard 
                        style={styles.gridHalf}
                        infoTitle="Seismic Magnitude"
                        infoText="Magnitude (M) measures the energy released by an earthquake. Each whole number increase represents roughly 32 times more energy release."
                    >
                        <Text style={styles.sectionLabel}>📡 NEAREST QUAKE</Text>
                        {nearestQuake ? (
                            <>
                                <Text style={[styles.bigNum, { color: getMagColor(nearestQuake.magnitude) }]}>
                                    {nearestQuake.magnitude.toFixed(1)}<Text style={styles.bigUnit}> M</Text>
                                </Text>
                                <Text style={styles.cardSub}>{Math.round(nearestQuake.distance_km)} km away</Text>
                                <Text style={styles.cardMuted}>{timeSince(nearestQuake.time)}</Text>
                                <Text style={styles.cardMuted} numberOfLines={2}>{nearestQuake.place}</Text>
                                <TouchableOpacity
                                    style={styles.trackBtn}
                                    onPress={() => setCompassTarget({
                                        id: nearestQuake.id,
                                        name: `M${nearestQuake.magnitude.toFixed(1)}`,
                                        type: 'Seismic Event',
                                        targetAzimuth: getBearing(location.latitude, location.longitude, nearestQuake.latitude, nearestQuake.longitude),
                                        targetAltitude: 0,
                                        distanceText: `${Math.round(nearestQuake.distance_km)}km`
                                    })}
                                >
                                    <Ionicons name="navigate" size={12} color={C.accent} />
                                    <Text style={styles.trackBtnText}>Track</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <MaterialCommunityIcons name="check-circle" size={32} color={C.accent} style={{ marginTop: 10 }} />
                                <Text style={styles.cardSub}>No recent activity</Text>
                                <Text style={styles.cardMuted}>Within 500 km radius</Text>
                            </>
                        )}
                    </GlassCard>

                    {/* UV & Environment */}
                    <GlassCard 
                        style={styles.gridHalf}
                        infoTitle="UV Index"
                        infoText="Measures the strength of sunburn-producing ultraviolet radiation. High values indicate faster sunburn and higher risk of skin damage."
                    >
                        <Text style={styles.sectionLabel}>☀️ DAILY MAX UV</Text>
                        <Text style={[styles.bigNum, { color: data?.uv_index && data.uv_index >= 8 ? '#EF4444' : data?.uv_index && data.uv_index >= 5 ? '#F59E0B' : C.accent }]}>
                            {data?.uv_index?.toFixed(1) ?? '—'}
                        </Text>
                        <Text style={styles.cardSub}>{data?.uv_category ?? 'UV Index'}</Text>
                        <View style={styles.divider} />
                        {ocean?.is_coastal ? (
                            <>
                                <Text style={styles.cardSub}>🌊 Coastal Zone</Text>
                                {ocean.wave_height_m != null && <Text style={styles.cardMuted}>Waves: {ocean.wave_height_m.toFixed(1)}m</Text>}
                                {ocean.sea_surface_temp_c != null && <Text style={styles.cardMuted}>SST: {ocean.sea_surface_temp_c.toFixed(1)}°C</Text>}
                            </>
                        ) : (
                            <Text style={styles.cardMuted}>🏔 Inland location</Text>
                        )}
                    </GlassCard>
                </View>

                {/* Seismic Activity Count */}
                {earthquakes.length > 0 && (
                    <GlassCard 
                        style={{ marginBottom: 12 }}
                        infoTitle="Seismic Activity"
                        infoText="Tracks minor and major tectonic events within a 500km radius of your location over the last 24-48 hours."
                    >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <Text style={styles.sectionLabel}>⚡ SEISMIC ACTIVITY (500KM)</Text>
                            <View style={styles.countBadge}>
                                <Text style={styles.countBadgeText}>{earthquakes.length} events</Text>
                            </View>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                            {['≥5.0 Major', '3-5 Moderate', '<3 Minor'].map((label, i) => {
                                const counts = [
                                    earthquakes.filter(q => q.magnitude >= 5).length,
                                    earthquakes.filter(q => q.magnitude >= 3 && q.magnitude < 5).length,
                                    earthquakes.filter(q => q.magnitude < 3).length,
                                ];
                                const colors = ['#EF4444', '#EAB308', C.accent];
                                return (
                                    <View key={i} style={[styles.quakeStat, { borderColor: colors[i] + '40' }]}>
                                        <Text style={[styles.quakeStatNum, { color: colors[i] }]}>{counts[i]}</Text>
                                        <Text style={styles.quakeStatLabel}>{label}</Text>
                                    </View>
                                );
                            })}
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
                            {earthquakes.map((q) => (
                                <TouchableOpacity
                                    key={q.id}
                                    style={[styles.quakeCard, { borderColor: getMagColor(q.magnitude) + '50' }]}
                                    onPress={() => setCompassTarget({
                                        id: q.id,
                                        name: `M${q.magnitude.toFixed(1)} Quake`,
                                        type: 'Seismic',
                                        targetAzimuth: getBearing(location.latitude, location.longitude, q.latitude, q.longitude),
                                        targetAltitude: 0,
                                        distanceText: `${Math.round(q.distance_km)}km away`
                                    })}
                                >
                                    <View style={[styles.magBadge, { backgroundColor: getMagColor(q.magnitude) + '25', borderColor: getMagColor(q.magnitude) }]}>
                                        <Text style={[styles.magText, { color: getMagColor(q.magnitude) }]}>{q.magnitude.toFixed(1)}</Text>
                                    </View>
                                    <Text style={styles.quakePlace} numberOfLines={2}>{q.place}</Text>
                                    <Text style={styles.quakeMeta}>{Math.round(q.distance_km)}km · {q.depth_km}km deep</Text>
                                    <Text style={styles.quakeMeta}>{timeSince(q.time)}</Text>
                                    {q.tsunami && (
                                        <View style={styles.tsunamiBadge}>
                                            <MaterialCommunityIcons name="waves" size={10} color="#fff" />
                                            <Text style={styles.tsunamiText}>TSUNAMI</Text>
                                        </View>
                                    )}
                                    <Text style={styles.quakeTrackHint}>⌖ Tap to track</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </GlassCard>
                )}

                {/* Empty state if no data at all */}
                {!aqi && earthquakes.length === 0 && alerts.length === 0 && (
                    <GlassCard style={{ alignItems: 'center', padding: 40 }}>
                        <MaterialCommunityIcons name="earth-off" size={48} color={C.textMuted} />
                        <Text style={[styles.cardSub, { marginTop: 16 }]}>No active environmental events</Text>
                        <Text style={styles.cardMuted}>All clear in your area.</Text>
                    </GlassCard>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    center: { justifyContent: 'center', alignItems: 'center', gap: 12 },
    scrollContent: { padding: 16, paddingTop: 100 },
    loadingText: { color: C.text, fontSize: 16, fontWeight: '500', marginTop: 8 },

    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    headerTitle: { color: C.text, fontSize: 22, fontWeight: '700' },
    headerSub: { color: C.textMuted, fontSize: 13 },

    sectionLabel: { color: C.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
    divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 10 },

    glassCard: {
        backgroundColor: C.cardBg,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(34,197,94,0.12)',
        overflow: 'hidden',
    },

    // Alerts
    alertsSection: { marginBottom: 4 },
    alertCard: {
        borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 10, overflow: 'hidden',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    alertTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' },
    alertEvent: { fontSize: 15, fontWeight: '700', flex: 1 },
    alertHeadline: { color: 'rgba(255,255,255,0.85)', fontSize: 13, lineHeight: 18 },
    severityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
    severityText: { fontSize: 10, fontWeight: '800' },

    // AQI
    aqiCard: { marginBottom: 12 },
    aqiTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    aqiValue: { fontSize: 48, fontWeight: '300', lineHeight: 54 },
    aqiCategory: { fontSize: 15, fontWeight: '600', marginTop: 2 },
    aqiGauge: { flex: 1, marginLeft: 20, justifyContent: 'center', marginTop: 30 },
    aqiTrack: { height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' },
    aqiFill: { height: 6, borderRadius: 3 },
    aqiDetails: {},
    aqiNote: { color: C.textMuted, fontSize: 12, lineHeight: 18, marginTop: 10, fontStyle: 'italic' },

    // Metric rows
    metricRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
    metricLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    metricLabel: { color: C.textMuted, fontSize: 13 },
    metricRight: { alignItems: 'flex-end' },
    metricValue: { color: C.text, fontSize: 14, fontWeight: '600' },
    metricSub: { color: C.textMuted, fontSize: 11 },

    // Grid
    grid: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    gridHalf: { flex: 1, marginBottom: 0 },
    bigNum: { color: C.text, fontSize: 36, fontWeight: '300', marginTop: 6 },
    bigUnit: { fontSize: 16 },
    cardSub: { color: C.text, fontSize: 14, fontWeight: '500', marginTop: 4 },
    cardMuted: { color: C.textMuted, fontSize: 12, marginTop: 3 },

    trackBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10, backgroundColor: C.accentGlow, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, alignSelf: 'flex-start' },
    trackBtnText: { color: C.accent, fontSize: 11, fontWeight: '700' },

    // Quake stats
    quakeStat: { flex: 1, alignItems: 'center', paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 10, borderWidth: 1 },
    quakeStatNum: { fontSize: 20, fontWeight: '700' },
    quakeStatLabel: { color: C.textMuted, fontSize: 10, textAlign: 'center', marginTop: 2 },

    countBadge: { backgroundColor: C.accentGlow, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginRight: 28 },
    countBadgeText: { color: C.accent, fontSize: 11, fontWeight: '700' },

    // Quake cards
    quakeCard: { width: 148, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 12, borderWidth: 1 },
    magBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, marginBottom: 8 },
    magText: { fontWeight: '800', fontSize: 14 },
    quakePlace: { color: C.text, fontSize: 13, fontWeight: '500', minHeight: 36 },
    quakeMeta: { color: C.textMuted, fontSize: 11, marginTop: 3 },
    tsunamiBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EF4444', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, marginTop: 6, alignSelf: 'flex-start' },
    tsunamiText: { color: '#fff', fontSize: 9, fontWeight: '800' },
    quakeTrackHint: { color: C.accent, fontSize: 10, fontWeight: '600', marginTop: 8 },
});
