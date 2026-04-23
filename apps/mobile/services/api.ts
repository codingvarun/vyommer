import AsyncStorage from '@react-native-async-storage/async-storage';
import { DashboardPayload, EarthSciencePayload, AstroPlannerPayload } from 'shared-types';
import Constants from 'expo-constants';

export const DASHBOARD_CACHE_KEY = '@dashboard_payload_cache';
export const EARTH_CACHE_KEY = '@earth_payload_cache';
export const FARM_CACHE_KEY = '@farm_payload_cache';
export const ASTRO_CACHE_KEY = '@astro_payload_cache';

const getBackendBaseUrl = () => {
    const hostUri = Constants.expoConfig?.hostUri;
    let localIp = 'localhost';
    if (hostUri) {
        localIp = hostUri.split(':')[0];
    }
    return `http://${localIp}:8000/api/v1/screen`;
};

/**
 * Generic fetch with offline-first caching.
 */
export async function fetchWithCache<T>(
    endpoint: string,
    lat: number,
    lon: number,
    cacheKey: string
): Promise<T | null> {
    try {
        const url = `${getBackendBaseUrl()}/${endpoint}?lat=${lat}&lon=${lon}`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }
        const data: T = await response.json();
        await AsyncStorage.setItem(cacheKey, JSON.stringify(data));
        return data;
    } catch (error) {
        console.warn(`Network fetch failed for ${endpoint}, serving cache...`, error);
        const cachedString = await AsyncStorage.getItem(cacheKey);
        if (cachedString) {
            return JSON.parse(cachedString) as T;
        }
        return null;
    }
}

export async function fetchDashboardData(lat: number, lon: number): Promise<DashboardPayload | null> {
    return fetchWithCache<DashboardPayload>('dashboard', lat, lon, DASHBOARD_CACHE_KEY);
}

export async function fetchEarthData(lat: number, lon: number): Promise<EarthSciencePayload | null> {
    return fetchWithCache<EarthSciencePayload>('earth', lat, lon, EARTH_CACHE_KEY);
}

export async function fetchAstroData(lat: number, lon: number): Promise<AstroPlannerPayload | null> {
    return fetchWithCache<AstroPlannerPayload>('astro', lat, lon, ASTRO_CACHE_KEY);
}

export async function fetchFarmData(lat: number, lon: number): Promise<any | null> {
    return fetchWithCache<any>('farm', lat, lon, FARM_CACHE_KEY);
}
