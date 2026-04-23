import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import * as Location from 'expo-location';

interface LocationData {
    latitude: number;
    longitude: number;
    accuracy: number | null;
    timestamp: number;
}

interface LocationContextType {
    location: LocationData | null;
    city: string | null;
    error: string | null;
    loading: boolean;
    /** Whether a manual override is active */
    isOverride: boolean;
    /** Set an ad-hoc location override. Pass null to revert to GPS. */
    setOverrideLocation: (lat: number, lon: number, label?: string) => void;
    /** Clear the override and return to GPS */
    clearOverride: () => void;
    refresh: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType>({
    location: null,
    city: null,
    error: null,
    loading: true,
    isOverride: false,
    setOverrideLocation: () => {},
    clearOverride: () => {},
    refresh: async () => {},
});

export function useLocation() {
    return useContext(LocationContext);
}

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export function LocationProvider({ children }: { children: ReactNode }) {
    const [gpsLocation, setGpsLocation] = useState<LocationData | null>(null);
    const [gpsCity, setGpsCity] = useState<string | null>(null);
    const [overrideLocation, setOverrideLocationState] = useState<LocationData | null>(null);
    const [overrideCity, setOverrideCity] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const isOverride = overrideLocation !== null;
    const location = isOverride ? overrideLocation : gpsLocation;
    const city = isOverride ? overrideCity : gpsCity;

    const fetchLocation = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setError('Location permission denied. Enable it in Settings.');
                setLoading(false);
                return;
            }

            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            setGpsLocation({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                accuracy: loc.coords.accuracy,
                timestamp: loc.timestamp,
            });

            // Reverse Geocode
            try {
                const reverseGeocode = await Location.reverseGeocodeAsync({
                    latitude: loc.coords.latitude,
                    longitude: loc.coords.longitude,
                });
                if (reverseGeocode.length > 0) {
                    const place = reverseGeocode[0];
                    setGpsCity(place.city || place.subregion || place.region || 'Unknown Location');
                }
            } catch (e) {
                console.warn('Reverse geocoding failed', e);
            }

            setError(null);
        } catch (e) {
            setError('Could not get GPS fix. Check that location is enabled.');
        } finally {
            setLoading(false);
        }
    };

    const setOverrideLocation = async (lat: number, lon: number, label?: string) => {
        setOverrideLocationState({
            latitude: lat,
            longitude: lon,
            accuracy: null,
            timestamp: Date.now(),
        });
        if (label) {
            setOverrideCity(label);
        } else {
            // Try to reverse geocode the override location
            try {
                const reverseGeocode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
                if (reverseGeocode.length > 0) {
                    const place = reverseGeocode[0];
                    setOverrideCity(place.city || place.subregion || place.region || `${lat.toFixed(2)}, ${lon.toFixed(2)}`);
                } else {
                    setOverrideCity(`${lat.toFixed(2)}, ${lon.toFixed(2)}`);
                }
            } catch {
                setOverrideCity(`${lat.toFixed(2)}, ${lon.toFixed(2)}`);
            }
        }
        setError(null);
    };

    const clearOverride = () => {
        setOverrideLocationState(null);
        setOverrideCity(null);
    };

    useEffect(() => {
        fetchLocation();

        // Refresh every 5 minutes
        const interval = setInterval(fetchLocation, REFRESH_INTERVAL_MS);
        return () => clearInterval(interval);
    }, []);

    return (
        <LocationContext.Provider value={{
            location,
            city,
            error,
            loading,
            isOverride,
            setOverrideLocation,
            clearOverride,
            refresh: fetchLocation,
        }}>
            {children}
        </LocationContext.Provider>
    );
}
