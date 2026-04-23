import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { GlassBlock } from '../../components/GlassBlock';
import { DashboardPayload } from 'shared-types';
import { fetchEarthData, fetchWithCache, DASHBOARD_CACHE_KEY } from '../../services/api';
import { useLocation } from '../../contexts/LocationContext';
import { WeatherScene } from '../../components/WeatherScene';
import { useRouter } from 'expo-router';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { UVIndexCard, HumidityCard, WindCard, PressureCard, DewPointCard, VisibilityCard, ProgressBar } from '../../components/MetricsCards';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const WMO_DESCRIPTIONS: Record<number, string> = {
    0: 'Clear Sky', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Depositing Rime Fog',
    51: 'Light Drizzle', 53: 'Moderate Drizzle', 55: 'Dense Drizzle',
    61: 'Slight Rain', 63: 'Moderate Rain', 65: 'Heavy Rain',
    71: 'Slight Snow', 73: 'Moderate Snow', 75: 'Heavy Snow',
    80: 'Slight Showers', 81: 'Moderate Showers', 82: 'Violent Showers',
    95: 'Thunderstorm', 96: 'Thunderstorm + Hail', 99: 'Severe Thunderstorm',
};

const WMO_ICONS: Record<number, string> = {
    0: '☀️', 1: '🌤', 2: '⛅', 3: '☁️', 45: '🌫', 48: '🌫',
    51: '🌦', 53: '🌦', 55: '🌧', 61: '🌧', 63: '🌧', 65: '🌧',
    71: '🌨', 73: '🌨', 75: '❄️', 80: '🌦', 81: '🌧', 82: '⛈',
    95: '⛈', 96: '⛈', 99: '⛈',
};

const getDayName = (dateStr: string, index: number): string => {
    if (index === 0) return 'Today';
    const d = new Date(dateStr);
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
};

const getHourLabel = (ts: string | Date, index: number): string => {
    if (index === 0) return 'Now';
    const d = new Date(ts);
    const h = d.getHours();
    return h === 0 ? '00:00' : h < 10 ? `0${h}:00` : `${h}:00`;
};

export default function DashboardScreen() {
  const { location, city, error, loading } = useLocation();
  const lat = location?.latitude ?? 0;
  const lon = location?.longitude ?? 0;
  const router = useRouter();

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [fetching, setFetching] = useState(true);
  const [selectedHourIndex, setSelectedHourIndex] = useState(0);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);

  useEffect(() => {
    if (!location) return;
    setFetching(true);
    
    Promise.all([
      fetchWithCache<DashboardPayload>('dashboard', lat, lon, DASHBOARD_CACHE_KEY),
      fetchEarthData(lat, lon)
    ]).then(([dashData, earthData]) => {
      if (dashData) {
        if (earthData?.aqi) {
          dashData.aqi = earthData.aqi;
        }
        setData(dashData);
      }
      setFetching(false);
    });
  }, [location]);

  if (loading && !data) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.loadingText}>📡  Acquiring GPS Signal...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={[styles.loadingText, { color: '#ff6666' }]}>{error}</Text>
      </View>
    );
  }

  if (fetching || !data || !data.weather || data.weather.hourly.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.loadingText}>🌤  Syncing Weather Data...</Text>
      </View>
    );
  }

  let startIndex = expandedDay !== null ? expandedDay * 24 : 0;
  if (expandedDay === null) {
      const nowTime = new Date().getTime();
      const idx = data.weather.hourly.findIndex(h => new Date(h.timestamp).getTime() >= nowTime);
      if (idx !== -1) startIndex = idx;
  }
  const hoursToShow = data.weather.hourly.slice(startIndex, startIndex + 24);
  const current = data.weather.hourly[startIndex + selectedHourIndex] || data.weather.hourly[0];
  const currentHourCode = current.weather_code;
  const dateObj = new Date(current.timestamp);
  const hour = dateObj.getHours();
  const isDay = hour >= 6 && hour < 18;
  const dailyForecast = data.weather.daily ?? [];

  const currentDesc = WMO_DESCRIPTIONS[currentHourCode] || 'Unknown';
  const todayDaily = dailyForecast[expandedDay || 0];
  
  return (
    <View style={styles.container}>
      <WeatherScene weatherCode={currentHourCode} isDay={isDay} />
      
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header - Location */}
        <View style={styles.headerRow}>
            <Ionicons name="location-outline" size={24} color="white" />
            <Text style={styles.headerCity}>{city || 'Locating...'}</Text>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
            <Text style={styles.heroTemp}>{Math.round(current.temperature_c)}°</Text>
            <Text style={styles.heroCondition}>{currentDesc}</Text>
            {todayDaily && (
                <Text style={styles.heroHighLow}>↑{Math.round(todayDaily.temperature_max_c)}° / ↓{Math.round(todayDaily.temperature_min_c)}°</Text>
            )}
            <Text style={styles.heroFeelsLike}>Feels like {Math.round(current.feels_like_c)}°</Text>
            {todayDaily && (
                <Text style={styles.heroSummary}>{currentDesc}. Low {Math.round(todayDaily.temperature_min_c)}°C.</Text>
            )}
        </View>

        {/* Hourly Forecast Curve/Strip */}
        {hoursToShow.length > 1 && (
            <View style={styles.hourlyGlass}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyScroll}>
                {hoursToShow.map((hr, i) => {
                    const icon = WMO_ICONS[hr.weather_code] ?? '🌤';
                    const isActive = i === selectedHourIndex;
                    return (
                    <TouchableOpacity key={i} onPress={() => setSelectedHourIndex(i)} style={styles.hourlyCell}>
                        <Text style={[styles.hourlyTime, isActive && {color: '#fff', fontWeight: 'bold'}]}>{getHourLabel(hr.timestamp, i)}</Text>
                        <Text style={styles.hourlyIcon}>{icon}</Text>
                        <Text style={styles.hourlyTempCurve}>{Math.round(hr.temperature_c)}°</Text>
                        <View style={styles.precipContainer}>
                            <Ionicons name="water" size={10} color={hr.precipitation_probability > 0 ? "#7DC0FF" : "rgba(255,255,255,0.2)"} />
                            <Text style={styles.hourlyPrecip}>{hr.precipitation_probability}%</Text>
                        </View>
                    </TouchableOpacity>
                    );
                })}
                </ScrollView>
            </View>
        )}

        {/* Feels Like Card */}
        <View style={styles.glassContainer}>
            <View style={styles.cardHeader}>
                <FontAwesome name="thermometer-half" size={12} color="rgba(255,255,255,0.7)" />
                <Text style={styles.cardTitleText}>Today's Feels Like Temperature</Text>
            </View>
            <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10}}>
                <Text style={{color: 'white', fontSize: 16, width: '70%'}}>Humidity will make high feel like {Math.round(current.feels_like_c)}°C</Text>
                <Text style={{color: 'white', fontSize: 32, fontWeight: '500'}}>{Math.round(current.feels_like_c)}°</Text>
            </View>
        </View>

        {/* 7-Day Forecast */}
        {dailyForecast.length > 0 && (
          <View style={styles.glassContainer}>
            {dailyForecast.map((day, i) => {
              const icon = WMO_ICONS[day.weather_code] ?? '🌤';
              const isExpanded = expandedDay === i;
              return (
                <TouchableOpacity key={i} onPress={() => {
                    setExpandedDay(isExpanded ? null : i);
                    setSelectedHourIndex(0);
                }} activeOpacity={0.7} style={styles.dailyRow}>
                  <Text style={styles.dailyDay}>{getDayName(day.date, i)}</Text>
                  
                  <View style={styles.dailyPrecip}>
                    <Ionicons name="water" size={12} color={day.precipitation_probability_max > 0 ? "#7DC0FF" : "rgba(255,255,255,0.2)"} />
                    <Text style={styles.dailyPrecipText}>{day.precipitation_probability_max}%</Text>
                  </View>

                  <View style={styles.dailyIconContainer}>
                    <Text style={styles.dailyIcon}>{icon}</Text>
                    <Text style={[styles.dailyIcon, {opacity: 0.5, fontSize: 14}]}>🌙</Text>
                  </View>

                  <View style={styles.dailyTempContainer}>
                    <Text style={styles.dailyTempHigh}>{Math.round(day.temperature_max_c)}°</Text>
                    <Text style={styles.dailyTempLow}>{Math.round(day.temperature_min_c)}°</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* AQI Card */}
        {data.aqi && (
            <View style={styles.glassContainer}>
                <Text style={styles.cardTitleText}>AQI</Text>
                <Text style={styles.aqiStatus}>Satisfactory ({data.aqi.aqi_value})</Text>
                <ProgressBar progress={data.aqi.aqi_value / 300} colors={['#a8ff78', '#fdbb2d', '#b21f1f']} />
            </View>
        )}

        {/* Removed Activities section as requested */}

        {/* 2-Column Metrics Grid */}
        <View style={styles.metricsGrid}>
            <View style={styles.metricsColumn}>
                <UVIndexCard uvIndex={current.uv_index || 0} />
                <WindCard speed={current.wind_speed_kmh} direction={current.wind_direction_deg || 0} />
                <PressureCard pressure={current.pressure_hpa} />
            </View>
            <View style={styles.metricsColumn}>
                <HumidityCard humidity={current.humidity_percent} />
                <DewPointCard temp={current.temperature_c - 4 /* approx dew */} />
                <VisibilityCard visibilityKm={current.visibility_km} />
            </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 16, paddingTop: 100 },
  loadingText: { color: '#00d2ff', fontSize: 17, letterSpacing: 2, textAlign: 'center' },
  
  // Header
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  headerCity: { color: 'white', fontSize: 24, fontWeight: 'bold', marginLeft: 8 },

  // Hero Section
  heroSection: { alignItems: 'flex-start', marginBottom: 30, paddingHorizontal: 10 },
  heroTemp: { color: 'white', fontSize: 90, fontWeight: '300', letterSpacing: -2, lineHeight: 100 },
  heroCondition: { color: 'white', fontSize: 24, fontWeight: '500', marginBottom: 15 },
  heroHighLow: { color: 'white', fontSize: 16, fontWeight: '500', marginBottom: 5 },
  heroFeelsLike: { color: 'white', fontSize: 16, fontWeight: '500', marginBottom: 15 },
  heroSummary: { color: 'white', fontSize: 16, opacity: 0.9 },

  // Hourly
  hourlyGlass: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, paddingVertical: 20, marginBottom: 15 },
  hourlyScroll: { paddingHorizontal: 10 },
  hourlyCell: { alignItems: 'center', width: 60 },
  hourlyTime: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginBottom: 15 },
  hourlyIcon: { fontSize: 24, marginBottom: 15 },
  hourlyTempCurve: { color: 'white', fontSize: 18, fontWeight: '600', marginBottom: 25 },
  precipContainer: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  hourlyPrecip: { color: 'rgba(255,255,255,0.7)', fontSize: 11 },

  // Generic Cards
  glassContainer: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, padding: 20, marginBottom: 15 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitleText: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '600' },

  // 7-Day
  dailyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  dailyDay: { color: 'white', fontSize: 16, width: 60, fontWeight: '500' },
  dailyPrecip: { flexDirection: 'row', alignItems: 'center', width: 50, gap: 4 },
  dailyPrecipText: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  dailyIconContainer: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1, justifyContent: 'center' },
  dailyIcon: { fontSize: 20 },
  dailyTempContainer: { flexDirection: 'row', justifyContent: 'flex-end', width: 80, gap: 10 },
  dailyTempHigh: { color: 'white', fontSize: 16, fontWeight: '600' },
  dailyTempLow: { color: 'rgba(255,255,255,0.7)', fontSize: 16 },

  // AQI
  aqiStatus: { color: 'white', fontSize: 22, fontWeight: '600', marginVertical: 12 },

  // Metrics Grid
  metricsGrid: { flexDirection: 'row', marginHorizontal: -4 },
  metricsColumn: { flex: 1 },
});
