import React, { useState, useMemo } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Modal,
    TextInput, KeyboardAvoidingView, Platform, Alert,
    ScrollView, Dimensions, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocation } from '../contexts/LocationContext';
import { WORLD_CITIES, CityEntry } from '../constants/worldCities';

const { width: SW } = Dimensions.get('window');

const COUNTRIES = Object.keys(WORLD_CITIES).sort();

export function LocationPicker() {
    const { city, isOverride, setOverrideLocation, clearOverride } = useLocation();
    const [visible, setVisible] = useState(false);
    const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
    const [showCountryPicker, setShowCountryPicker] = useState(false);
    const [latStr, setLatStr] = useState('');
    const [lonStr, setLonStr] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const cities = selectedCountry ? WORLD_CITIES[selectedCountry] || [] : [];

    // Flatten all cities for search
    const allCities = useMemo(() => {
        const result: (CityEntry & { country: string })[] = [];
        for (const [country, list] of Object.entries(WORLD_CITIES)) {
            for (const c of list) {
                result.push({ ...c, country });
            }
        }
        return result;
    }, []);

    const searchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];
        const q = searchQuery.toLowerCase();
        return allCities.filter(c =>
            c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
        ).slice(0, 15);
    }, [searchQuery, allCities]);

    const handleCitySelect = (c: CityEntry, label?: string) => {
        setOverrideLocation(c.lat, c.lon, label || c.name);
        setVisible(false);
        setSelectedCountry(null);
        setSearchQuery('');
    };

    const handleCoordSubmit = () => {
        const lat = parseFloat(latStr);
        const lon = parseFloat(lonStr);
        if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            Alert.alert('Invalid Coordinates', 'Latitude: -90 to 90\nLongitude: -180 to 180');
            return;
        }
        setOverrideLocation(lat, lon);
        setLatStr('');
        setLonStr('');
        setVisible(false);
    };

    const handleReset = () => {
        clearOverride();
        setVisible(false);
    };

    return (
        <>
            <TouchableOpacity style={styles.headerBtn} onPress={() => setVisible(true)} activeOpacity={0.7}>
                <Ionicons
                    name={isOverride ? 'navigate' : 'navigate-outline'}
                    size={18}
                    color={isOverride ? '#F59E0B' : '#fff'}
                />
            </TouchableOpacity>

            <Modal visible={visible} transparent animationType="slide" onRequestClose={() => setVisible(false)}>
                <KeyboardAvoidingView
                    style={styles.modalWrap}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <View style={styles.sheet}>
                        <View style={styles.handle} />
                        <View style={styles.sheetHeader}>
                            <Text style={styles.sheetTitle}>Set Location</Text>
                            <TouchableOpacity onPress={() => setVisible(false)}>
                                <Ionicons name="close" size={24} color="#fff" />
                            </TouchableOpacity>
                        </View>

                        {/* Current status */}
                        <View style={styles.statusRow}>
                            <Ionicons
                                name={isOverride ? 'pin' : 'locate'}
                                size={16}
                                color={isOverride ? '#F59E0B' : '#22C55E'}
                            />
                            <Text style={styles.statusText}>
                                {isOverride ? `Override: ${city}` : `GPS: ${city || 'Detecting...'}`}
                            </Text>
                            {isOverride && (
                                <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
                                    <Text style={styles.resetText}>Reset to GPS</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '75%' }}>
                            {/* ── Search ── */}
                            <Text style={styles.sectionLabel}>SEARCH CITY</Text>
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Type a city or country name..."
                                placeholderTextColor="rgba(255,255,255,0.3)"
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                autoCorrect={false}
                            />
                            {searchResults.length > 0 && (
                                <View style={styles.searchResults}>
                                    {searchResults.map((c, i) => (
                                        <TouchableOpacity
                                            key={`${c.country}-${c.name}-${i}`}
                                            style={styles.searchRow}
                                            onPress={() => handleCitySelect(c)}
                                        >
                                            <Ionicons name="location-outline" size={14} color="#00d2ff" />
                                            <Text style={styles.searchCity}>{c.name}</Text>
                                            <Text style={styles.searchCountry}>{c.country}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}

                            {/* ── Country → City Picker ── */}
                            <Text style={[styles.sectionLabel, { marginTop: 18 }]}>BROWSE BY COUNTRY</Text>
                            <TouchableOpacity
                                style={styles.dropdown}
                                onPress={() => setShowCountryPicker(!showCountryPicker)}
                            >
                                <Text style={styles.dropdownText}>
                                    {selectedCountry || 'Select a country'}
                                </Text>
                                <Ionicons
                                    name={showCountryPicker ? 'chevron-up' : 'chevron-down'}
                                    size={16}
                                    color="rgba(255,255,255,0.5)"
                                />
                            </TouchableOpacity>

                            {showCountryPicker && (
                                <View style={styles.pickerList}>
                                    <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                                        {COUNTRIES.map(country => (
                                            <TouchableOpacity
                                                key={country}
                                                style={[styles.pickerItem,
                                                    selectedCountry === country && styles.pickerItemActive
                                                ]}
                                                onPress={() => {
                                                    setSelectedCountry(country);
                                                    setShowCountryPicker(false);
                                                }}
                                            >
                                                <Text style={[styles.pickerItemText,
                                                    selectedCountry === country && styles.pickerItemTextActive
                                                ]}>
                                                    {country}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>
                            )}

                            {selectedCountry && cities.length > 0 && (
                                <View style={styles.cityGrid}>
                                    {cities.map(c => (
                                        <TouchableOpacity
                                            key={c.name}
                                            style={styles.cityChip}
                                            onPress={() => handleCitySelect(c)}
                                            activeOpacity={0.7}
                                        >
                                            <Text style={styles.cityChipText}>{c.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}

                            {/* ── Custom Coordinates ── */}
                            <Text style={[styles.sectionLabel, { marginTop: 18 }]}>CUSTOM COORDINATES</Text>
                            <View style={styles.coordRow}>
                                <TextInput
                                    style={styles.coordInput}
                                    placeholder="Lat"
                                    placeholderTextColor="rgba(255,255,255,0.3)"
                                    keyboardType="numeric"
                                    value={latStr}
                                    onChangeText={setLatStr}
                                />
                                <TextInput
                                    style={styles.coordInput}
                                    placeholder="Lon"
                                    placeholderTextColor="rgba(255,255,255,0.3)"
                                    keyboardType="numeric"
                                    value={lonStr}
                                    onChangeText={setLonStr}
                                />
                                <TouchableOpacity style={styles.goBtn} onPress={handleCoordSubmit}>
                                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    headerBtn: {
        marginLeft: 15,
        padding: 6,
    },
    modalWrap: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    sheet: {
        backgroundColor: '#0D1117',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 40,
        maxHeight: '85%',
        borderTopWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignSelf: 'center',
        marginBottom: 16,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sheetTitle: {
        color: '#fff',
        fontSize: 22,
        fontWeight: '700',
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 16,
        gap: 8,
    },
    statusText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        flex: 1,
    },
    resetBtn: {
        backgroundColor: 'rgba(239,68,68,0.15)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(239,68,68,0.3)',
    },
    resetText: {
        color: '#EF4444',
        fontSize: 12,
        fontWeight: '600',
    },
    sectionLabel: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 2,
        marginBottom: 10,
    },

    // Search
    searchInput: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        padding: 12,
        color: '#fff',
        fontSize: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        marginBottom: 8,
    },
    searchResults: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 4,
    },
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.04)',
        gap: 8,
    },
    searchCity: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
        flex: 1,
    },
    searchCountry: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
    },

    // Country dropdown
    dropdown: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        padding: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        marginBottom: 8,
    },
    dropdownText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
    },
    pickerList: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 8,
    },
    pickerItem: {
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.04)',
    },
    pickerItemActive: {
        backgroundColor: 'rgba(58,130,238,0.15)',
    },
    pickerItemText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
    },
    pickerItemTextActive: {
        color: '#3A82EE',
        fontWeight: '600',
    },

    // City chips
    cityGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    cityChip: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    cityChipText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '500',
    },

    // Coordinates
    coordRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 20,
    },
    coordInput: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        padding: 12,
        color: '#fff',
        fontSize: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    goBtn: {
        backgroundColor: '#3A82EE',
        width: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
