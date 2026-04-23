import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocation } from '../../contexts/LocationContext';
import { fetchFarmData, fetchEarthData, fetchDashboardData } from '../../services/api';
import { BioAgriPayload, DailyForecast } from 'shared-types';
import { Colors, getAQIColor } from '../../constants/DesignSystem';

const { width } = Dimensions.get('window');
const C = Colors.farm;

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

const getDayName = (dateStr: string, index: number): string => {
    if (index === 0) return 'Today';
    const d = new Date(dateStr);
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
};

function SuitabilityDot({ good }: { good: boolean }) {
    return (
        <View style={[styles.suitDot, { backgroundColor: good ? C.good : C.bad }]}>
            <Ionicons name={good ? 'checkmark' : 'close'} size={10} color="#fff" />
        </View>
    );
}

export default function FarmScreen() {
    const { location, loading, city } = useLocation();
    const [data, setData] = useState<BioAgriPayload | null>(null);
    const [fetching, setFetching] = useState(false);

    useEffect(() => {
        if (!location) return;
        setFetching(true);
        Promise.all([
            fetchFarmData(location.latitude, location.longitude),
            fetchEarthData(location.latitude, location.longitude),
            fetchDashboardData(location.latitude, location.longitude)
        ]).then(([farmData, earthData, dashData]) => {
            if (farmData) {
                if (!farmData.metrics) farmData.metrics = {} as any;
                if (earthData) {
                    if ((farmData.metrics.aqi_value == null || farmData.metrics.aqi_value === 0) && earthData.aqi) {
                        farmData.metrics.aqi_value = earthData.aqi.aqi_value;
                        farmData.metrics.aqi_category = earthData.aqi.aqi_category;
                    }
                    if (farmData.metrics.uv_index == null && earthData.uv_index != null) {
                        farmData.metrics.uv_index = earthData.uv_index;
                        farmData.metrics.uv_category = earthData.uv_category;
                    }
                }
                if (dashData && dashData.weather) {
                    if (!farmData.forecast_daily || farmData.forecast_daily.length === 0) {
                        farmData.forecast_daily = dashData.weather.daily;
                    }
                    if (farmData.metrics.uv_index == null && dashData.weather.hourly.length > 0) {
                        const uv = dashData.weather.hourly[0].uv_index;
                        farmData.metrics.uv_index = uv;
                        farmData.metrics.uv_category = uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very High' : 'Extreme';
                    }
                }
                setData(farmData);
            }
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
                <MaterialCommunityIcons name="sprout" size={40} color={C.accent} />
                <Text style={styles.loadingText}>Loading Agronomy Data...</Text>
            </View>
        );
    }

    const metrics = data?.metrics;
    const forecast = data?.forecast_daily ?? [];
    const advisories = metrics?.crop_advisories ?? [];
    const today = forecast[0] as DailyForecast | undefined;

    // Derived metrics
    const soilMoisture = metrics?.soil_moisture_percent ?? null;
    const soilTemp = metrics?.soil_temperature_c ?? null;
    const uvIndex = metrics?.uv_index ?? 0;
    const uvCategory = metrics?.uv_category ?? 'Unknown';
    const aqiValue = metrics?.aqi_value;
    const aqiCategory = metrics?.aqi_category ?? 'Unknown';
    const aqiColor = aqiValue != null ? getAQIColor(aqiValue) : C.textMuted;

    // ET approximation
    const etRateValue = today ? ((today.temperature_max_c - 10) * 0.15 + 1.5) : 0;
    const etRate = today ? etRateValue.toFixed(1) : '—';

    // Total 7-day rain
    const totalPrecip = forecast.reduce((acc, d) => acc + (d.precipitation_sum_mm || 0), 0);
    const deficit = today ? (totalPrecip - etRateValue * 7) : 0;

    // Irrigation need
    const needsIrrigation = soilMoisture !== null && soilMoisture < 30;

    // Frost risk
    const frostRisk = today && today.temperature_min_c < 4;

    // Pest risk - high temp + high humidity
    const pestRisk = today && today.temperature_max_c > 28 && today.precipitation_probability_max > 40
        ? 'High' : today && today.temperature_max_c > 24 ? 'Moderate' : 'Low';
    const pestColor = pestRisk === 'High' ? C.bad : pestRisk === 'Moderate' ? C.warn : C.good;

    return (
        <View style={styles.container}>
            <LinearGradient colors={C.gradient} style={StyleSheet.absoluteFillObject} />

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <MaterialCommunityIcons name="sprout" size={20} color={C.accent} />
                        <Text style={styles.headerTitle}>Agronomy</Text>
                    </View>
                    <Text style={styles.headerSub}>{city || ''}</Text>
                </View>

                {/* Irrigation Alert Banner */}
                {needsIrrigation && (
                    <View style={styles.irrigationBanner}>
                        <LinearGradient colors={['rgba(245,158,11,0.2)', 'transparent']} style={StyleSheet.absoluteFillObject} />
                        <Ionicons name="water" size={20} color={C.accent} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.bannerTitle}>Irrigation Recommended</Text>
                            <Text style={styles.bannerSub}>Soil moisture at {soilMoisture?.toFixed(0)}% — below optimal 30-60% range.</Text>
                        </View>
                    </View>
                )}

                {/* Frost Warning */}
                {frostRisk && (
                    <View style={[styles.irrigationBanner, { borderColor: '#60A5FA80' }]}>
                        <LinearGradient colors={['rgba(96,165,250,0.2)', 'transparent']} style={StyleSheet.absoluteFillObject} />
                        <MaterialCommunityIcons name="snowflake" size={20} color="#60A5FA" />
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.bannerTitle, { color: '#60A5FA' }]}>Frost Risk Tonight</Text>
                            <Text style={styles.bannerSub}>Min temp expected: {today?.temperature_min_c?.toFixed(1)}°C. Cover sensitive crops.</Text>
                        </View>
                    </View>
                )}

                {/* Hero Field Status Row */}
                <View style={styles.heroRow}>
                    <GlassCard style={styles.heroCard}>
                        <MaterialCommunityIcons name="water-percent" size={20} color="#60A5FA" />
                        <Text style={[styles.heroValue, { color: soilMoisture && soilMoisture < 30 ? C.bad : soilMoisture && soilMoisture > 70 ? C.warn : C.good }]}>
                            {soilMoisture != null ? `${Math.round(soilMoisture)}%` : '—'}
                        </Text>
                        <Text style={styles.heroLabel}>Soil Moisture</Text>
                        {soilMoisture != null && (
                            <View style={styles.miniBar}>
                                <View style={[styles.miniBarFill, {
                                    width: `${Math.min(soilMoisture, 100)}%`,
                                    backgroundColor: soilMoisture < 30 ? C.bad : soilMoisture > 70 ? C.warn : C.good
                                }]} />
                            </View>
                        )}
                    </GlassCard>

                    <GlassCard style={styles.heroCard}>
                        <MaterialCommunityIcons name="thermometer-water" size={20} color="#F97316" />
                        <Text style={styles.heroValue}>{soilTemp != null ? `${soilTemp.toFixed(1)}°` : '—'}</Text>
                        <Text style={styles.heroLabel}>Soil Temp</Text>
                        <Text style={styles.heroHint}>
                            {soilTemp != null ? (soilTemp < 10 ? 'Too cold for growth' : soilTemp > 35 ? 'Heat stress risk' : 'Optimal range') : ''}
                        </Text>
                    </GlassCard>

                    <GlassCard style={styles.heroCard}>
                        <MaterialCommunityIcons name="weather-sunny-alert" size={20} color={C.accent} />
                        <Text style={[styles.heroValue, { color: uvIndex >= 8 ? C.bad : uvIndex >= 5 ? C.warn : C.good }]}>
                            {uvIndex.toFixed(1)}
                        </Text>
                        <Text style={styles.heroLabel}>Max UV Index</Text>
                        <Text style={styles.heroHint}>{uvCategory}</Text>
                    </GlassCard>
                </View>

                {/* ET Rate & Water Budget */}
                <GlassCard
                    infoTitle="Evapotranspiration (ET) & Water Budget"
                    infoText="ET rate measures how much water is lost to the atmosphere through evaporation and plant transpiration. The deficit shows how much irrigation is needed to replace the lost water minus rainfall."
                >
                    <Text style={styles.sectionLabel}>💧 WATER BUDGET</Text>
                    <View style={styles.waterBudgetRow}>
                        <View style={styles.wbStat}>
                            <Text style={styles.wbValue}>{etRate}</Text>
                            <Text style={styles.wbLabel}>mm/day ET rate</Text>
                        </View>
                        <View style={styles.wbDivider} />
                        <View style={styles.wbStat}>
                            <Text style={[styles.wbValue, { color: today && totalPrecip > etRateValue * 7 ? C.good : C.warn }]}>
                                {totalPrecip.toFixed(0)}
                            </Text>
                            <Text style={styles.wbLabel}>mm 7-day rain</Text>
                        </View>
                        <View style={styles.wbDivider} />
                        <View style={styles.wbStat}>
                            <Text style={[styles.wbValue, { color: today && deficit < 0 ? C.bad : C.good }]}>
                                {today ? deficit.toFixed(0) : '—'}
                            </Text>
                            <Text style={styles.wbLabel}>mm deficit</Text>
                        </View>
                    </View>
                </GlassCard>

                {/* 7-Day Suitability Timeline */}
                {forecast.length > 0 && (
                    <GlassCard>
                        <Text style={styles.sectionLabel}>📅 7-DAY FIELD SUITABILITY</Text>
                        <View style={styles.timelineHeader}>
                            <Text style={[styles.tlCol, { flex: 2 }]}>Day</Text>
                            <Text style={styles.tlCol}>Spray</Text>
                            <Text style={styles.tlCol}>Harvest</Text>
                            <Text style={styles.tlCol}>Rain</Text>
                            <Text style={styles.tlCol}>Wind</Text>
                        </View>
                        <View style={styles.timelineDivider} />
                        {forecast.map((day, i) => {
                            const canSpray = day.wind_speed_max_kmh < 15 && day.precipitation_probability_max < 20;
                            const canHarvest = day.precipitation_probability_max < 10;
                            return (
                                <View key={i} style={styles.timelineRow}>
                                    <Text style={[styles.tlDay, { flex: 2 }]}>{getDayName(day.date, i)}</Text>
                                    <View style={styles.tlCell}><SuitabilityDot good={canSpray} /></View>
                                    <View style={styles.tlCell}><SuitabilityDot good={canHarvest} /></View>
                                    <Text style={[styles.tlCell, styles.tlText, { color: day.precipitation_probability_max > 40 ? C.bad : C.textMuted }]}>
                                        {day.precipitation_probability_max}%
                                    </Text>
                                    <Text style={[styles.tlCell, styles.tlText, { color: day.wind_speed_max_kmh > 25 ? C.warn : C.textMuted }]}>
                                        {Math.round(day.wind_speed_max_kmh)}
                                    </Text>
                                </View>
                            );
                        })}
                    </GlassCard>
                )}

                {/* Agronomy Grid */}
                <View style={styles.grid}>
                    <GlassCard 
                        style={styles.gridHalf}
                        infoTitle="Pest Risk"
                        infoText="Calculated using a combination of temperature, humidity, and rainfall probability. High humidity and warm temperatures create optimal breeding conditions for most agricultural pests."
                    >
                        <Text style={styles.sectionLabel}>🐛 PEST RISK</Text>
                        <Text style={[styles.bigNum, { color: pestColor }]}>{pestRisk}</Text>
                        <Text style={styles.cardSub}>
                            {pestRisk === 'High' ? 'Inspect crops. High humidity + warm temp.' :
                             pestRisk === 'Moderate' ? 'Monitor regularly.' : 'Conditions unfavorable for pests.'}
                        </Text>
                    </GlassCard>

                    <GlassCard style={styles.gridHalf}>
                        <Text style={styles.sectionLabel}>🌬 AIR QUALITY</Text>
                        <Text style={[styles.bigNum, { color: aqiColor }]}>{aqiValue != null ? aqiValue : '—'}</Text>
                        <Text style={[styles.cardSub, { color: aqiColor }]}>{aqiCategory}</Text>
                        <Text style={styles.cardMuted}>Affects spraying and worker safety.</Text>
                    </GlassCard>
                </View>

                {/* UV Warning if very high */}
                {uvIndex >= 6 && (
                    <View style={styles.uvBanner}>
                        <LinearGradient colors={['rgba(245,158,11,0.15)', 'transparent']} style={StyleSheet.absoluteFillObject} />
                        <MaterialCommunityIcons name="weather-sunny-alert" size={20} color={C.accent} />
                        <Text style={styles.uvBannerText}>
                            UV Index {uvIndex.toFixed(1)} ({uvCategory}). Avoid field work 11AM–3PM. Use sunscreen and protective clothing.
                        </Text>
                    </View>
                )}

                {/* Crop Advisories */}
                {advisories.length > 0 && (
                    <GlassCard
                        infoTitle="ML Crop Advisories"
                        infoText="Machine Learning generated advisories based on local environmental conditions and crop profiles to help optimize farming operations and mitigate risks."
                    >
                        <Text style={styles.sectionLabel}>🤖 ML CROP ADVISORIES</Text>
                        {advisories.map((adv: any, i: number) => {
                            const hasFlags = adv.condition_flags?.length > 0;
                            return (
                                <View key={i} style={styles.advisoryCard}>
                                    <View style={styles.advHeader}>
                                        <Text style={styles.advEmoji}>{hasFlags ? '⚠️' : '✅'}</Text>
                                        <Text style={[styles.advCrop, hasFlags && { color: C.accent }]}>{adv.crop_type}</Text>
                                        <Text style={styles.advConf}>{Math.round(adv.confidence_score * 100)}% confident</Text>
                                    </View>
                                    <Text style={styles.advText}>{adv.advisory_text}</Text>
                                    {adv.condition_flags?.length > 0 && (
                                        <View style={styles.flagRow}>
                                            {adv.condition_flags.map((f: string, j: number) => (
                                                <View key={j} style={styles.flagBadge}>
                                                    <Text style={styles.flagText}>{f.replace(/_/g, ' ')}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    )}
                                </View>
                            );
                        })}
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

    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    headerTitle: { color: C.text, fontSize: 22, fontWeight: '700' },
    headerSub: { color: C.textMuted, fontSize: 13 },

    sectionLabel: { color: C.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 10 },

    glassCard: {
        backgroundColor: C.cardBg,
        borderRadius: 16, padding: 16, marginBottom: 12,
        borderWidth: 1, borderColor: 'rgba(245,158,11,0.12)', overflow: 'hidden',
    },

    irrigationBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        borderRadius: 14, padding: 14, marginBottom: 12,
        borderWidth: 1, borderColor: 'rgba(245,158,11,0.4)',
        overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)',
    },
    bannerTitle: { color: C.accent, fontWeight: '700', fontSize: 14 },
    bannerSub: { color: C.textMuted, fontSize: 12, marginTop: 2 },

    // Hero
    heroRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    heroCard: { flex: 1, marginBottom: 0, padding: 12, alignItems: 'center' },
    heroValue: { color: C.text, fontSize: 26, fontWeight: '600', marginTop: 6 },
    heroLabel: { color: C.textMuted, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginTop: 4, textAlign: 'center' },
    heroHint: { color: C.textMuted, fontSize: 10, textAlign: 'center', marginTop: 3 },
    miniBar: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 2, marginTop: 8, overflow: 'hidden' },
    miniBarFill: { height: 4, borderRadius: 2 },

    // Water Budget
    waterBudgetRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
    wbStat: { alignItems: 'center' },
    wbValue: { color: C.text, fontSize: 28, fontWeight: '600' },
    wbLabel: { color: C.textMuted, fontSize: 11, textAlign: 'center', marginTop: 4 },
    wbDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.08)' },

    // Timeline
    timelineHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
    timelineDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginBottom: 4 },
    tlCol: { flex: 1, color: C.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 1, textAlign: 'center' },
    timelineRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)' },
    tlDay: { color: C.text, fontSize: 14, fontWeight: '500' },
    tlCell: { flex: 1, alignItems: 'center', justifyContent: 'center', textAlign: 'center' },
    tlText: { fontSize: 12 },
    suitDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },

    // Grid
    grid: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    gridHalf: { flex: 1, marginBottom: 0 },
    bigNum: { fontSize: 32, fontWeight: '500', marginTop: 6, marginBottom: 4 },
    cardSub: { color: C.text, fontSize: 13, lineHeight: 18 },
    cardMuted: { color: C.textMuted, fontSize: 11, marginTop: 4 },

    // UV Banner
    uvBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)', overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)' },
    uvBannerText: { color: C.text, fontSize: 13, lineHeight: 18, flex: 1 },

    // Advisories
    advisoryCard: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 12, marginTop: 8 },
    advHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    advEmoji: { fontSize: 16, marginRight: 8 },
    advCrop: { flex: 1, color: C.text, fontWeight: '700', fontSize: 14 },
    advConf: { color: C.textMuted, fontSize: 11 },
    advText: { color: 'rgba(255,255,255,0.8)', fontSize: 13, lineHeight: 18 },
    flagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
    flagBadge: { backgroundColor: 'rgba(245,158,11,0.15)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    flagText: { color: C.accent, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
});
