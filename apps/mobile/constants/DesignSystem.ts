/**
 * Vyommer Design System
 * Centralized color palette, gradients, and theme tokens for all tabs.
 * Each tab has a distinct identity while maintaining visual cohesion.
 */

export const Colors = {
    // ── Base ──────────────────────────────────────
    black:    '#000000',
    white:    '#FFFFFF',
    
    // ── Dashboard: Electric Midnight Blue ─────────
    dashboard: {
        bg:       '#050A1A',
        accent:   '#3A82EE',
        accentGlow: 'rgba(58,130,238,0.3)',
        cardBg:   'rgba(20,30,60,0.6)',
        text:     '#E8F0FF',
        textMuted:'rgba(180,200,255,0.6)',
        gradient: ['#0D1B3E', '#1A3A6B', '#2A6AB5'] as const,
    },
    
    // ── Earth: Deep Emerald Terrain ───────────────
    earth: {
        bg:       '#050A1A',
        accent:   '#22C55E',
        accentGlow: 'rgba(34,197,94,0.3)',
        cardBg:   'rgba(20,30,50,0.6)',
        text:     '#F8FAFC',
        textMuted:'rgba(148,163,184,0.8)',
        gradient: ['#050A1A', '#071220', '#091A2A'] as const,
        danger:   '#EF4444',
        warning:  '#F59E0B',
        aqi: {
            good:       '#22C55E',
            moderate:   '#EAB308',
            sensitive:  '#F97316',
            unhealthy:  '#EF4444',
            veryBad:    '#A855F7',
            hazardous:  '#7F1D1D',
        }
    },
    
    // ── Farm: Warm Amber Harvest ──────────────────
    farm: {
        bg:       '#050A1A',
        accent:   '#F59E0B',
        accentGlow: 'rgba(245,158,11,0.3)',
        cardBg:   'rgba(20,30,50,0.6)',
        text:     '#F8FAFC',
        textMuted:'rgba(148,163,184,0.8)',
        gradient: ['#050A1A', '#0A0C1A', '#101020'] as const,
        good:     '#22C55E',
        bad:      '#EF4444',
        warn:     '#F59E0B',
    },
    
    // ── Astro: Deep Cosmic Purple ─────────────────
    astro: {
        bg:       '#05020F',
        accent:   '#A855F7',
        accentGlow: 'rgba(168,85,247,0.3)',
        cardBg:   'rgba(15,10,35,0.65)',
        text:     '#F3E8FF',
        textMuted:'rgba(200,160,255,0.6)',
        gradient: ['#0A0520', '#140A35', '#1E0F50'] as const,
    },
    
    // ── Tab Bar ───────────────────────────────────
    tabBar: {
        bg:       '#07080E',
        active:   '#3A82EE',
        inactive: 'rgba(120,130,160,0.5)',
    },
};

export const Spacing = {
    xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
};

export const Radius = {
    sm: 10, md: 16, lg: 20, xl: 28,
};

/**
 * Standard section header style
 */
export const SECTION_HEADER = {
    color: 'rgba(180,200,255,0.5)' as const,
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 2,
    textTransform: 'uppercase' as const,
    marginBottom: 12,
};

/**
 * Get AQI color based on value
 */
export function getAQIColor(value: number): string {
    if (value <= 50)  return Colors.earth.aqi.good;
    if (value <= 100) return Colors.earth.aqi.moderate;
    if (value <= 150) return Colors.earth.aqi.sensitive;
    if (value <= 200) return Colors.earth.aqi.unhealthy;
    if (value <= 300) return Colors.earth.aqi.veryBad;
    return Colors.earth.aqi.hazardous;
}

/**
 * Get magnitude color for seismic events
 */
export function getMagColor(mag: number): string {
    if (mag >= 6) return '#EF4444';
    if (mag >= 5) return '#F97316';
    if (mag >= 4) return '#EAB308';
    if (mag >= 3) return '#22C55E';
    return 'rgba(255,255,255,0.4)';
}

/**
 * Time-since helper
 */
export function timeSince(time: Date | string): string {
    const diff = Date.now() - new Date(time).getTime();
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    if (hours > 24) return `${Math.floor(hours / 24)}d ago`;
    if (hours > 0)  return `${hours}h ${mins}m ago`;
    return `${mins}m ago`;
}

/**
 * Bearing calculation between two coordinates
 */
export function getBearing(startLat: number, startLng: number, destLat: number, destLng: number): number {
    const toRad = (deg: number) => deg * Math.PI / 180;
    const toDeg = (rad: number) => rad * 180 / Math.PI;
    const startLatRad = toRad(startLat);
    const destLatRad  = toRad(destLat);
    const lngDiffRad  = toRad(destLng - startLng);
    const y = Math.sin(lngDiffRad) * Math.cos(destLatRad);
    const x = Math.cos(startLatRad) * Math.sin(destLatRad) 
              - Math.sin(startLatRad) * Math.cos(destLatRad) * Math.cos(lngDiffRad);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
