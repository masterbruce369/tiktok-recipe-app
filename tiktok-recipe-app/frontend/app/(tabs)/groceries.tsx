import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/src/lib/supabase';

interface GroceryItem {
    name: string;
    amount: number | string;
    unit: string;
    category: string;
    checked: boolean;
}

export default function GroceriesScreen() {
    const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
    const [activeRecipeCount, setActiveRecipeCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);

    // 📥 Fetch all recipes marked 'in_grocery_list' and compile their items
    useFocusEffect(
        useCallback(() => {
            const compileGroceries = async () => {
                try {
                    setIsLoading(true);
                    const { data: { user } } = await supabase.auth.getUser();
                    if (!user) return;

                    // 1. Fetch recipes marked for shopping
                    const { data: recipes, error } = await supabase
                        .from('recipes')
                        .select('*')
                        .eq('user_id', user.id) //
                        .eq('in_grocery_list', true);

                    if (error) throw error;

                    if (!recipes || recipes.length === 0) {
                        setGroceryItems([]);
                        setActiveRecipeCount(0);
                        return;
                    }

                    setActiveRecipeCount(recipes.length);

                    // 2. Aggregate and parse ingredients array loop
                    let rawList: GroceryItem[] = [];
                    recipes.forEach((recipe: any) => {
                        const ingredients = recipe.ingredients || []; //
                        ingredients.forEach((ing: any) => {
                            rawList.push({
                                name: ing.name || 'Unknown Item',
                                amount: ing.amount || ing.quantity || '',
                                unit: ing.unit || '',
                                category: ing.category || 'Fruits & Vegetables', // Default fallback category
                                checked: false
                            });
                        });
                    });

                    // For Day 22, we display them direct. Future step: combine matching item quantities!
                    setGroceryItems(rawList);

                } catch (error) {
                    console.error("Failed compiling grocery checklist matrices:", error);
                } finally {
                    setIsLoading(false);
                }
            };

            compileGroceries();
        }, [])
    );

    // 🔄 Local checkbox toggle toggle function
    const toggleCheckItem = (index: number) => {
        const updated = [...groceryItems];
        updated[index].checked = !updated[index].checked;
        setGroceryItems(updated);
    };

    return (
        <View style={styles.container}>
            {/* Header Title Section */}
            <View style={styles.headerRow}>
                <Text style={styles.headerTitle}>Groceries</Text>
                <TouchableOpacity>
                    <Ionicons name="ellipsis-vertical" size={22} color="#1A1A1A" />
                </TouchableOpacity>
            </View>

            {/* Recipe Count Collapse Strip */}
            <View style={styles.recipeStrip}>
                <Text style={styles.recipeStripText}>For {activeRecipeCount} recipes</Text>
                <Ionicons name="chevron-down" size={16} color="#A06B52" />
            </View>

            {isLoading ? (
                <ActivityIndicator size="large" color="#A06B52" style={{ marginTop: 40 }} />
            ) : (
                <FlatList
                    data={groceryItems}
                    keyExtractor={(item, index) => index.toString()}
                    contentContainerStyle={styles.listContent}
                    renderItem={({ item, index }) => (
                        <View style={styles.itemRow}>
                            {/* Left Side: Thumbnail Placeholder & Name */}
                            <View style={styles.itemLeftBlock}>
                                <View style={styles.avatarPlaceholder}>
                                    <Ionicons name="restaurant-outline" size={14} color="#A49B8E" />
                                </View>
                                <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
                                    {item.name}
                                </Text>
                            </View>

                            {/* Right Side: Quantity Badge & Checkbox Custom Wrapper */}
                            <View style={styles.itemRightBlock}>
                                {item.amount !== '' && (
                                    <View style={styles.qtyBadge}>
                                        <Text style={styles.qtyText}>{item.amount} {item.unit}</Text>
                                    </View>
                                )}
                                <TouchableOpacity onPress={() => toggleCheckItem(index)}>
                                    <Ionicons
                                        name={item.checked ? "checkbox" : "square-outline"}
                                        size={22}
                                        color={item.checked ? "#A06B52" : "#D4CFC7"}
                                    /></TouchableOpacity></View></View>
                    )}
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
    container: { flex: 1, backgroundColor: '#FAF8F5', paddingTop: 60 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 16 },
    headerTitle: { fontSize: 26, fontWeight: 'bold', color: '#1A1A1A' },
    recipeStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF5F0', paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#F3ECE3' },
    recipeStripText: { color: '#A06B52', fontWeight: '600', fontSize: 15 },
    listContent: { paddingHorizontal: 20, paddingTop: 16 },
    itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#F0EAE1' },
    itemLeftBlock: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    avatarPlaceholder: { width: 36, height: 36, backgroundColor: '#FAF8F5', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    itemName: { fontSize: 15, fontWeight: '500', color: '#2C2B26', flex: 1 },
    itemNameChecked: { textDecorationLine: 'line-through', color: '#A49B8E' },
    itemRightBlock: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    qtyBadge: { backgroundColor: '#FAF8F5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: '#E6DFD3' },
    qtyText: { fontSize: 13, color: '#7A7265', fontWeight: '600' },
    emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 100, paddingHorizontal: 40 },
    emptyText: { textAlign: 'center', color: '#A49B8E', marginTop: 12, fontSize: 14, lineHeight: 20 }
});