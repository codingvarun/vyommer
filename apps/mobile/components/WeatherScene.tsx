import React from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import LottieView from 'lottie-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

interface WeatherSceneProps {
    weatherCode: number;
    isDay: boolean;
}

const LOTTIE_MAP: Record<string, any> = {
    'rain': require('../assets/lottie/rain.json'),
    'snow': require('../assets/lottie/snow.json'),
    'stars': require('../assets/lottie/stars.json'),
    'clouds': require('../assets/lottie/clouds.json'),
    'clear': require('../assets/lottie/clear.json'),
};

export function WeatherScene({ weatherCode, isDay }: WeatherSceneProps) {
    let animation = 'clear';
    let gradientColors = ['#3A82EE', '#7DC0FF']; // Samsung style sunny

    if (!isDay) {
        gradientColors = ['#0F2027', '#2C5364']; // Night clear
        if (weatherCode <= 3) animation = 'stars';
    } else {
        if (weatherCode <= 1) {
            animation = 'clear';
            gradientColors = ['#3A82EE', '#7DC0FF'];
        } else if (weatherCode <= 3) {
            animation = 'clouds';
            gradientColors = ['#757F9A', '#D7DDE8'];
        }
    }

    // Precipitation Overrides
    if (weatherCode >= 51 && weatherCode <= 67) {
        animation = 'rain';
        gradientColors = isDay ? ['#2C3E50', '#3498DB'] : ['#1A252C', '#2C3E50'];
    } else if (weatherCode >= 71 && weatherCode <= 86) {
        animation = 'snow';
        gradientColors = isDay ? ['#E0EAFC', '#CFDEF3'] : ['#2C3E50', '#34495E'];
    } else if (weatherCode >= 95) {
        animation = 'rain'; // Thunderstorm
        gradientColors = ['#1C2833', '#2E4053'];
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={gradientColors as [string, string]}
                style={styles.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
            />
            
            {/* Lottie Animation Layer */}
            <LottieView
                source={LOTTIE_MAP[animation]}
                autoPlay
                loop
                style={styles.lottie}
                resizeMode="cover"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        zIndex: -1,
    },
    gradient: {
        ...StyleSheet.absoluteFillObject,
    },
    lottie: {
        width: width,
        height: height,
        position: 'absolute',
        top: 0,
        left: 0,
        opacity: 0.6,
    }
});
