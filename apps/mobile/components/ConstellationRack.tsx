import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import { DeepSkyObject } from 'shared-types';
import { ConstellationSVG, CONSTELLATION_DATA } from './ConstellationSVG';

interface ConstellationRackProps {
    title: string;
    objects: DeepSkyObject[];
    onSelect: (obj: DeepSkyObject) => void;
}

const ImageMap: Record<string, any> = {
    'andromeda': require('../assets/images/astro/andromeda.jpg'),
    'orion': require('../assets/images/astro/orion.jpg'),
    'pleiades': require('../assets/images/astro/pleiades.jpg'),
    'crab': require('../assets/images/astro/crab.jpg'),
    'whirlpool': require('../assets/images/astro/whirlpool.jpg'),
    'mars': require('../assets/images/astro/mars.png'),
    'jupiter': require('../assets/images/astro/jupiter.png'),
    'saturn': require('../assets/images/astro/saturn.png'),
    'venus': require('../assets/images/astro/venus.png'),
    'neptune': require('../assets/images/astro/neptune.png'),
    'mercury': require('../assets/images/astro/mercury.png'),
    'uranus': require('../assets/images/astro/uranus.png'),
    'sombrero': require('../assets/images/astro/sombrero.png'),
    'eagle': require('../assets/images/astro/eagle.png'),
    'omega': require('../assets/images/astro/omega.png'),
};

// Emoji fallback for objects without images
const EmojiMap: Record<string, string> = {
    'mercury': '☿️', 'venus': '♀️', 'mars': '♂️', 'jupiter': '♃', 'saturn': '♄',
    'uranus': '♅', 'neptune': '♆',
    'Galaxy': '🌀', 'Nebula': '✨', 'Cluster': '⭐', 'Planet': '🪐', 'Constellation': '🌌'
};

export function ConstellationRack({ title, objects, onSelect }: ConstellationRackProps) {
    if (objects.length === 0) return null;

    return (
        <View style={styles.rackContainer}>
            <View style={styles.headerRow}>
                <Text style={styles.rackTitle}>{title}</Text>
                <Text style={styles.hintText}>⌖ Tap to track with AR Compass</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {objects.map((obj, index) => {
                    const imgSource = ImageMap[obj.image_ref];
                    const isConstellationSVG = obj.type === 'Constellation' && CONSTELLATION_DATA[obj.image_ref];
                    const emoji = EmojiMap[obj.image_ref] || EmojiMap[obj.type.split(' ').pop() || ''] || '🔭';
                    const showDistance = obj.distance_ly > 0;
                    const aboveHorizon = obj.altitude_deg > 0;
                    return (
                        <TouchableOpacity key={index} onPress={() => onSelect(obj)} activeOpacity={0.7}>
                            <View style={[styles.card, !aboveHorizon && styles.cardBelowHorizon]}>
                                <View style={styles.thumbnailContainer}>
                                    {isConstellationSVG ? (
                                        <ConstellationSVG name={obj.image_ref} width={120} height={100} />
                                    ) : imgSource ? (
                                        <Image source={imgSource} style={styles.thumbnailImage} />
                                    ) : (
                                        <View style={[styles.thumbnailImage, styles.emojiPlaceholder]}>
                                            <Text style={styles.emojiText}>{emoji}</Text>
                                        </View>
                                    )}
                                    <Text style={styles.categoryLabel}>{obj.type.split(' ').pop() || obj.type}</Text>
                                    {!aboveHorizon && (
                                        <View style={styles.belowHorizonBadge}>
                                            <Text style={styles.belowHorizonText}>Below Horizon</Text>
                                        </View>
                                    )}
                                </View>
                                <View style={styles.cardContent}>
                                    <Text style={styles.cardName}>{obj.name.toUpperCase()}</Text>
                                    <Text style={styles.cardDetails}>{obj.type}</Text>
                                    {showDistance && (
                                        <Text style={styles.cardDetails}>{obj.distance_ly.toLocaleString()} LY</Text>
                                    )}
                                    <Text style={[styles.cardDetails, { color: aboveHorizon ? '#22c55e' : '#ef4444' }]}>
                                        Alt: {obj.altitude_deg.toFixed(1)}°
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    rackContainer: {
        marginBottom: 20,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    rackTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#ffffff',
        letterSpacing: 1,
    },
    hintText: {
        fontSize: 12,
        color: '#00d2ff',
        fontStyle: 'italic',
        opacity: 0.8,
    },
    scrollContent: {
        paddingHorizontal: 15,
    },
    card: { width: 180, height: 260, marginHorizontal: 5, borderRadius: 12, overflow: 'hidden', backgroundColor: '#111118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    thumbnailContainer: { width: '100%', height: 160, position: 'relative' },
    thumbnailImage: { width: '100%', height: '100%', resizeMode: 'cover' } as any,
    emojiPlaceholder: { backgroundColor: '#0a0a1a', justifyContent: 'center', alignItems: 'center' } as any,
    emojiText: { fontSize: 48 },
    categoryLabel: { position: 'absolute', top: 10, right: 10, fontSize: 12, fontWeight: '900', color: 'rgba(255,255,255,0.6)' },
    belowHorizonBadge: { position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 } as any,
    belowHorizonText: { fontSize: 9, color: '#ef4444', fontWeight: '700' },
    cardBelowHorizon: { opacity: 0.5 },
    cardContent: { padding: 12, flex: 1, justifyContent: 'center' },
    cardName: { fontSize: 14, fontWeight: 'bold', color: '#ffffff', marginBottom: 4 },
    cardDetails: { fontSize: 12, color: '#aaaaaa', marginTop: 2 }
});

