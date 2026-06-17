import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function CollectionDetailsScreen() {
    const router = useRouter();
    // 📥 Grab the folder title and pass the stringified recipes array from the previous tab
    const { title, recipes } = useLocalSearchParams<{ title: string; recipes: string }>();

    // Parse the recipes back into a real JavaScript array
    const parsedRecipes = recipes ? JSON.parse(recipes) : [];

    return (
        <View style={styles.safeArea}>
            {/* Header Nav Strip */}
            <View style={styles.headerRow}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{title}</Text>
                <View style={{ width: 40 }} /> {/* Layout balancer */}
            </View>

            {/* Recipes Grid/List */}
            <FlatList
                data={parsedRecipes}
                keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.recipeCard}
                        activeOpacity={0.9}
                        onPress={() => {
                            // 🚀 Navigates directly forward to the new dynamic recipe page file!
                            router.push({
                                pathname: `/recipe/${item.id}`
                            });
                        }}
                    >
                        {/* Recipe Main Card Thumbnail placeholder */}
                        <View style={styles.thumbnailPlaceholder}>
                            <Ionicons name="restaurant" size={32} color="#DECBC0" />
                        </View>

                        {/* Text Information Info Block */}
                        <View style={styles.cardDetails}>
                            <Text style={styles.recipeTitle} numberOfLines={1}>{item.title}</Text>
                            <Text style={styles.recipeMeta}>
                                {item.prep_time_minutes + item.cook_time_minutes} mins total • {item.nutrition?.calories ?? 0} kcal
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#A49B8E" />
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="folder-open-outline" size={48} color="#D4CFC7" />
                        <Text style={styles.emptyText}>No recipes saved in this folder yet.</Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#FAF8F5', paddingTop: 60 },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    backBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1A1A1A',
        textTransform: 'capitalize',
    },
    listContent: { paddingHorizontal: 20, paddingBottom: 40 },
    recipeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderWidth: 1,
        borderColor: '#F0EAE1',
        borderRadius: 16,
        padding: 12,
        marginBottom: 12,
    },
    thumbnailPlaceholder: {
        width: 60,
        height: 60,
        backgroundColor: '#FAF8F5',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardDetails: {
        flex: 1,
        paddingHorizontal: 16,
    },
    recipeTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#2C2B26',
        marginBottom: 4,
    },
    recipeMeta: {
        fontSize: 13,
        color: '#7A7265',
    },
    emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 100, paddingHorizontal: 40 },
    emptyText: { textAlign: 'center', color: '#A49B8E', marginTop: 12, fontSize: 14 }
});