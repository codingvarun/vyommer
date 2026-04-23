import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { GlassBlock } from '../../components/GlassBlock';
import { ConstellationRack } from '../../components/ConstellationRack';
import { SpaceTrivia } from '../../components/SpaceTrivia';
import { CompassGuide, CompassTarget } from '../../components/CompassGuide';
import { useHybridAstronomy } from '../../services/astro';
import { DeepSkyObject, AstroPlannerPayload } from 'shared-types';
import { useLocation } from '../../contexts/LocationContext';
import { fetchAstroData } from '../../services/api';

export default function AstroScreen() {
  const { location } = useLocation();
  const lat = location?.latitude ?? 0;
  const lon = location?.longitude ?? 0;
  const [guideTarget, setGuideTarget] = useState<CompassTarget | null>(null);
  const [data, setData] = useState<AstroPlannerPayload | null>(null);

  const celestial = useHybridAstronomy(lat, lon, null);

  useEffect(() => {
    if (!location) return;
    fetchAstroData(location.latitude, location.longitude).then(setData);
  }, [location]);

  // Theming block based on Light Pollution
  const getBortleColor = (status: string) => {
      if (status === 'Negligible' || status === 'Low') return '#00ffcc';
      if (status === 'Medium') return '#ffaa00';
      return '#ff4444';
  };

  const spaceWeather = data?.space_weather;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.headerTitle}>🌌 Cosmic Explorer</Text>
        
        {/* Space Weather Banner */}
        {spaceWeather && (
          <GlassBlock style={[styles.spaceWeatherCard, { borderColor: spaceWeather.color + '40' }]}>
            <View style={styles.swHeader}>
              <Text style={styles.sectionTitle}>Space Weather (NOAA)</Text>
              <View style={[styles.kpBadge, { backgroundColor: spaceWeather.color }]}>
                <Text style={styles.kpText}>Kp {spaceWeather.kp_index.toFixed(1)}</Text>
              </View>
            </View>
            <Text style={[styles.swCategory, { color: spaceWeather.color }]}>{spaceWeather.category.toUpperCase()}</Text>
            <Text style={styles.swDesc}>{spaceWeather.description}</Text>
          </GlassBlock>
        )}

        {/* Top Feature: Light Pollution Tracker */}
        <GlassBlock style={styles.lpContainer}>
          <Text style={styles.sectionTitle}>Local Sky Quality</Text>
          <View style={styles.valueRow}>
            <View style={[styles.lpIndicator, { backgroundColor: getBortleColor(celestial.light_pollution_status) }]} />
            <Text style={styles.valueHighlight}>
                {celestial.light_pollution_status} Light Pollution
            </Text>
          </View>
          <Text style={styles.valueBase}>
              {celestial.light_pollution_status === 'High' ? "Only the Moon & Major Planets are easily visible." : "Deep Sky Objects (Galaxies, Nebulae) are visible!"}
          </Text>
        </GlassBlock>

        {/* Planets Carousel */}
        <ConstellationRack
            title="PLANETS"
            objects={celestial.planet_positions.map(p => ({
                name: p.body.charAt(0).toUpperCase() + p.body.slice(1),
                type: 'Planet',
                distance_ly: 0,
                altitude_deg: p.altitude_deg,
                azimuth_deg: p.azimuth_deg,
                image_ref: p.body,
            }))}
            onSelect={(obj: any) => setGuideTarget({
                id: obj.name,
                name: obj.name,
                type: obj.type,
                targetAzimuth: obj.azimuth_deg,
                targetAltitude: obj.altitude_deg,
                distanceText: obj.distance_ly > 0 ? `${obj.distance_ly.toLocaleString()} Light Years` : undefined
            })}
        />

        {/* Deep Sky Object Racks */}
        <ConstellationRack 
            title="GALAXIES"
            objects={celestial.deep_sky_objects.filter(o => o.type.includes('Galaxy'))} 
            onSelect={(obj: any) => setGuideTarget({
                id: obj.name,
                name: obj.name,
                type: obj.type,
                targetAzimuth: obj.azimuth_deg,
                targetAltitude: obj.altitude_deg,
                distanceText: obj.distance_ly > 0 ? `${obj.distance_ly.toLocaleString()} Light Years` : undefined
            })} 
        />
        <ConstellationRack 
            title="NEBULAE"
            objects={celestial.deep_sky_objects.filter(o => o.type.includes('Nebula'))} 
            onSelect={(obj: any) => setGuideTarget({
                id: obj.name,
                name: obj.name,
                type: obj.type,
                targetAzimuth: obj.azimuth_deg,
                targetAltitude: obj.altitude_deg,
                distanceText: obj.distance_ly > 0 ? `${obj.distance_ly.toLocaleString()} Light Years` : undefined
            })} 
        />
        <ConstellationRack 
            title="STAR CLUSTERS"
            objects={celestial.deep_sky_objects.filter(o => o.type.includes('Cluster'))} 
            onSelect={(obj: any) => setGuideTarget({
                id: obj.name,
                name: obj.name,
                type: obj.type,
                targetAzimuth: obj.azimuth_deg,
                targetAltitude: obj.altitude_deg,
                distanceText: obj.distance_ly > 0 ? `${obj.distance_ly.toLocaleString()} Light Years` : undefined
            })} 
        />
        <ConstellationRack 
            title="CONSTELLATIONS"
            objects={celestial.deep_sky_objects.filter(o => o.type.includes('Constellation'))} 
            onSelect={(obj: any) => setGuideTarget({
                id: obj.name,
                name: obj.name,
                type: obj.type,
                targetAzimuth: obj.azimuth_deg,
                targetAltitude: obj.altitude_deg,
                distanceText: obj.distance_ly > 0 ? `${obj.distance_ly.toLocaleString()} Light Years` : undefined
            })} 
        />

        {/* Constellations & Planets */}
        <GlassBlock>
          <Text style={styles.sectionTitle}>Planetary Constellation Transits</Text>
          {celestial.planet_positions.map((planet) => (
            <View key={planet.body} style={styles.planetRow}>
              <Text style={styles.planetName}>
                {planet.body.charAt(0).toUpperCase() + planet.body.slice(1)}
              </Text>
              <Text style={styles.constellationTag}>
                in {planet.constellation?.toUpperCase() || 'UNKNOWN'}
              </Text>
            </View>
          ))}
        </GlassBlock>

        {/* Milky Way Core & Meteors */}
        <GlassBlock>
            <Text style={styles.sectionTitle}>Galactic Events</Text>
            <View style={styles.valueRow}>
              <Text style={styles.valueLabel}>Milky Way Core:</Text>
              <Text style={[styles.valueHighlight, { color: celestial.milky_way_visibility ? '#00ffcc' : '#555577' }]}>
                  {celestial.milky_way_visibility ? `Visible (${celestial.milky_way_altitude.toFixed(1)}°)` : 'Below Horizon'}
              </Text>
            </View>
            <View style={styles.valueRow}>
              <Text style={styles.valueLabel}>Next Meteor Shower:</Text>
              <Text style={styles.valueHighlight}>{celestial.next_meteor_shower}</Text>
            </View>
        </GlassBlock>

        <SpaceTrivia text={celestial.daily_trivia || ""} />
        <View style={{ height: 40 }} />
      </ScrollView>

      <CompassGuide 
        visible={guideTarget !== null} 
        target={guideTarget} 
        onClose={() => setGuideTarget(null)} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050510' },
  scrollContent: { paddingBottom: 60, paddingTop: 100 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 20, marginLeft: 20 },
  sectionTitle: { fontSize: 13, textTransform: 'uppercase', color: '#8888aa', letterSpacing: 2, marginBottom: 15 },
  valueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  lpContainer: { marginBottom: 10 },
  lpIndicator: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  valueHighlight: { fontSize: 18, fontWeight: '600', color: '#ffffff' },
  valueBase: { fontSize: 14, color: '#aaaaaa' },
  valueLabel: { fontSize: 16, color: '#cccccc' },
  planetRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)', paddingBottom: 10 },
  planetName: { fontSize: 16, color: '#ffffff', fontWeight: '500' },
  constellationTag: { fontSize: 14, color: '#00d2ff', fontWeight: '600' },
  spaceWeatherCard: { marginBottom: 15, backgroundColor: 'rgba(10, 20, 30, 0.4)', borderWidth: 1 },
  swHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  kpBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  kpText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  swCategory: { fontSize: 18, fontWeight: '700', marginBottom: 5 },
  swDesc: { fontSize: 14, color: '#aaaaaa', lineHeight: 20 },
});
