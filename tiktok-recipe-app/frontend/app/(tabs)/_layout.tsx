// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';


export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: Colors.light.tint,
                tabBarInactiveTintColor: Colors.light.icon,
                // 🌟 Your choice: Pure solid white horizontal anchor at the base
                tabBarStyle: {
                    backgroundColor: Colors.light.cardBackground,
                    borderTopWidth: 1,
                    borderTopColor: Colors.light.border,
                    elevation: 0, // Removes Android shadow lines
                    shadowOpacity: 0, // Removes iOS shadow lines
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Feed',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? 'restaurant' : 'restaurant-outline'} size={22} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="collections"
                options={{
                    title: 'Collections',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? 'folder-open' : 'folder-outline'} size={22} color={color} />
                    ),
                }}
            />
            {/* 🛒 ADD GROCERIES EXPLICITLY HERE FOR UI CONTROL */}
            <Tabs.Screen
                name="groceries"
                options={{
                    title: 'Groceries',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? 'cart' : 'cart-outline'} size={22} color={color} />
                    ),
                }}
            />
        </Tabs>
    );
}