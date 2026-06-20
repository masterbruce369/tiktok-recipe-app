import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/src/lib/supabase';

// ==========================================
// 🛠️ 1. UTILITY FUNCTIONS (TOP OF FILE)
// ==========================================
function convertStringToMinutes(timeStr: string | number | null | undefined): number {
    if (!timeStr) return 0;
    if (typeof timeStr === 'number') return timeStr; // If admin table already parsed it to an int
    const regex = /(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/i;
    const matches = timeStr.match(regex);
    if (!matches) return 0;
    const hours = matches[1] ? parseInt(matches[1], 10) : 0;
    const minutes = matches[2] ? parseInt(matches[2], 10) : 0;
    return (hours * 60) + minutes;
}

// ==========================================
// 🏠 MAIN HOMEPAGE COMPONENT
// ==========================================
export default function HomeScreen() {
    // 📡 Live state trackers for global feeding data matrices
    const [feedRecipes, setFeedRecipes] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    // ==========================================
    // 📥 FETCH GLOBAL FEED DATA ON MOUNT
    // ==========================================
    useEffect(() => {
        const fetchGlobalFeed = async () => {
            try {
                setIsLoading(true);

                // Pulls premium curated recipe columns from your public global_feed pool
                const { data, error } = await supabase
                    .from('global_feed')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (error) throw error;
                if (data) setFeedRecipes(data);

            } catch (error: any) {
                console.error("Failed to sync global discovery feed:", error);
                Alert.alert("Feed Offline", "Could not fetch the latest community recipes right now.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchGlobalFeed();
    }, []);

    // ==========================================
    // 💾 THE CLONE / SAVE HANDLER
    // ==========================================
    const handleSaveAdminRecipeToCollection = async (adminRecipe: any) => {
        try {
            // 1. Grab the active user session info to satisfy RLS security rule configurations
            const { data: { user }, error: authError } = await supabase.auth.getUser();
            if (authError || !user) {
                Alert.alert("Authentication Required", "Please log in or create an account to save custom recipes!");
                return;
            }

            // 2. Map the public feed data properties cleanly into the user's personal table scheme
            const duplicatedRecipe = {
                user_id: user.id, // Enforces private sandbox data isolation
                title: adminRecipe.title || 'Untitled Recipe',
                prep_time_minutes: convertStringToMinutes(adminRecipe.prep_time || adminRecipe.prep_time_minutes),
                cook_time_minutes: convertStringToMinutes(adminRecipe.cook_time || adminRecipe.cook_time_minutes),
                ingredients: adminRecipe.ingredients || [], // Matches JSONB formats cleanly
                instructions: adminRecipe.instructions || [], // Matches text[] string array mapping structures
                equipment: adminRecipe.equipment || [],
                nutrition: adminRecipe.nutrition || {},
                source_url: adminRecipe.source_url || '',
                creator_handle: adminRecipe.creator_handle || null,
                origin_global_id: adminRecipe.id // Links back to admin origin for tracking/checking
            };

            console.log('🔄 Cloning admin row blueprint to user profiles sandbox:', duplicatedRecipe);

            // 3. Fire insertion statement to the personal 'recipes' table
            const { error } = await supabase
                .from('recipes')
                .insert([duplicatedRecipe]);

            if (error) throw error;

            // 4. Trigger Success Response Alert
            Alert.alert(
                "Saved!",
                `"${duplicatedRecipe.title}" has been cloned to your collection! You can now freely edit its ingredients and steps.`,
                [{ text: "Awesome" }]
            );

        } catch (error: any) {
            console.error("Cloning operation failed:", error);
            Alert.alert("Save Error", error.message || "Failed to add recipe to your collection.");
        }
    };

    // ==========================================
    // 🎨 RENDER INTERFACE LAYER
    // ==========================================
    return (
        <View style={styles.container}>
            {isLoading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color="#7A7265" />
                    <Text style={styles.loadingText}>Loading curated feed...</Text>
                </View>
            ) : (
                <FlatList
                    data={feedRecipes} // 🔌 Fed directly from live database state now
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.listContainer}
                    renderItem={({ item }) => (
                        <View style={styles.recipeCard}>
                            <View style={styles.cardHeader}>
                                <Text style={styles.recipeTitle}>{item.title}</Text>
                                {item.creator_handle && (
                                    <Text style={styles.creatorTag}>{item.creator_handle}</Text>
                                )}
                            </View>

                            <Text style={styles.recipeMeta}>
                                ⏱️ {convertStringToMinutes(item.prep_time) + convertStringToMinutes(item.cook_time)} mins total
                            </Text>

                            {/* THE BUTTON THE USER TAPS TO CLONE THE DATA */}
                            <TouchableOpacity
                                style={styles.saveButton}
                                onPress={() => handleSaveAdminRecipeToCollection(item)}
                            >
                                <Ionicons name="bookmark" size={18} color="#FFF" />
                                <Text style={styles.saveButtonText}>Save to My Cookbook</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Ionicons name="restaurant-outline" size={48} color="#A49B8E" />
                            <Text style={styles.emptyText}>No curated recipes available right now.</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAF8F5' },
    listContainer: { padding: 16 },
    recipeCard: { padding: 16, backgroundColor: '#FFF', marginBottom: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E6DFD3' },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
    recipeTitle: { fontSize: 18, fontWeight: 'bold', color: '#2C2B26', flex: 1, marginRight: 8 },
    creatorTag: { fontSize: 12, color: '#7A7265', fontWeight: '600', backgroundColor: '#E6DFD3', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    recipeMeta: { fontSize: 13, color: '#A49B8E', marginBottom: 12 },
    saveButton: { flexDirection: 'row', backgroundColor: '#7A7265', padding: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 6 },
    saveButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, marginTop: 100 },
    loadingText: { marginTop: 12, color: '#7A7265', fontSize: 14, fontWeight: '500' },
    emptyText: { marginTop: 12, color: '#A49B8E', fontSize: 14, textAlign: 'center' }
});