// TypeScript interfaces mirroring the Python Pydantic definitions in schemas.py

export interface AlertBase {
    event: string;
    headline: string;
    description: string;
    severity: string;
    effective: string;
    expires: string;
    instruction?: string;
    identifier: string;
}
export type CelestialBody = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export interface CelestialPosition {
    body: CelestialBody | string;
    altitude_deg: number;
    azimuth_deg: number;
    right_ascension?: string;
    constellation?: string;
}

export type LightPollutionLevel = 'Negligible' | 'Low' | 'Medium' | 'High';

export interface MoonPhaseInfo {
    phase_name: string;
    illumination_percent: number;
    age_days: number;
    moonrise: Date | null;
    moonset: Date | null;
}

export interface DeepSkyObject {
    name: string;
    type: string;
    distance_ly: number;
    altitude_deg: number;
    azimuth_deg: number;
    image_ref: string;
}

export interface CelestialEvent {
    date: string;
    observer_latitude: number;
    observer_longitude: number;
    observer_elevation_m: number;
    light_pollution_status: LightPollutionLevel;
    milky_way_visibility: boolean;
    milky_way_altitude: number;
    sunrise: Date;
    sunset: Date;
    solar_noon: Date;
    day_length_hours: number;
    moon: MoonPhaseInfo;
    planet_positions: CelestialPosition[];
    deep_sky_objects: DeepSkyObject[];
    next_meteor_shower?: string;
    daily_trivia?: string;
    generated_at: Date | string;
    source: string;
}

export interface CloudLayers {
    high: number;
    medium: number;
    low: number;
    total: number;
}

export interface HourlyForecast {
    timestamp: string | Date;
    temperature_c: number;
    feels_like_c: number;
    humidity_percent: number;
    precipitation_probability: number;
    precipitation_mm: number;
    wind_speed_kmh: number;
    wind_direction_deg: number;
    visibility_km: number;
    pressure_hpa: number;
    uv_index: number;
    cloud_layers: CloudLayers;
    weather_code: number;
}

export interface DailyForecast {
    date: string;
    temperature_max_c: number;
    temperature_min_c: number;
    precipitation_probability_max: number;
    precipitation_sum_mm: number;
    sunrise: Date | string;
    sunset: Date | string;
    uv_index_max: number;
    wind_speed_max_kmh: number;
    weather_code: number;
}

export interface WeatherForecast {
    latitude: number;
    longitude: number;
    elevation_m?: number;
    timezone: string;
    generated_at: Date | string;
    source: string;
    hourly: HourlyForecast[];
    daily: DailyForecast[];
    stargazing_suitability: 'green' | 'amber' | 'red';
    farming_suitability: 'green' | 'amber' | 'red';
    travel_suitability: 'green' | 'amber' | 'red';
}

export interface AlertArea {
    area_desc: string;
    polygon?: any;
    circle?: string;
    geocode?: Record<string, string>;
}

export interface CAPAlert {
    identifier: string;
    sender: string;
    sent: Date | string;
    msg_type: string;
    scope: string;
    event: string;
    urgency: string;
    severity: string;
    certainty: string;
    headline?: string;
    description?: string;
    instruction?: string;
    effective?: Date | string;
    expires?: Date | string;
    areas: AlertArea[];
    source: string;
    generated_at: Date | string;
}

export interface DashboardPayload {
    weather: WeatherForecast;
    active_alerts: CAPAlert[];
    aqi?: AQISummary | null;
    celestial_events?: CelestialEvent | null;
    last_updated: Date | string;
}

export interface SeismicEvent {
    id: string;
    magnitude: number;
    depth_km: number;
    place: string;
    time: Date | string;
    latitude: number;
    longitude: number;
    distance_km: number;
    felt?: number | null;
    tsunami: boolean;
    url?: string | null;
}

export interface OceanConditions {
    sea_surface_temp_c?: number | null;
    wave_height_m?: number | null;
    swell_period_s?: number | null;
    ocean_current_speed_kmh?: number | null;
    is_coastal: boolean;
}

export interface AQISummary {
    aqi_value: number;
    aqi_category: string;
    aqi_color: string;
    pm25?: number | null;
    pm10?: number | null;
}

export interface EarthSciencePayload {
    earthquakes: SeismicEvent[];
    global_alerts?: AlertBase[];
    ocean?: OceanConditions | null;
    aqi?: AQISummary | null;
    uv_index?: number | null;
    uv_category?: string | null;
    last_updated: Date | string;
}

export interface BioAgriPayload {
    metrics: any; // BioAgriMetrics
    forecast_daily: DailyForecast[];
    last_updated: Date | string;
}

export interface SpaceWeatherAlert {
    kp_index: number;
    category: string;
    description: string;
    color: string;
    timestamp: Date | string;
}

export interface AstroPlannerPayload {
    celestial: CelestialEvent;
    seeing_forecast: any[]; // SeeingConditions
    weather: WeatherForecast;
    space_weather?: SpaceWeatherAlert | null;
    last_updated: Date | string;
}


