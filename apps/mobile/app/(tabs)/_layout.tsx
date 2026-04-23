import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { withLayoutContext } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';

const { Navigator } = createMaterialTopTabNavigator();
const MaterialTopTabs = withLayoutContext<any, typeof Navigator, any, any>(Navigator);

function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={22} style={{ marginBottom: 2 }} {...props} />;
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <MaterialTopTabs
      tabBarPosition="bottom"
      screenOptions={({route}) => ({
        tabBarActiveTintColor: 
            route.name === 'earth' ? '#22C55E' :
            route.name === 'farm'  ? '#F59E0B' :
            route.name === 'astro' ? '#A855F7' :
            '#3A82EE',
        tabBarInactiveTintColor: 'rgba(120,130,160,0.5)',
        tabBarStyle: {
          backgroundColor: '#050A1A',
          height: 65 + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: 'rgba(255,255,255,0.05)',
        },
        tabBarIndicatorStyle: {
          backgroundColor: 
            route.name === 'earth' ? '#22C55E' :
            route.name === 'farm'  ? '#F59E0B' :
            route.name === 'astro' ? '#A855F7' :
            '#3A82EE',
          top: 0,
          height: 2,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.5,
          textTransform: 'none',
          marginTop: 4,
        },
        swipeEnabled: true,
      })}>
      <MaterialTopTabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }: { color: string }) => <TabBarIcon name="cloud" color={color} />,
        }}
      />
      <MaterialTopTabs.Screen
        name="astro"
        options={{
          title: 'Astro',
          tabBarIcon: ({ color }: { color: string }) => <TabBarIcon name="moon-o" color={color} />,
        }}
      />
      <MaterialTopTabs.Screen
        name="earth"
        options={{
          title: 'Earth',
          tabBarIcon: ({ color }: { color: string }) => <TabBarIcon name="globe" color={color} />,
        }}
      />
      <MaterialTopTabs.Screen
        name="farm"
        options={{
          title: 'Farm',
          tabBarIcon: ({ color }: { color: string }) => <TabBarIcon name="leaf" color={color} />,
        }}
      />
      <MaterialTopTabs.Screen
        name="learn"
        options={{
          title: 'Learn',
          tabBarIcon: ({ color }: { color: string }) => <TabBarIcon name="book" color={color} />,
        }}
      />
    </MaterialTopTabs>
  );
}
