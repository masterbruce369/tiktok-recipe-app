import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Platform, Linking, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/src/lib/supabase';

interface GroceryItem {
    id: number;
    item_name: string;
    quantity: string;
    is_completed: boolean;
    linkedIds: number[];
}

interface RecipeGroup {
    title: string;
    servings: number;
}

// Helper to clean ingredient text into a safe NTUC FairPrice search query
const generateFairPriceUrl = (itemName: string): string => {
    // 1. Remove weights, measurements, and special symbols using regex patterns
    let cleanQuery = itemName
        .toLowerCase()
        .replace(/[\d.]+/g, '') // Strips all raw numbers (e.g., "0.3", "300")
        .replace(/\b(g|kg|ml|l|tbsp|tsp|pcs|pc|cup|cups|pack|packs|bag|bags|oz|lb|lbs)\b/gi, '') // Strips metrics
        .replace(/\s+/g, ' ') // Collapses multi-spaces down to single spaces
        .trim();

    // 2. Format into web-safe URL parameters
    const encodedIngredient = encodeURIComponent(cleanQuery);

    // 3. Return the complete FairPrice query link
    return `https://www.fairprice.com.sg/search?query=${encodedIngredient}`;
};

export default function GroceriesScreen() {
    const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
    const [recipeGroups, setRecipeGroups] = useState<RecipeGroup[]>([]);
    const [isDropdownExpanded, setIsDropdownExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    useFocusEffect(
        useCallback(() => {
            const fetchGroceryData = async () => {
                try {
                    setIsLoading(true);
                    const { data, error } = await supabase
                        .from('grocery_lists')
                        .select(`
                            id,
                            item_name,
                            quantity,
                            is_completed,
                            recipes (
                                id,
                                title
                            )
                        `)
                        .order('created_at', { ascending: false });

                    if (error) throw error;

                    if (data) {
                        // 📂 Step 1: Dynamic aggregation for Recipe Dropdown Strip
                        const recipeMap = new Map<string, number>();
                        data.forEach((row: any) => {
                            const title = Array.isArray(row.recipes)
                                ? row.recipes[0]?.title
                                : row.recipes?.title;
                            if (title) recipeMap.set(title, 2);
                        });

                        const compiledRecipes: RecipeGroup[] = Array.from(recipeMap.entries()).map(([title, servings]) => ({
                            title,
                            servings
                        }));
                        setRecipeGroups(compiledRecipes);

                        // 🧮 Step 2: Dynamic Ingredient Aggregation Engine
                        const aggregatedMap = new Map<string, any>();

                        data.forEach((row: any) => {
                            const cleanName = row.item_name.trim().toLowerCase();
                            const quantityStr = row.quantity ? row.quantity.toString().trim() : '';
                            const numericMatch = quantityStr.match(/^[\d.]+/);

                            const quantityValue = numericMatch ? parseFloat(numericMatch[0]) : 0;
                            const unitPart = numericMatch ? quantityStr.replace(/^[\d.]+/, '').trim() : quantityStr;

                            const compositeKey = `${cleanName}_${unitPart.toLowerCase()}`;

                            if (aggregatedMap.has(compositeKey)) {
                                const existingItem = aggregatedMap.get(compositeKey);
                                if (quantityValue > 0 && existingItem.hasNumericValue) {
                                    existingItem.numericTotal += quantityValue;
                                    existingItem.quantity = `${parseFloat(existingItem.numericTotal.toFixed(2))} ${unitPart}`;
                                }
                                existingItem.linkedIds.push(row.id);
                                if (!row.is_completed) {
                                    existingItem.is_completed = false;
                                }
                            } else {
                                aggregatedMap.set(compositeKey, {
                                    id: row.id,
                                    item_name: row.item_name,
                                    quantity: quantityStr || 'as needed',
                                    is_completed: row.is_completed,
                                    numericTotal: quantityValue,
                                    hasNumericValue: quantityValue > 0,
                                    linkedIds: [row.id]
                                });
                            }
                        });

                        setGroceryItems(Array.from(aggregatedMap.values()));
                    }
                } catch (error) {
                    console.error("Failed fetching structural grocery database records:", error);
                } finally {
                    setIsLoading(false);
                }
            };

            fetchGroceryData();
        }, [])
    );

    const openRetailStoreBridge = async (itemName: string) => {
        const targetUrl = generateFairPriceUrl(itemName);

        try {
            // Bypassing canOpenURL completely for standard web protocols 
            // This ensures compatibility inside Expo Go and simulators!
            await Linking.openURL(targetUrl);
            console.log("Successfully launched retail bridge:", targetUrl);

        } catch (error) {
            console.error("Deep Link Handoff Failure:", error);
            Alert.alert(
                "Connection Error",
                "Something went wrong while handing off your ingredient query to FairPrice."
            );
        }
    };

    const toggleCheckItem = async (item: GroceryItem) => {
        const targetIds = item.linkedIds || [item.id];
        const newStatus = !item.is_completed;

        try {
            // Optimistic UI updates (moves item instantly in client view)
            setGroceryItems(prev =>
                prev.map(gItem =>
                    gItem.id === item.id ? { ...gItem, is_completed: newStatus } : gItem
                )
            );

            const { error } = await supabase
                .from('grocery_lists')
                .update({ is_completed: newStatus })
                .in('id', targetIds);

            if (error) throw error;
        } catch (error) {
            console.error("Failed handling multi-row synchronization update:", error);
            setGroceryItems(prev =>
                prev.map(gItem =>
                    gItem.id === item.id ? { ...gItem, is_completed: !newStatus } : gItem
                )
            );
        }
    };

    // ✂️ SPLIT ARRAYS FOR UNCOMPLETED VS COMPLETED ITEMS
    const activeItems = groceryItems.filter(item => !item.is_completed);
    const completedItems = groceryItems.filter(item => item.is_completed);

    // 🧱 COMPILE DATA SOURCE WITH AN EMBEDDED SEPARATOR INDICATOR
    const combinedListData = [
        ...activeItems,
        ...(completedItems.length > 0 ? [{ id: -1, isSeparator: true } as any] : []),
        ...completedItems
    ];

    return (
        <View style={styles.container}>
            {/* Header Title Section */}
            <View style={styles.headerRow}>
                <Text style={styles.headerTitle}>Groceries</Text>
                <TouchableOpacity>
                    <Ionicons name="ellipsis-vertical" size={22} color="#1A1A1A" />
                </TouchableOpacity>
            </View>

            {/* Accordion Recipe Collapse Strip */}
            <View style={styles.dropdownContainer}>
                <TouchableOpacity
                    style={styles.recipeStrip}
                    onPress={() => setIsDropdownExpanded(!isDropdownExpanded)}
                    activeOpacity={0.8}
                >
                    <Text style={styles.recipeStripText}>For {recipeGroups.length} recipes</Text>
                    <Ionicons name={isDropdownExpanded ? "chevron-up" : "chevron-down"} size={18} color="#A06B52" />
                </TouchableOpacity>

                {isDropdownExpanded && recipeGroups.length > 0 && (
                    <View style={styles.dropdownContentBlock}>
                        {recipeGroups.map((recipe, index) => (
                            <View key={index} style={styles.dropdownItemRow}>
                                <View style={styles.dropdownItemLeft}>
                                    <View style={styles.miniVideoAvatar}>
                                        <Ionicons name="logo-tiktok" size={12} color="#FFF" />
                                    </View>
                                    <Text style={styles.dropdownRecipeTitle} numberOfLines={1}>{recipe.title}</Text>
                                </View>
                                <View style={styles.dropdownServingsBadge}>
                                    <Text style={styles.dropdownServingsText}>{recipe.servings} servings</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}
            </View>

            {isLoading ? (
                <ActivityIndicator size="large" color="#A06B52" style={{ marginTop: 40 }} />
            ) : (
                <FlatList
                    data={combinedListData}
                    keyExtractor={(item, index) => item.id === -1 ? 'separator' : item.id.toString() + index}
                    contentContainerStyle={styles.listContent}
                    renderItem={({ item }) => {
                        // 🟩 RENDER THE "DONE" SEPARATOR LINE
                        if (item.isSeparator) {
                            return (
                                <View style={styles.doneSeparatorContainer}>
                                    <View style={styles.separatorLine} />
                                    <Text style={styles.doneSeparatorText}>Done</Text>
                                    <View style={styles.separatorLine} />
                                </View>
                            );
                        }

                        // 🟩 RENDER REGULAR INGREDIENT CARDS
                        return (
                            <View style={styles.itemRow}>
                                <View style={styles.itemLeftBlock}>
                                    <View style={styles.avatarPlaceholder}>
                                        <Ionicons name="restaurant-outline" size={14} color="#A49B8E" />
                                    </View>
                                    <Text style={[styles.itemName, item.is_completed && styles.itemNameChecked]}>
                                        {item.item_name}
                                    </Text>
                                </View>

                                <View style={styles.itemRightBlock}>
                                    {item.quantity !== '' && (
                                        <View style={styles.qtyBadge}>
                                            <Text style={styles.qtyText}>{item.quantity}</Text>
                                        </View>
                                    )}
                                    {/* 🛒 RETAIL BRIDGE: Launching deep link search requests on uncompleted ingredients */}
                                    {!item.is_completed && (
                                        <TouchableOpacity
                                            onPress={() => openRetailStoreBridge(item.item_name)} // 👈 Connected to Day 25 handler
                                            style={styles.retailSearchButton}
                                            activeOpacity={0.7}
                                        >
                                            <Ionicons name="cart" size={18} color="#A06B52" />
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity onPress={() => toggleCheckItem(item)}>
                                        <Ionicons
                                            name={item.is_completed ? "checkbox" : "square-outline"}
                                            size={24}
                                            color={item.is_completed ? "#A06B52" : "#D4CFC7"}
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    }}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="cart-outline" size={48} color="#D4CFC7" />
                            <Text style={styles.emptyText}>Your grocery list is empty. Add ingredients from your saved recipes!</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAF8F5', paddingTop: Platform.OS === 'ios' ? 60 : 40 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12 },
    headerTitle: { fontSize: 26, fontWeight: 'bold', color: '#1A1A1A' },
    dropdownContainer: { backgroundColor: '#FFF5F0', borderBottomWidth: 1, borderBottomColor: '#F3ECE3', width: '100%' },
    recipeStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20 },
    recipeStripText: { color: '#A06B52', fontWeight: '700', fontSize: 15 },
    dropdownContentBlock: { paddingHorizontal: 20, paddingBottom: 14, gap: 12 },
    dropdownItemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    dropdownItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    miniVideoAvatar: { width: 28, height: 28, borderRadius: 6, backgroundColor: '#000000', justifyContent: 'center', alignItems: 'center' },
    dropdownRecipeTitle: { fontSize: 14, fontWeight: '600', color: '#2C2B26', flex: 1 },
    dropdownServingsBadge: { backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: '#F0EAE1' },
    dropdownServingsText: { fontSize: 12, fontWeight: '600', color: '#7A7265' },

    // Main Ingredients Layout
    listContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
    itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#F0EAE1' },
    itemLeftBlock: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    avatarPlaceholder: { width: 36, height: 36, backgroundColor: '#FAF8F5', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    itemName: { fontSize: 15, fontWeight: '500', color: '#2C2B26', flex: 1, textTransform: 'capitalize' },
    itemNameChecked: { textDecorationLine: 'line-through', color: '#A49B8E' },
    itemRightBlock: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    qtyBadge: { backgroundColor: '#FAF8F5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: '#E6DFD3' },
    qtyText: { fontSize: 13, color: '#7A7265', fontWeight: '600' },

    // 🟢 "DONE" DIVIDER STYLES
    doneSeparatorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 16,
        gap: 12,
        width: '100%',
    },
    separatorLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E6DFD3',
    },
    doneSeparatorText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#4CAF50', // Duolingo green aesthetic to highlight completeness
        textTransform: 'capitalize',
    },
    retailSearchButton: {
        backgroundColor: '#FFF5F0', // Soft tint matching your dropdown strip theme
        padding: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#F3ECE3',
        justifyContent: 'center',
        alignItems: 'center',
    },

    emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 100, paddingHorizontal: 40 },
    emptyText: { textAlign: 'center', color: '#A49B8E', marginTop: 12, fontSize: 14, lineHeight: 20 }
});