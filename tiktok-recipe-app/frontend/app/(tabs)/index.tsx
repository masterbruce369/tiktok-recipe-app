import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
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
                ingredients: adminRecipe.ingredients || [],
                instructions: adminRecipe.instructions || [],
                equipment: adminRecipe.equipment || [],
                nutrition: adminRecipe.nutrition || {},
                source_url: adminRecipe.source_url || '',
                creator_handle: adminRecipe.creator_handle || null,
                origin_global_id: adminRecipe.id // Links back to admin origin for tracking/checking
            };

            // 3. Fire insertion statement to the personal 'recipes' table
            const { data, error } = await supabase
                .from('recipes')
                .insert([duplicatedRecipe])
                .select();

            if (error) throw error;

            // 4. Trigger Success Response Alert
            Alert.alert(
                "Saved!",
                "This recipe has been cloned to your collection! You can now freely edit its ingredients and steps.",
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
            {/* Example of how your Homepage Card would hook up to this function */}
            <FlatList
                data={[]} // This would map your admin global_feed dataset array from state
                renderItem={({ item }) => (
                    <View style={styles.recipeCard}>
                        <Text style={styles.recipeTitle}>{item}</Text>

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
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAF8F5' },
    recipeCard: { padding: 16, backgroundColor: '#FFF', marginBottom: 12, borderRadius: 12 },
    recipeTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
    saveButton: { flexDirection: 'row', backgroundColor: '#7A7265', padding: 10, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 6 },
    saveButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 }
});