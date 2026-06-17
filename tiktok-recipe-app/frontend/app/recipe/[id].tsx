import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Platform, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/src/lib/supabase';

// Define a core list of standard household items in Singapore kitchens
const BASIC_PANTRY_ITEMS = [
    'water', 'salt', 'sugar', 'garlic', 'chili oil', 'sesame oil',
    'pepper', 'cooking oil', 'soy sauce', 'light soy sauce', 'dark soy sauce'
];

// Helper to cleanly format quantity + unit safely handling nulls/undefined
const formatIngredientQuantity = (amount: any, unit: any) => {
    const qty = amount ?? '';
    const u = unit ?? '';
    return `${qty} ${u}`.trim();
};

// Helper logic to classify them dynamically
const processIngredientsForGrocery = (recipeIngredients: any[]) => {
    return recipeIngredients.map(item => {
        const nameText = item.name || item.ingredient_name || '';
        const isBasic = BASIC_PANTRY_ITEMS.some(pantryItem =>
            nameText.toLowerCase().includes(pantryItem)
        );

        return {
            ...item,
            name: nameText,
            isBasic: isBasic,
            isSelected: !isBasic,
            // Track base/original numerical amount for scaling calculations
            baseAmount: item.amount !== undefined ? parseFloat(item.amount) : null
        };
    });
};

export default function RecipeDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();

    const [extractedRecipe, setExtractedRecipe] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'INGREDIENTS' | 'EQUIPMENT' | 'INSTRUCTIONS'>('INGREDIENTS');
    const [showNutritionDrawer, setShowNutritionDrawer] = useState(false);

    // 🛒 GROCERY DRAWER STATE MANAGEMENT
    const [isGrocerySheetOpen, setIsGrocerySheetOpen] = useState(false);
    const [servingCount, setServingCount] = useState(2);
    const [groceryIngredients, setGroceryIngredients] = useState<any[]>([]);

    useEffect(() => {
        const fetchRecipeDetails = async () => {
            if (!id) return;
            try {
                const { data, error } = await supabase
                    .from('recipes')
                    .select('*')
                    .eq('id', id)
                    .single();

                if (error) {
                    console.error('Fetch error:', error);
                    return;
                }
                if (data) {
                    setExtractedRecipe(data);
                }
            } catch (err) {
                console.error("Failed to fetch recipe detail", err);
            }
        };

        fetchRecipeDetails();
    }, [id]);

    // 🛒 OPEN & INITIALIZE METHOD
    const handleOpenGrocerySheet = () => {
        if (extractedRecipe?.ingredients && extractedRecipe.ingredients.length > 0) {
            const processed = processIngredientsForGrocery(extractedRecipe.ingredients);
            setGroceryIngredients(processed);
            setServingCount(2);
            setIsGrocerySheetOpen(true);
        }
    };

    // 🛒 HANDLES SERVING QUANTITY MULTIPLIER MATH WITH UNITS PRESERVED
    const handleScaleServings = (type: 'increment' | 'decrement') => {
        let newCount = servingCount;
        if (type === 'increment') newCount += 1;
        if (type === 'decrement' && servingCount > 1) newCount -= 1;

        const baseServings = 2;
        const multiplier = newCount / baseServings;
        setServingCount(newCount);

        const scaledIngredients = groceryIngredients.map((item) => {
            if (item.baseAmount === null || isNaN(item.baseAmount)) return item;
            const scaledValue = parseFloat((item.baseAmount * multiplier).toFixed(2));
            return { ...item, amount: scaledValue };
        });

        setGroceryIngredients(scaledIngredients);
    };

    // 🛒 BULK UPLOAD SELECTIONS TO SUPABASE SCHEMA
    const addSelectedToGroceryList = async () => {
        try {
            const finalFiltered = groceryIngredients.filter(item => item.isSelected);

            if (finalFiltered.length === 0) {
                setIsGrocerySheetOpen(false);
                return;
            }

            const itemsToInsert = finalFiltered.map(item => ({
                recipe_id: id,
                item_name: item.name,
                quantity: formatIngredientQuantity(item.amount, item.unit) || 'as needed',
                is_completed: false
            }));

            const { error } = await supabase
                .from('grocery_lists')
                .insert(itemsToInsert);

            if (error) throw error;

            setIsGrocerySheetOpen(false);
            console.log("🛒 Selected items loaded into grocery records!");
        } catch (err) {
            console.error("❌ Failed saving shopping lines down to database schema:", err);
        }
    };

    const toggleCheckboxState = (index: number) => {
        const updated = [...groceryIngredients];
        updated[index].isSelected = !updated[index].isSelected;
        setGroceryIngredients(updated);
    };

    // 🛒 COMPUTED BUTTON TEXT LOGIC
    const getSubmitButtonText = () => {
        const totalCount = groceryIngredients.length;
        const checkedCount = groceryIngredients.filter(item => item.isSelected).length;

        const totalMain = groceryIngredients.filter(item => !item.isBasic).length;
        const checkedMain = groceryIngredients.filter(item => !item.isBasic && item.isSelected).length;
        const checkedBasic = groceryIngredients.filter(item => item.isBasic && item.isSelected).length;

        if (checkedCount === 0) {
            return "select items to add";
        }
        if (checkedCount === totalCount) {
            return "add all ingredients";
        }
        // State: All main ingredients checked AND zero basic pantry items checked
        if (checkedMain === totalMain && checkedBasic === 0) {
            return "add without basic ingredients";
        }

        return `add ${checkedCount} ingredient${checkedCount > 1 ? 's' : ''}`;
    };

    if (!extractedRecipe) {
        return (
            <View style={{ flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center' }}>
                <Text>Loading...</Text>
            </View>
        );
    }

    const basicItems = groceryIngredients.filter(item => item.isBasic);

    return (
        <View style={styles.fullScreenRecipeContent}>
            <ScrollView
                style={{ flex: 1, width: '100%', paddingHorizontal: 20 }}
                contentContainerStyle={{ paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
            >
                {/* NAVIGATION PANEL */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <TouchableOpacity onPress={() => router.back()} style={{ paddingVertical: 4, paddingRight: 16 }}>
                        <Ionicons name="close" size={26} color="#000" />
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', gap: 20 }}>
                        <TouchableOpacity><Ionicons name="create-outline" size={22} color="#000" /></TouchableOpacity>
                        <TouchableOpacity><Ionicons name="share-social-outline" size={22} color="#000" /></TouchableOpacity>
                        <TouchableOpacity><Ionicons name="ellipsis-vertical" size={22} color="#000" /></TouchableOpacity>
                    </View>
                </View>

                {/* MOCKUP IMAGE BLOCK */}
                <View style={{ width: '100%', height: 220, backgroundColor: '#F4F4F2', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 20, overflow: 'hidden' }}>
                    <Ionicons name="restaurant" size={48} color="#C4C4C0" />
                </View>

                {/* RECIPE TITLE */}
                <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#1A1A1A', textAlign: 'center', marginBottom: 8, paddingHorizontal: 10 }}>
                    {extractedRecipe.title}
                </Text>

                {/* METADATA COOK TIME */}
                <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginBottom: 20 }}>
                    <Ionicons name="time-outline" size={16} color="#666" />
                    <Text style={{ color: '#666', fontSize: 14, fontWeight: '500' }}>
                        {extractedRecipe.total_time || extractedRecipe.cook_time || '35 min'}
                    </Text>
                </View>

                {/* VIDEO BADGE LINK */}
                <TouchableOpacity style={{ flexDirection: 'row', backgroundColor: '#F5FDF9', borderWidth: 1, borderColor: '#E1F5EC', padding: 12, borderRadius: 12, justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 24 }}>
                    <Ionicons name="logo-tiktok" size={16} color="#000" />
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1A1A1A' }}>Watch cooking video</Text>
                </TouchableOpacity>

                {/* Nutrition Trigger */}
                <TouchableOpacity style={styles.viewNutritionBtn} onPress={() => setShowNutritionDrawer(true)}>
                    <Ionicons name="stats-chart-outline" size={18} color="#A06B52" />
                    <Text style={styles.viewNutritionText}>View Nutrition per Serving</Text>
                </TouchableOpacity>

                {/* INTERACTIVE TAB NAV SYSTEM */}
                <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E5E5E5', marginBottom: 20, marginTop: 14 }}>
                    {(['INGREDIENTS', 'EQUIPMENT', 'INSTRUCTIONS'] as const).map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            onPress={() => setActiveTab(tab)}
                            style={{ flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: activeTab === tab ? 2 : 0, borderBottomColor: '#1A1A1A' }}
                        >
                            <Text style={{ fontSize: 13, fontWeight: activeTab === tab ? 'bold' : '600', color: activeTab === tab ? '#1A1A1A' : '#8E8E93' }}>
                                {tab}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* SEGMENT CONTAINER RENDERING */}
                <View style={{ paddingBottom: 20 }}>
                    {activeTab === 'INGREDIENTS' && (
                        extractedRecipe.ingredients && extractedRecipe.ingredients.length > 0 ? (
                            extractedRecipe.ingredients.map((item: any, index: number) => (
                                <View key={index} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F8F6' }}>
                                    <Text style={{ fontSize: 16, color: '#333', flex: 1, lineHeight: 22 }}>
                                        <Text>• {formatIngredientQuantity(item.amount, item.unit)} </Text>
                                        <Text style={{ textTransform: 'capitalize' }}>{item.name}</Text>
                                    </Text>
                                </View>
                            ))
                        ) : (
                            <Text style={{ color: '#888', fontStyle: 'italic' }}>No ingredients found.</Text>
                        )
                    )}

                    {activeTab === 'EQUIPMENT' && (
                        <Text style={{ color: '#888', fontStyle: 'italic', textAlign: 'center', marginTop: 16 }}>
                            Equipment breakdown details coming soon!
                        </Text>
                    )}

                    {activeTab === 'INSTRUCTIONS' && (
                        extractedRecipe.instructions && extractedRecipe.instructions.length > 0 ? (
                            extractedRecipe.instructions.map((step: string, index: number) => (
                                <View key={index} style={{ flexDirection: 'row', marginBottom: 20, alignItems: 'flex-start' }}>
                                    <View style={{ backgroundColor: '#F0F0F2', borderRadius: 8, width: 26, height: 26, justifyContent: 'center', alignItems: 'center', marginRight: 14, marginTop: 2 }}>
                                        <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#555' }}>{index + 1}</Text>
                                    </View>
                                    <Text style={{ fontSize: 16, color: '#333', flex: 1, lineHeight: 24 }}>{step}</Text>
                                </View>
                            ))
                        ) : (
                            <Text style={{ color: '#888', fontStyle: 'italic' }}>No cooking instructions found.</Text>
                        )
                    )}
                </View>

                {/* FOOTER TRIGGER */}
                {activeTab === 'INGREDIENTS' && extractedRecipe.ingredients && (
                    <TouchableOpacity style={styles.addIngredientsMainBtn} onPress={handleOpenGrocerySheet} activeOpacity={0.9}>
                        <Ionicons name="cart-outline" size={20} color="#FFF" />
                        <Text style={styles.addIngredientsMainBtnText}>Add to groceries</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>

            {/* Nutrition Information Sheet */}
            {showNutritionDrawer && (
                <View style={styles.nutritionDrawerOverlay}>
                    <TouchableOpacity style={styles.nutritionDismissSpacer} onPress={() => setShowNutritionDrawer(false)} />
                    <View style={styles.nutritionSheet}>
                        <View style={styles.sheetHandle} />
                        <View style={styles.sheetHeader}>
                            <Text style={styles.sheetHeaderTitle}>Nutrition Information</Text>
                            <Text style={styles.sheetHeaderSub}>Estimated values per single serving</Text>
                        </View>
                        <View style={styles.macroGrid}>
                            <View style={styles.macroCard}><Text style={styles.macroVal}>{extractedRecipe?.nutrition?.calories ?? 0}</Text><Text style={styles.macroLbl}>Calories (kcal)</Text></View>
                            <View style={styles.macroCard}><Text style={styles.macroVal}>{extractedRecipe?.nutrition?.protein_g ?? 0}g</Text><Text style={styles.macroLbl}>Protein</Text></View>
                            <View style={styles.macroCard}><Text style={styles.macroVal}>{extractedRecipe?.nutrition?.carbohydrates_g ?? 0}g</Text><Text style={styles.macroLbl}>Carbs</Text></View>
                            <View style={styles.macroCard}><Text style={styles.macroVal}>{extractedRecipe?.nutrition?.fats_g ?? 0}g</Text><Text style={styles.macroLbl}>Fats</Text></View>
                        </View>
                        <View style={styles.microRow}>
                            <Text style={styles.microName}>Sodium</Text>
                            <Text style={styles.microValue}>{extractedRecipe?.nutrition?.sodium_mg ?? 0} mg</Text>
                        </View>
                        <TouchableOpacity style={styles.closeSheetBtn} onPress={() => setShowNutritionDrawer(false)}>
                            <Text style={styles.closeSheetBtnText}>Close Panel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* 🛒 INTERACTIVE GROCERY SELECTION POPUP MODAL */}
            <Modal visible={isGrocerySheetOpen} animationType="slide" transparent={true} onRequestClose={() => setIsGrocerySheetOpen(false)}>
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setIsGrocerySheetOpen(false)} />
                    <View style={styles.grocerySheetContent}>
                        <View style={styles.sheetHandle} />
                        <View style={{ marginBottom: 18 }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={styles.grocerySheetTitle}>Add to groceries?</Text>
                                <TouchableOpacity onPress={() => setIsGrocerySheetOpen(false)}>
                                    <Ionicons name="close" size={24} color="#555" />
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.grocerySheetSubtitle}>
                                Select the ingredients you want to buy for <Text style={{ fontWeight: '700' }}>{extractedRecipe.title}</Text>
                            </Text>
                        </View>

                        {/* Serving Multiplier */}
                        <View style={styles.servingsControlRow}>
                            <Text style={styles.servingsLabelText}>For <Text style={{ fontWeight: 'bold' }}>{servingCount}</Text> servings</Text>
                            <View style={styles.servingsStepperGroup}>
                                <TouchableOpacity onPress={() => handleScaleServings('decrement')} style={styles.stepperBtn}>
                                    <Ionicons name="remove" size={20} color="#1A1A1A" />
                                </TouchableOpacity>
                                <View style={styles.stepperDivider} />
                                <TouchableOpacity onPress={() => handleScaleServings('increment')} style={styles.stepperBtn}>
                                    <Ionicons name="add" size={20} color="#1A1A1A" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                            {/* SECTION A: STANDARD INGREDIENTS */}
                            {groceryIngredients.map((item, originalIndex) => {
                                if (item.isBasic) return null;
                                return (
                                    <TouchableOpacity key={`std-${originalIndex}`} style={styles.itemRowCard} onPress={() => toggleCheckboxState(originalIndex)} activeOpacity={0.8}>
                                        <View style={styles.imgPlaceholderMini}><Ionicons name="leaf-outline" size={16} color="#A49B8E" /></View>
                                        <Text style={styles.itemNameText}>{item.name}</Text>
                                        <Text style={styles.itemQtyText}>{formatIngredientQuantity(item.amount, item.unit)}</Text>
                                        <View style={[styles.geometricBox, item.isSelected && styles.geometricBoxActive]}>
                                            {item.isSelected && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}

                            {/* SECTION B: BASIC HOUSEHOLD PANTRY ITEMS */}
                            {basicItems.length > 0 && (
                                <View style={{ marginTop: 16 }}>
                                    <Text style={styles.subSectionHeaderTitle}>Basic ingredients</Text>
                                    {groceryIngredients.map((item, originalIndex) => {
                                        if (!item.isBasic) return null;
                                        return (
                                            <TouchableOpacity key={`basic-${originalIndex}`} style={styles.itemRowCard} onPress={() => toggleCheckboxState(originalIndex)} activeOpacity={0.8}>
                                                <View style={styles.imgPlaceholderMini}><Ionicons name="water-outline" size={16} color="#C4C4C0" /></View>
                                                <Text style={styles.itemNameText}>{item.name}</Text>
                                                <Text style={styles.itemQtyText}>{formatIngredientQuantity(item.amount, item.unit) || 'as needed'}</Text>
                                                <View style={[styles.geometricBox, item.isSelected && styles.geometricBoxActive]}>
                                                    {item.isSelected && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            )}
                        </ScrollView>

                        {/* 🟩 CONSOLIDATED SMART ACTION BUTTON PANEL */}
                        <View>
                            <TouchableOpacity
                                style={[
                                    styles.confirmActionBtn,
                                    groceryIngredients.filter(i => i.isSelected).length === 0 && styles.disabledActionBtn
                                ]}
                                onPress={addSelectedToGroceryList}
                                disabled={groceryIngredients.filter(i => i.isSelected).length === 0}
                            >
                                <Text style={styles.confirmActionBtnText}>
                                    {getSubmitButtonText()}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    fullScreenRecipeContent: { flex: 1, backgroundColor: '#FFFFFF', paddingTop: Platform.OS === 'ios' ? 60 : 40 },
    viewNutritionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFF5F0', borderWidth: 1, borderColor: '#EBDCD3', borderRadius: 12, paddingVertical: 14, marginTop: 10 },
    viewNutritionText: { color: '#A06B52', fontWeight: '600', fontSize: 15 },
    nutritionDrawerOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.4)', justifyContent: 'flex-end', zIndex: 999 },
    nutritionDismissSpacer: { flex: 1 },
    nutritionSheet: { backgroundColor: '#FAF8F5', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 40, paddingTop: 12 },
    sheetHandle: { width: 40, height: 5, backgroundColor: '#E6DFD3', borderRadius: 3, alignSelf: 'center', marginBottom: 16 },
    sheetHeader: { marginBottom: 20 },
    sheetHeaderTitle: { fontSize: 20, fontWeight: 'bold', color: '#1A1A1A' },
    sheetHeaderSub: { fontSize: 14, color: '#A49B8E', marginTop: 2 },
    macroGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
    macroCard: { width: '48%', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#F0EAE1', borderRadius: 14, padding: 16, alignItems: 'center' },
    macroVal: { fontSize: 22, fontWeight: 'bold', color: '#2C2B26' },
    macroLbl: { fontSize: 13, color: '#7A7265', marginTop: 4 },
    microRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#F0EAE1', borderRadius: 12, padding: 14, marginBottom: 24 },
    microName: { fontSize: 15, color: '#2C2B26', fontWeight: '500' },
    microValue: { fontSize: 15, color: '#7A7265', fontWeight: '600' },
    closeSheetBtn: { backgroundColor: '#A06B52', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
    closeSheetBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
    addIngredientsMainBtn: { flexDirection: 'row', backgroundColor: '#A06B52', borderRadius: 14, paddingVertical: 16, justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 10 },
    addIngredientsMainBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.4)', justifyContent: 'flex-end' },
    grocerySheetContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: Platform.OS === 'ios' ? 40 : 24 },
    grocerySheetTitle: { fontSize: 22, fontWeight: 'bold', color: '#1A1A1A' },
    grocerySheetSubtitle: { fontSize: 14, color: '#7A7265', marginTop: 4, lineHeight: 20 },
    servingsControlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FAF8F5', borderWidth: 1, borderColor: '#F0EAE1', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 16 },
    servingsLabelText: { fontSize: 15, color: '#2C2B26' },
    servingsStepperGroup: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E6DFD3', borderRadius: 8 },
    stepperBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
    stepperDivider: { width: 1, height: 20, backgroundColor: '#E6DFD3' },
    subSectionHeaderTitle: { fontSize: 16, fontWeight: 'bold', color: '#1A1A1A', marginTop: 16, marginBottom: 10 },
    itemRowCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F8F6' },
    imgPlaceholderMini: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#FAF8F5', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    itemNameText: { flex: 1, fontSize: 16, fontWeight: '500', color: '#2C2B26', textTransform: 'capitalize' },
    itemQtyText: { fontSize: 14, color: '#7A7265', marginRight: 16 },
    geometricBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#C8B195', justifyContent: 'center', alignItems: 'center' },
    geometricBoxActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
    confirmActionBtn: { backgroundColor: '#4CAF50', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
    confirmActionBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, textTransform: 'lowercase' },
    disabledActionBtn: { backgroundColor: '#C4C4C0' }
});