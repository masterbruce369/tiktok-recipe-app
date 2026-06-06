// app/+not-found.tsx
import React from 'react';
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Colors, LayoutTokens } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';

export default function NotFoundScreen() {
    return (
        <>
            {/* 🛠️ Dynamically modifies the native navigation header for this screen */}
            <Stack.Screen options={{ title: 'Oops!', headerTitleAlign: 'center' }} />

            <View style={styles.container}>
                <Ionicons
                    name="alert-circle-outline"
                    size={64}
                    color={Colors.light.accent}
                    style={styles.icon}
                />

                <Text style={styles.title}>This path doesn't exist.</Text>
                <Text style={styles.subtitle}>
                    Gruberoo couldn't find the page you were looking for.
                </Text>

                {/* 🔄 Link button that safely routes back to your home tab */}
                <Link href="/(tabs)/collections" asChild>
                    <TouchableOpacity style={styles.linkButton} activeOpacity={0.8}>
                        <Text style={styles.linkText}>Go back to Collections</Text>
                    </TouchableOpacity>
                </Link>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: LayoutTokens.paddingMedium,
        backgroundColor: Colors.light.background,
    },
    icon: {
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.light.text,
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        color: '#7A7265',
        textAlign: 'center',
        marginBottom: 24,
        paddingHorizontal: 20,
    },
    linkButton: {
        backgroundColor: Colors.light.text, // Heavy dark contrast button matching your theme layout
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: LayoutTokens.borderRadius,
    },
    linkText: {
        color: Colors.light.background,
        fontSize: 15,
        fontWeight: 'bold',
    },
});