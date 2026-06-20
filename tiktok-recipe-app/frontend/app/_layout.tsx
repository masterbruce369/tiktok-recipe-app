import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { supabase } from '@/src/lib/supabase';

export default function RootLayout() {
    const [initializing, setInitializing] = useState(true);
    const [session, setSession] = useState<any>(null);
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        // 1. Fetch initial session on startup
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setInitializing(false);
        });

        // 2. Continuous session changes listener
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (initializing) return;

        // Determine if the user is currently inside the (auth) group directory
        const inAuthGroup = segments[0] === '(auth)';

        if (!session && !inAuthGroup) {
            // 🛑 Redirect unauthenticated user to the login panel instantly
            router.replace('/(auth)/login');
        } else if (session && inAuthGroup) {
            // 🎉 Redirect logged-in user straight past auth into the core workspace tabs
            router.replace('/(tabs)');
        }
    }, [session, initializing, segments]);

    // Loading screen while verifying credentials
    if (initializing) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FAF8F5' }}>
                <ActivityIndicator size="large" color="#7A7265" />
            </View>
        );
    }

    // Standard Stack navigator layout configuration
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
        </Stack>
    );
}