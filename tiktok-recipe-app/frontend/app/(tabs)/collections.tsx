import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, FlatList, ActivityIndicator, Platform, KeyboardAvoidingView, ScrollView, Animated, Keyboard, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, LayoutTokens } from '@/constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from 'expo-router';
import { supabase } from '@/src/lib/supabase';

const BACKEND_API_URL = 'http://192.168.3.180:8000/api/extract';

function convertStringToMinutes(timeStr: string | null | undefined): number {
    if (!timeStr) return 0;

    // Looks for digits followed by 'h' (hours) or 'm' (minutes)
    const regex = /(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/i;
    const matches = timeStr.match(regex);

    if (!matches) return 0;

    const hours = matches[1] ? parseInt(matches[1], 10) : 0;
    const minutes = matches[2] ? parseInt(matches[2], 10) : 0;

    return (hours * 60) + minutes;
}

const ENGINEERING_STEPS = [
    'Connecting to video stream...',
    'Extracting audio transcripts...',
    'Structuring ingredients & steps...',
    'Finalizing recipe card...'
];

interface IngredientObject {
    name: string;
    amount?: number | null; // Changed to match your mock definition types cleanly
    unit?: string | null;
}

interface ExtractedRecipe {
    title: string;
    prep_time: string | null;
    cook_time: string | null;
    total_time: string | null;
    ingredients: IngredientObject[]; // Tied directly to our structure above
    steps: string[];
}

// 🎯 PLACE THE URL VALIDATOR RIGHT HERE (Outside the component)
const isValidRecipeUrl = (url: string): boolean => {
    if (!url) return false;
    const tiktokRegex = /^(https?:\/\/)?(www\.)?(vm\.tiktok\.com|vt\.tiktok\.com|tiktok\.com)\/.+$/i;
    return tiktokRegex.test(url.trim());
};

export default function CollectionsScreen() {
    const [showMiniMenu, setShowMiniMenu] = useState(false);
    const [showDrawer, setShowDrawer] = useState(false);
    const [selectedMode, setSelectedMode] = useState<'social' | 'website' | 'manual' | null>(null);
    const [tiktokUrl, setTiktokUrl] = useState('');

    const [isExtracting, setIsExtracting] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [extractedRecipe, setExtractedRecipe] = useState<ExtractedRecipe | null>(null);
    const [activeTab, setActiveTab] = useState<'INGREDIENTS' | 'EQUIPMENT' | 'INSTRUCTIONS'>('INGREDIENTS');

    const [myRecipes, setMyRecipes] = useState<any[]>([]);
    const [isLoadingCookbook, setIsLoadingCookbook] = useState(false);

    // ==========================================
    // 📥 2. DATABASE FETCH HOOK (Inside Component)
    // ==========================================
    useFocusEffect(
        useCallback(() => {
            const fetchMyRecipes = async () => {
                try {
                    setIsLoadingCookbook(true);

                    // 1. Grab current user context to query private sandbox data partitions
                    const { data: { user }, error: authError } = await supabase.auth.getUser();
                    if (authError || !user) return;

                    // 2. Query personal recipes table matching the user_id
                    const { data, error } = await supabase
                        .from('recipes')
                        .select('*')
                        .eq('user_id', user.id) // 🔐 Secure data isolation
                        .order('created_at', { ascending: false });

                    if (error) throw error;
                    if (data) setMyRecipes(data);

                } catch (error) {
                    console.error("Failed to fetch personal cookbook content:", error);
                } finally {
                    setIsLoadingCookbook(false);
                }
            };

            fetchMyRecipes();
        }, [])
    );

    // ==========================================
    // 🎯 3. DYNAMIC COUNTS & ARRAYS (Inside Component)
    // ==========================================
    const unsortedCount = myRecipes.length; // 🟢 Safe inside! Reads live state array length
    const dinnerIdeasCount = 0;             // 🟢 Safe inside! Placeholder for folder updates

    const liveCollections = [
        { id: '1', title: 'unsorted', count: unsortedCount },
        { id: '2', title: 'dinner ideas', count: dinnerIdeasCount },
    ];

    const navigation = useNavigation(); // 🚀 Get access to the navigation instance

    // ⚡ DYNAMICALLY HIDE BOTTOM TABS
    useEffect(() => {
        // 🚀 Talk directly to the local navigation instance since we are a direct child of <Tabs>
        navigation.setOptions({
            tabBarStyle: extractedRecipe
                ? { display: 'none' } // ❌ Snaps the tab bar out of existence instantly!
                : {
                    // 🍏 Replicates your exact _layout.tsx styles cleanly when bringing it back
                    backgroundColor: Colors.light.cardBackground,
                    borderTopWidth: 1,
                    borderTopColor: Colors.light.border,
                    elevation: 0,
                    shadowOpacity: 0,
                    display: 'flex',
                }
        });

        // Cleanup: Make sure if the user leaves the tab entirely, the settings reset cleanly
        return () => {
            navigation.setOptions({ tabBarStyle: undefined });
        };
    }, [extractedRecipe, navigation]);

    const [showSuccessBanner, setShowSuccessBanner] = useState(false);
    const bannerOpacity = useRef(new Animated.Value(0)).current;

    const closeDrawer = () => {
        setShowDrawer(false);
        setSelectedMode(null);
        setTiktokUrl('');
        setIsExtracting(false);
        setCurrentStepIndex(0);
    };

    const handleOpenRecipeExtractor = () => {
        setShowMiniMenu(false);
        setSelectedMode('social');
        setShowDrawer(true);
    };

    // 🧠 Day 12: Async Live Network Extraction Function
    const handleStartExtraction = async () => {
        // 🚀 GUARDRAIL 1: Instant URL Structure Check
        if (!isValidRecipeUrl(tiktokUrl)) {
            Alert.alert(
                "Invalid Link Structure",
                "Gruberoo only accepts valid cooking video links from TikTok right now. Please check your URL and try again!",
                [{ text: "Got it" }]
            );
            return;
        }

        // Trigger the premium terminal layout view panel
        setIsExtracting(true);
        setCurrentStepIndex(0);

        // 🚀 GUARDRAIL 2: Setup Abort Controller for a 15-second strict timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        try {
            // Step 0 -> Step 1: Connection Initiated
            await new Promise(resolve => setTimeout(resolve, 800));
            setCurrentStepIndex(1); // 'Extracting audio transcripts...'

            // 🚀 DISPATCH LIVE FETCH TO LOCAL FASTAPI SERVER (With Abort Signal attached)
            // Ensure BACKEND_API_URL is set to 'http://192.168.3.180:8000/extract' in your config!
            const response = await fetch(BACKEND_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ tiktok_url: tiktokUrl.trim() }),
                signal: controller.signal, // 🔌 Listens for the 15-second cutoff
            });

            // Step 1 -> Step 2: Audio Received, Parsing Core Blueprint
            setCurrentStepIndex(2); // 'Structuring ingredients & steps...'

            if (!response.ok) {
                throw new Error(`Server returned status code: ${response.status}`);
            }

            const extractedData = await response.json();
            // 🟢 PERFECTLY TYPED MOCK DATA TO SATISFY INGREDIENT OBJECTS
            /*const extractedData = {
                success: true,
                message: "Recipe extracted successfully",
                data: {
                    title: "Crispy Garlic Chili Noodles",
                    prep_time: "10m",
                    cook_time: "5m",
                    total_time: "15m",
                    // 🎉 Ingredients converted from strings to matching IngredientObjects:
                    ingredients: [
                        { name: "Ramen Noodles", amount: 2, unit: "packs" },
                        { name: "Garlic", amount: 4, unit: "cloves" },
                        { name: "Chili Crisp", amount: 1, unit: "tbsp" },
                        { name: "Soy Sauce", amount: 1, unit: "tbsp" }
                    ],
                    steps: [
                        "Boil ramen for 3 minutes.",
                        "Mince garlic and combine with chili crisp in a bowl.",
                        "Drain noodles and toss immediately in the sauce."
                    ],
                    creator_handle: "@gruberoochef"
                }
            };
            */

            clearTimeout(timeoutId); // Clear the countdown timer
            console.log('🎉 AI Extraction Successful:', extractedData);

            if (extractedData.success && extractedData.data) {
                setExtractedRecipe(extractedData.data);

                // ========================================================
                // 🔐 DATABASE INJECTION PIPELINE (SUPABASE INSERTION)
                // ========================================================
                // 1. Snag the logged-in session user to verify security clearance
                const { data: { user }, error: authError } = await supabase.auth.getUser();

                if (authError || !user) {
                    throw new Error("Authentication missing. Failed to pass database security policies.");
                }

                // 2. Map the dirty text keys into matching DB clean data formats
                const recipeToSave = {
                    user_id: user.id, // Keeps it locked safely inside their personal sandbox
                    title: extractedData.data.title || 'Untitled Recipe',
                    prep_time_minutes: convertStringToMinutes(extractedData.data.prep_time),
                    cook_time_minutes: convertStringToMinutes(extractedData.data.cook_time),
                    ingredients: extractedData.data.ingredients || [],
                    instructions: extractedData.data.steps || [],
                    source_url: tiktokUrl.trim(),
                    creator_handle: extractedData.data.creator_handle || null
                };

                console.log('💾 Committing structured profile row to Supabase Cloud:', recipeToSave);

                // 3. Fire insertion array transaction rule
                const { error: dbError } = await supabase
                    .from('recipes')
                    .insert([recipeToSave]);

                if (dbError) {
                    throw dbError; // Pop it straight out to catch block to reset screen states cleanly
                }
                // ========================================================

            } else {
                // 🚀 GUARDRAIL 3: Catch logical backend errors gracefully with native alerts
                Alert.alert(
                    "Extraction Failed",
                    extractedData.message || "The AI engine ran into an unknown error parsing this content.",
                    [{ text: "OK" }]
                );
                setIsExtracting(false);
                return; // Exit early if backend failed
            }

            // Step 2 -> Step 3: Final Verification Layout Step
            setCurrentStepIndex(3); // 'Finalizing recipe card...'
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Turn off terminal loader and dismiss interaction planes
            setIsExtracting(false);
            setTiktokUrl('');
            setShowDrawer(false);
            Keyboard.dismiss();

            // Success banner animation sequence
            setShowSuccessBanner(true);
            Animated.timing(bannerOpacity, {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
            }).start();

            // Auto-hide the banner after 3.5 seconds
            setTimeout(() => {
                Animated.timing(bannerOpacity, {
                    toValue: 0,
                    duration: 400,
                    useNativeDriver: true,
                }).start(() => {
                    setShowSuccessBanner(false);
                });
            }, 3500);

        } catch (error: any) {
            clearTimeout(timeoutId);
            console.error('❌ Ingestion Pipeline Failed:', error);

            setIsExtracting(false);
            setCurrentStepIndex(0);

            // Handle clean cancellation error tracing strings
            if (error.name === 'AbortError') {
                const timeoutMessage = "The engine took longer than 15 seconds to reply. Please check if your FastAPI script is running on " + BACKEND_API_URL;

                Alert.alert(
                    "Connection Timeout",
                    timeoutMessage,
                    [
                        { text: "Retry Stack", onPress: () => handleStartExtraction() },
                        { text: "Dismiss", style: "cancel" }
                    ]
                );
            } else {
                Alert.alert(
                    "Database Save / Request Faulted",
                    error.message || "Failed to complete processing operations. Trace your console workspace outputs!",
                    [{ text: "OK" }]
                );
            }
        }
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}> {/* 👈 Master wrapper allows true full screen */}

            {/* 🍏 This keeps your main collections content safely inside the notch & home bar bounds */}
            <SafeAreaView style={[styles.safeArea, { flex: 1 }]} edges={['top', 'left', 'right']}>
                <View style={styles.container}>

                    {/* 🔍 SEARCH HEADER PANEL */}
                    <View style={styles.headerRow}>
                        <Text style={styles.headerTitle}>Collections</Text>
                        <View style={styles.searchContainer}>
                            <Ionicons name="search" size={14} color={Colors.light.icon} style={styles.searchIcon} />
                            <TextInput
                                placeholder="Search your Pins"
                                placeholderTextColor="#9A9080"
                                style={styles.searchInput}
                            />
                        </View>
                    </View>

                    {/* ↕️ FILTER SYSTEM BANNER */}
                    <TouchableOpacity style={styles.filterButton} activeOpacity={0.7}>
                        <Ionicons name="swap-vertical" size={14} color={Colors.light.background} />
                        <Text style={styles.filterText}>A to Z</Text>
                        <Ionicons name="chevron-down" size={14} color={Colors.light.background} />
                    </TouchableOpacity>

                    {/* 🧊 DATA CARDS GRID LAYOUT */}
                    <FlatList
                        // 🔌 Spreads your live collections and appends your clean '+' layout placeholder card
                        data={[...liveCollections, { id: 'add_card_placeholder', title: '', count: 0, time: '' }]}
                        numColumns={2}
                        keyExtractor={(item) => item.id}
                        columnWrapperStyle={styles.gridRow}
                        renderItem={({ item }) => {
                            if (item.id === 'add_card_placeholder') {
                                return (
                                    <TouchableOpacity
                                        style={styles.inlineAddCard}
                                        activeOpacity={0.7}
                                        onPress={() => { /* Handled down the line for custom folders */ }}
                                    >
                                        <Ionicons name="add" size={44} color={Colors.light.text} />
                                    </TouchableOpacity>
                                );
                            }
                            return (
                                <TouchableOpacity
                                    style={styles.collectionCard}
                                    activeOpacity={0.9}
                                    onPress={() => {
                                        if (item.title === 'unsorted') {
                                            console.log('📬 Routing to your unsorted collection array:', myRecipes);
                                            // Future Day 22 task: navigation.navigate('FolderDetails', { recipes: myRecipes });
                                        }
                                    }}
                                >
                                    <View style={styles.imageGridPlaceholder}>
                                        <View style={styles.mainImgPlaceholder} />
                                        <View style={styles.sideImgStack}>
                                            <View style={styles.subImgPlaceholderTop} />
                                            <View style={styles.subImgPlaceholderBottom} />
                                        </View>
                                    </View>
                                    <View style={styles.cardInfoPanel}>
                                        <Text style={styles.cardTitle}>{item.title}</Text>
                                        <Text style={styles.cardMeta}>
                                            {item.count} Recipes {/* 🍳 Swapped out text tag to display live counts */}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        }}
                    />

                    {/* 🗺️ MINI FLOATING MENU OVERLAY */}
                    {showMiniMenu && (
                        <View style={styles.fabMenuOverlay}>
                            <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={() => { }}>
                                <View style={styles.iconCircle}>
                                    <Ionicons name="folder" size={22} color={Colors.light.text} />
                                </View>
                                <Text style={styles.menuText}>Collection</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={handleOpenRecipeExtractor}>
                                <View style={styles.iconCircle}>
                                    <Ionicons name="document-text" size={22} color={Colors.light.text} />
                                </View>
                                <Text style={styles.menuText}>Recipe</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* ➕ BASE ANCHOR FLOATING BUTTON */}
                    <TouchableOpacity
                        style={styles.mainFab}
                        activeOpacity={0.9}
                        onPress={() => setShowMiniMenu(!showMiniMenu)}
                    >
                        <Ionicons name={showMiniMenu ? "close" : "add"} size={30} color={Colors.light.background} />
                    </TouchableOpacity>

                </View>
            </SafeAreaView>

            {/* 📋 INLINE ABSOLUTE OVERLAY SYSTEM */}
            {showDrawer && (
                // 🚀 UPDATE HERE: Pass an array to style to enforce height: '100%' on the outer View
                <View
                    style={[
                        StyleSheet.absoluteFill,
                        extractedRecipe ? { height: '100%', backgroundColor: '#FFFFFF' } : null
                    ]}
                    pointerEvents={extractedRecipe ? "auto" : "box-none"}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={[
                            styles.drawerOverlay,
                            extractedRecipe
                                ? { justifyContent: 'flex-start', backgroundColor: '#FFFFFF', height: '100%', flex: 1 }
                                : { justifyContent: 'flex-end' }
                        ]}
                    >
                        {/* 🚀 UPDATE 2: Hide the dismiss background spring if showing the full-screen recipe page */}
                        {!extractedRecipe && (
                            <TouchableOpacity
                                style={styles.dismissBackground}
                                onPress={isExtracting ? undefined : closeDrawer}
                                activeOpacity={1}
                            />
                        )}

                        {/* 🚀 UPDATE 3: Use the new clean fullScreenRecipeContent style key if a recipe exists */}
                        <View style={
                            extractedRecipe
                                ? styles.fullScreenRecipeContent
                                : styles.drawerContentPanel
                        }>
                            {isExtracting ? (
                                // 🌟 Your existing terminal loading animation code remains completely untouched here:
                                <View style={styles.terminalTakeoverContainer}>
                                    <View style={styles.terminalHeaderRow}>
                                        <Text style={styles.terminalHeaderTitle}>GRUBEROO ENGINE ACTIVE</Text>
                                        <ActivityIndicator size="small" color={Colors.light.tint} />
                                    </View>

                                    <View style={styles.terminalBox}>
                                        {ENGINEERING_STEPS.map((step, index) => {
                                            const isCompleted = index < currentStepIndex;
                                            const isActive = index === currentStepIndex;
                                            const isWaiting = index > currentStepIndex;

                                            return (
                                                <View
                                                    key={index}
                                                    style={[
                                                        styles.terminalLine,
                                                        isActive && styles.terminalLineActive,
                                                        isCompleted && styles.terminalLineCompleted
                                                    ]}
                                                >
                                                    {isCompleted ? (
                                                        <Ionicons name="checkmark-sharp" size={14} color={Colors.light.tint} style={styles.stepIcon} />
                                                    ) : isActive ? (
                                                        <Ionicons name="chevron-forward-sharp" size={14} color="#FFFFFF" style={styles.stepIcon} />
                                                    ) : (
                                                        <View style={styles.bulletPlaceholder} />
                                                    )}
                                                    <Text style={[
                                                        styles.terminalText,
                                                        isActive && styles.terminalTextActive,
                                                        isWaiting && styles.terminalTextWaiting
                                                    ]}>
                                                        {step}
                                                    </Text>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </View>
                            ) : extractedRecipe ? (
                                /* =========================================================
                                   🎉 DAY 13: NEW FULL SCREEN RECIPE VIEW DASHBOARD
                                   ========================================================= */
                                <ScrollView
                                    style={{ flex: 1, width: '100%', paddingHorizontal: 20 }}
                                    contentContainerStyle={{ paddingBottom: 60 }} // 👈 This pushes up the list content so it has space to breathe!
                                    showsVerticalScrollIndicator={false}
                                >

                                    {/* NAVIGATION PANEL */}
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                        <TouchableOpacity
                                            onPress={() => {
                                                setExtractedRecipe(null);
                                                closeDrawer(); // Closes the drawer fully when exiting the recipe view
                                            }}
                                            style={{ paddingVertical: 4, paddingRight: 16 }}
                                        >
                                            <Ionicons name="close" size={26} color="#000" />
                                        </TouchableOpacity>
                                        <View style={{ flexDirection: 'row', gap: 20 }}>
                                            <TouchableOpacity><Ionicons name="create-outline" size={22} color="#000" /></TouchableOpacity>
                                            <TouchableOpacity><Ionicons name="share-social-outline" size={22} color="#000" /></TouchableOpacity>
                                            <TouchableOpacity><Ionicons name="ellipsis-vertical" size={22} color="#000" /></TouchableOpacity>
                                        </View>
                                    </View>

                                    {/* MOCKUP IMAGE RUNTIME BLOCK */}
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

                                    {/* INTERACTIVE TAB NAV SYSTEM */}
                                    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E5E5E5', marginBottom: 20 }}>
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
                                    <View style={{ paddingBottom: 60 }}>
                                        {activeTab === 'INGREDIENTS' && (
                                            extractedRecipe.ingredients && extractedRecipe.ingredients.length > 0 ? (
                                                extractedRecipe.ingredients.map((item, index) => (
                                                    <View key={index} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F8F6' }}>
                                                        <Text style={{ fontSize: 16, color: '#333', flex: 1, lineHeight: 22 }}>
                                                            <Text>• {item.amount ? `${item.amount} ` : ''}</Text>
                                                            <Text>{item.name}</Text>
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
                                            extractedRecipe.steps && extractedRecipe.steps.length > 0 ? (
                                                extractedRecipe.steps.map((step, index) => (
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
                                </ScrollView>
                            ) : (
                                /* ORIGINAL EXTRACTION CHOICE LAYOUT */
                                <>
                                    <View style={styles.drawerHeader}>
                                        <TouchableOpacity onPress={closeDrawer} activeOpacity={0.7} style={styles.closeButton}>
                                            <Ionicons name="close" size={24} color="#FFFFFF" />
                                        </TouchableOpacity>
                                        <Text style={styles.drawerTitle}>Add Recipe</Text>
                                        <View style={styles.headerSpacer} />
                                    </View>

                                    <View style={styles.modeRow}>
                                        <TouchableOpacity
                                            style={[styles.modeItem, selectedMode === 'social' && styles.modeItemActive]}
                                            onPress={() => setSelectedMode('social')}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.modeIconCircle}>
                                                <Ionicons name="pin" size={22} color="#FFFFFF" />
                                            </View>
                                            <Text style={styles.modeText}>Social Media</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={[styles.modeItem, selectedMode === 'website' && styles.modeItemActive]}
                                            onPress={() => setSelectedMode('website')}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.modeIconCircle}>
                                                <Ionicons name="globe" size={22} color="#FFFFFF" />
                                            </View>
                                            <Text style={styles.modeText}>Website</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={[styles.modeItem, selectedMode === 'manual' && styles.modeItemActive]}
                                            onPress={() => setSelectedMode('manual')}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.modeIconCircle}>
                                                <Ionicons name="create" size={22} color="#FFFFFF" />
                                            </View>
                                            <Text style={styles.modeText}>Manual</Text>
                                        </TouchableOpacity>
                                    </View>

                                    {selectedMode === 'social' && (
                                        <View style={styles.extractionContainer}>
                                            <Text style={styles.inputLabel}>Paste TikTok Recipe Video Link</Text>

                                            <View style={styles.linkInputWrapper}>
                                                <Ionicons name="logo-tiktok" size={18} color={Colors.light.icon} style={styles.inputIcon} />
                                                <TextInput
                                                    style={styles.linkInputField}
                                                    placeholder="https://www.tiktok.com/@username/video/..."
                                                    placeholderTextColor="#7A8B82"
                                                    value={tiktokUrl}
                                                    onChangeText={setTiktokUrl}
                                                    autoCapitalize="none"
                                                    autoCorrect={false}
                                                />
                                                {tiktokUrl.length > 0 ? (
                                                    <TouchableOpacity onPress={() => setTiktokUrl('')}>
                                                        <Ionicons name="close-circle" size={18} color={Colors.light.icon} />
                                                    </TouchableOpacity>
                                                ) : null}
                                            </View>

                                            <TouchableOpacity
                                                style={[styles.submitExtractButton, !tiktokUrl.trim() && styles.submitButtonDisabled]}
                                                activeOpacity={0.8}
                                                onPress={handleStartExtraction}
                                                disabled={!tiktokUrl.trim()}
                                            >
                                                <Text style={styles.submitButtonText}>Extract Recipe</Text>
                                                <Ionicons name="sparkles" size={16} color={Colors.light.background} />
                                            </TouchableOpacity>
                                        </View>
                                    )}

                                    {selectedMode === 'website' ? (
                                        <Text style={styles.placeholderNoticeText}>Website link extractor coming soon!</Text>
                                    ) : null}
                                    {selectedMode === 'manual' ? (
                                        <Text style={styles.placeholderNoticeText}>Manual recipe editor coming soon!</Text>
                                    ) : null}
                                </>
                            )}
                        </View>
                    </KeyboardAvoidingView>
                </View>
            )}

            {/* 🍃 PREMIUM AUTO-DISMISSING TOAST BANNER */}
            {showSuccessBanner && (
                <Animated.View
                    style={{
                        position: 'absolute',
                        bottom: 40,
                        left: 20,
                        right: 20,
                        backgroundColor: '#1C1C1E',
                        borderRadius: 12,
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.15,
                        shadowRadius: 6,
                        elevation: 5,
                        opacity: bannerOpacity,
                        zIndex: 99999, // Ensure it floats completely above everything
                    }}
                >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={{ backgroundColor: '#2C2C2E', borderRadius: 20, width: 28, height: 28, justifyContent: 'center', alignItems: 'center' }}>
                            <Ionicons name="sparkles" size={15} color="#4CD964" />
                        </View>
                        <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '600' }}>
                            Recipe extracted successfully!
                        </Text>
                    </View>
                    <Ionicons name="checkmark-circle" size={20} color="#4CD964" />
                </Animated.View>
            )}
        </View>
    );
}


const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.background
    },
    container: {
        flex: 1,
        paddingHorizontal: LayoutTokens.paddingMedium,
        position: 'relative'
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 24,
        marginBottom: 18,
        gap: 12
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.light.text,
    },
    searchContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E6DFD3',
        borderRadius: LayoutTokens.borderRadius,
        paddingHorizontal: 10,
        height: 38
    },
    searchIcon: { marginRight: 6 },
    searchInput: {
        flex: 1,
        color: Colors.light.text,
        fontSize: 14,
        padding: 0
    },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.light.tint,
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: LayoutTokens.borderRadius,
        gap: 4,
        marginBottom: 20
    },
    filterText: {
        color: Colors.light.background,
        fontWeight: '600',
        fontSize: 14
    },
    gridRow: {
        justifyContent: 'space-between',
        marginBottom: 14
    },
    collectionCard: {
        width: '48%',
        borderRadius: LayoutTokens.borderRadius,
        overflow: 'hidden',
        backgroundColor: Colors.light.cardBackground
    },
    imageGridPlaceholder: {
        height: 110,
        flexDirection: 'row',
        gap: 2
    },
    mainImgPlaceholder: {
        flex: 2,
        backgroundColor: '#D1C7BD'
    },
    sideImgStack: {
        flex: 1,
        gap: 2
    },
    subImgPlaceholderTop: {
        flex: 1,
        backgroundColor: '#E5DCD0'
    },
    subImgPlaceholderBottom: {
        flex: 1,
        backgroundColor: '#DECFC0'
    },
    cardInfoPanel: {
        padding: 10
    },
    cardTitle: {
        color: Colors.light.text,
        fontWeight: 'bold',
        fontSize: 16
    },
    cardMeta: {
        color: Colors.light.text,
        opacity: 0.6,
        fontSize: 14,
        marginTop: 2
    },
    timeMeta: { color: Colors.light.accent },
    inlineAddCard: {
        width: '48%',
        height: 154,
        backgroundColor: '#E6DFD3',
        borderRadius: LayoutTokens.borderRadius,
        justifyContent: 'center',
        alignItems: 'center'
    },
    mainFab: {
        position: 'absolute',
        bottom: 20,
        right: 16,
        backgroundColor: Colors.light.text,
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 99
    },

    // 🗺️ MINI FLOATING MENU OVERLAY
    fabMenuOverlay: {
        position: 'absolute',
        bottom: 90,
        right: 16,
        backgroundColor: '#E6DFD3',
        borderRadius: LayoutTokens.borderRadius,
        padding: 12,
        flexDirection: 'row',
        gap: 12,
        zIndex: 98
    },
    menuItem: {
        alignItems: 'center',
        width: 65
    },
    iconCircle: {
        backgroundColor: '#7A7265',
        width: 44,
        height: 44,
        borderRadius: LayoutTokens.borderRadius,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4
    },
    menuText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: Colors.light.text
    },

    // 📋 ABSOLUTE SCREEN PANEL OVERLAY (Perfect Android performance setup)
    // 🔍 Find these inside your StyleSheet.create block at the bottom of the file:

    drawerOverlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        // 🚀 Fix 3: Keep this massive so it forces the overlay to paint over the tab layout layer
        zIndex: 999999,
        elevation: 999, // For Android device rendering engine safety
    },
    dismissBackground: {
        flex: 1,
    },
    drawerContentPanel: {
        backgroundColor: '#2C2B26',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 40,
    },

    fullScreenRecipeContent: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,              // 👈 Forces the layout boundary to pin directly to the absolute floor
        height: '100%',         // 👈 Changes height from any hardcoded or percentage cap to true full capacity
        backgroundColor: '#FFFFFF',
        borderRadius: 0,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
    },
    drawerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    closeButton: {
        padding: 4,
    },
    drawerTitle: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    headerSpacer: {
        width: 24,
    },
    modeRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 12,
    },
    modeItem: {
        alignItems: 'center',
        width: 90,
        paddingVertical: 10,
        borderRadius: LayoutTokens.borderRadius,
    },
    modeItemActive: {
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    modeIconCircle: {
        backgroundColor: 'rgba(255,255,255,0.12)',
        width: 54,
        height: 54,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    modeText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '500',
        textAlign: 'center',
    },

    // 🚀 EXTRACT FORM STYLING
    extractionContainer: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
    },
    inputLabel: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 10,
        opacity: 0.9,
    },
    linkInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: LayoutTokens.borderRadius,
        paddingHorizontal: 12,
        height: 46,
        marginBottom: 14,
    },
    inputIcon: {
        marginRight: 8,
    },
    linkInputField: {
        flex: 1,
        color: '#2C2C2C',
        fontSize: 14,
        padding: 0,
    },
    submitExtractButton: {
        flexDirection: 'row',
        backgroundColor: Colors.light.tint,
        borderRadius: LayoutTokens.borderRadius,
        height: 46,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    submitButtonDisabled: {
        opacity: 0.4,
    },
    submitButtonText: {
        color: Colors.light.background,
        fontSize: 15,
        fontWeight: 'bold',
    },
    placeholderNoticeText: {
        color: '#FFFFFF',
        opacity: 0.5,
        textAlign: 'center',
        marginTop: 24,
        fontSize: 13,
        fontStyle: 'italic',
    },

    // 📟 CODE TERMINAL TAKEOVER STYLING
    terminalTakeoverContainer: {
        paddingVertical: 12,
        minHeight: 220,
        justifyContent: 'center',
    },
    terminalHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 18,
        paddingHorizontal: 4,
    },
    terminalHeaderTitle: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1.5,
        opacity: 0.6,
    },
    terminalBox: {
        backgroundColor: '#1E1D1A',
        borderRadius: LayoutTokens.borderRadius,
        padding: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    terminalLine: {
        flexDirection: 'row',
        alignItems: 'center',
        opacity: 0.3,
    },
    terminalLineActive: {
        opacity: 1,
    },
    terminalLineCompleted: {
        opacity: 0.8,
    },
    stepIcon: {
        marginRight: 10,
        width: 14,
        textAlign: 'center',
    },
    bulletPlaceholder: {
        width: 14,
        height: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginRight: 10,
        marginLeft: 2,
    },
    terminalText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
        fontWeight: '500',
    },
    terminalTextActive: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    terminalTextWaiting: {
        color: 'rgba(255,255,255,0.4)',
    },
});