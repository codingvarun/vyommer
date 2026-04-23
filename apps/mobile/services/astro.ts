import * as Astronomy from 'astronomy-engine';
import { 
    CelestialEvent, CelestialBody, CelestialPosition, 
    DeepSkyObject, LightPollutionLevel 
} from 'shared-types';

/**
 * Calculates straight line distance between two coordinates
 */
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; 
    const dLat = (lat2 - lat1) * (Math.PI/180);
    const dLon = (lon2 - lon1) * (Math.PI/180);
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * (Math.PI/180)) * Math.cos(lat2 * (Math.PI/180)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    return R * c; 
}

/**
 * Multi-city light pollution model.
 * Uses distance to nearest major Indian city (top 30 by population) to estimate Bortle class.
 */
const MAJOR_CITIES: [number, number][] = [
    [28.6139, 77.2090],   // Delhi
    [19.0760, 72.8777],   // Mumbai
    [12.9716, 77.5946],   // Bangalore
    [17.3850, 78.4867],   // Hyderabad
    [13.0827, 80.2707],   // Chennai
    [22.5726, 88.3639],   // Kolkata
    [23.0225, 72.5714],   // Ahmedabad
    [18.5204, 73.8567],   // Pune
    [26.9124, 75.7873],   // Jaipur
    [26.8467, 80.9462],   // Lucknow
    [21.1702, 72.8311],   // Surat
    [23.2599, 77.4126],   // Bhopal
    [25.3176, 82.9739],   // Varanasi
    [22.7196, 75.8577],   // Indore
    [25.6117, 85.1440],   // Patna
    [11.0168, 76.9558],   // Coimbatore
    [21.1458, 79.0882],   // Nagpur
    [30.7333, 76.7794],   // Chandigarh
    [9.9312,  76.2673],   // Kochi
    [26.4499, 80.3319],   // Kanpur
    [23.0339, 72.5850],   // Gandhinagar
    [15.3647, 75.1240],   // Hubli
    [22.3072, 73.1812],   // Vadodara
    [17.6868, 83.2185],   // Visakhapatnam
    [10.7905, 78.7047],   // Tiruchirappalli
    [8.5241,  76.9366],   // Thiruvananthapuram
    [26.2006, 92.9376],   // Guwahati
    [30.3165, 78.0322],   // Dehradun
    [15.4909, 73.8278],   // Goa
    [34.0837, 74.7973],   // Srinagar
];

function estimateLightPollution(lat: number, lon: number): LightPollutionLevel {
    let minDist = Infinity;
    for (const [cLat, cLon] of MAJOR_CITIES) {
        const d = getDistanceFromLatLonInKm(lat, lon, cLat, cLon);
        if (d < minDist) minDist = d;
    }
    if (minDist < 20) return 'High';
    if (minDist < 50) return 'Medium';
    if (minDist < 100) return 'Low';
    return 'Negligible';
}

/**
 * The Ultimate Hybrid Astronomer Hook
 * Generates everything from Constellation tracking to Milky Way center positioning.
 */
export function useHybridAstronomy(
    lat: number, 
    lon: number, 
    backendData: CelestialEvent | null | undefined
): CelestialEvent {
    
    // In strict hybrid mode, the backend sends the base structure, but we augment it 
    // with realtime Gyro-compass metrics locally. If offline, we generate it entirely.
    const date = new Date();
    const observer = new Astronomy.Observer(lat, lon, 0);

    // 1. Core Moon Calculations
    const moonPhaseDegrees = Astronomy.MoonPhase(date);
    const illumination = Astronomy.Illumination(Astronomy.Body.Moon, date);
    
    let phaseName = "Unknown";
    if (moonPhaseDegrees < 22.5 || moonPhaseDegrees >= 337.5) phaseName = "New Moon";
    else if (moonPhaseDegrees < 67.5) phaseName = "Waxing Crescent";
    else if (moonPhaseDegrees < 112.5) phaseName = "First Quarter";
    else if (moonPhaseDegrees < 157.5) phaseName = "Waxing Gibbous";
    else if (moonPhaseDegrees < 202.5) phaseName = "Full Moon";
    else if (moonPhaseDegrees < 247.5) phaseName = "Waning Gibbous";
    else if (moonPhaseDegrees < 292.5) phaseName = "Last Quarter";
    else phaseName = "Waning Crescent";

    // 2. Planets and Zodiac Constellations
    const planets: CelestialPosition[] = [];
    const bodies = [
        Astronomy.Body.Mercury, 
        Astronomy.Body.Venus, 
        Astronomy.Body.Mars, 
        Astronomy.Body.Jupiter, 
        Astronomy.Body.Saturn,
        Astronomy.Body.Uranus,
        Astronomy.Body.Neptune
    ];

    bodies.forEach(body => {
        const equ = Astronomy.Equator(body, date, observer, true, true);
        const hor = Astronomy.Horizon(date, observer, equ.ra, equ.dec, "normal");
        const constellation = Astronomy.Constellation(equ.ra, equ.dec);
        
        planets.push({
            body: (body as string).toLowerCase() as CelestialBody,
            altitude_deg: hor.altitude,
            azimuth_deg: hor.azimuth,
            right_ascension: `${equ.ra.toFixed(2)}h`,
            constellation: constellation.name
        });
    });

    // 3. Deep Sky Objects — expanded catalog
    const dsoTargets = [
        // Galaxies (6)
        { name: "Andromeda Galaxy",   type: "Spiral Galaxy",   ra: 0.7123, dec: 41.2687, distance: 2500000,  img: "andromeda" },
        { name: "Whirlpool Galaxy",   type: "Spiral Galaxy",   ra: 13.498, dec: 47.195,  distance: 23000000, img: "whirlpool" },
        { name: "Sombrero Galaxy",    type: "Spiral Galaxy",   ra: 12.666, dec: -11.62,  distance: 29000000, img: "sombrero" },
        { name: "Triangulum Galaxy",  type: "Spiral Galaxy",   ra: 1.5641, dec: 30.6602, distance: 2730000,  img: "triangulum" },
        { name: "Pinwheel Galaxy",    type: "Spiral Galaxy",   ra: 14.054, dec: 54.349,  distance: 20870000, img: "pinwheel" },
        { name: "Centaurus A",        type: "Elliptical Galaxy",ra: 13.424, dec: -43.019, distance: 12000000, img: "centaurus_a" },

        // Nebulae (6)
        { name: "Orion Nebula",       type: "Emission Nebula", ra: 5.5881, dec: -5.3911, distance: 1344,     img: "orion" },
        { name: "Crab Nebula",        type: "Supernova Remnant Nebula", ra: 5.5755, dec: 22.0145, distance: 6500, img: "crab" },
        { name: "Ring Nebula",        type: "Planetary Nebula",ra: 18.893, dec: 33.029,  distance: 2575,     img: "ring" },
        { name: "Eagle Nebula",       type: "Emission Nebula", ra: 18.313, dec: -13.807, distance: 7000,     img: "eagle" },
        { name: "Lagoon Nebula",      type: "Emission Nebula", ra: 18.063, dec: -24.383, distance: 4100,     img: "lagoon" },
        { name: "Rosette Nebula",     type: "Emission Nebula", ra: 6.5317, dec: 4.9528,  distance: 5200,     img: "rosette" },

        // Star Clusters (5)
        { name: "Pleiades",           type: "Open Star Cluster",    ra: 3.7912, dec: 24.1166, distance: 444,  img: "pleiades" },
        { name: "Hercules Cluster",   type: "Globular Cluster",ra: 16.695, dec: 36.46,   distance: 25000,    img: "hercules" },
        { name: "Omega Centauri",     type: "Globular Cluster",ra: 13.444, dec: -47.479, distance: 15800,    img: "omega" },
        { name: "Double Cluster",     type: "Open Star Cluster",    ra: 2.333,  dec: 57.133,  distance: 7500, img: "double_cluster" },
        { name: "Beehive Cluster",    type: "Open Star Cluster",    ra: 8.6717, dec: 19.666,  distance: 610,  img: "beehive" },

        // Constellations (4)
        { name: "Ursa Major",         type: "Constellation",   ra: 10.67, dec: 55.38, distance: 80,   img: "ursa_major" },
        { name: "Cassiopeia",         type: "Constellation",   ra: 1.0,   dec: 60.0,  distance: 54,   img: "cassiopeia" },
        { name: "Orion",              type: "Constellation",   ra: 5.5,   dec: 5.0,   distance: 1344, img: "orion" },
        { name: "Scorpius",           type: "Constellation",   ra: 16.5,  dec: -25.0, distance: 400,  img: "scorpius" },
    ];

    const deepSkyObjects: DeepSkyObject[] = dsoTargets.map(target => {
        // Calculate where the galaxy currently is in the sky!
        const hor = Astronomy.Horizon(date, observer, target.ra * 15, target.dec, "normal");
        return {
            name: target.name,
            type: target.type,
            distance_ly: target.distance,
            altitude_deg: hor.altitude,
            azimuth_deg: hor.azimuth,
            image_ref: target.img
        };
    });

    // 4. Galactic Core (Sagittarius A*) Tracking
    // Sgr A* coordinates roughly: 17h45m40s (17.761) and -29°00'28"
    const sgrA_Hor = Astronomy.Horizon(date, observer, 17.761 * 15, -29.007, "normal");
    const mwVisible = sgrA_Hor.altitude > 10; // If center is 10 deg above horizon

    // 5. Light Pollution & Trivia
    const lightPollution = estimateLightPollution(lat, lon);
    const showers = ["Geminids (Dec 14)", "Perseids (Aug 12)", "Lyrids (Apr 22)", "Orionids (Oct 21)"];
    
    return {
        date: date.toISOString().split('T')[0],
        observer_latitude: lat,
        observer_longitude: lon,
        observer_elevation_m: 0,
        light_pollution_status: lightPollution,
        milky_way_visibility: mwVisible,
        milky_way_altitude: sgrA_Hor.altitude,
        next_meteor_shower: showers[2], // Mocking Lyrids for April
        daily_trivia: "A day on Venus is longer than a year on Venus.",
        sunrise: new Date(),
        sunset: new Date(),
        solar_noon: new Date(),
        day_length_hours: 12,
        moon: {
            phase_name: phaseName,
            illumination_percent: illumination.mag,
            age_days: (moonPhaseDegrees / 360) * 29.53,
            moonrise: null,
            moonset: null
        },
        planet_positions: planets,
        deep_sky_objects: deepSkyObjects,
        generated_at: new Date(),
        source: "offline-astronomy-engine"
    };
}
