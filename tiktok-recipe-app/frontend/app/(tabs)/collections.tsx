import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, FlatList, ActivityIndicator, Platform, KeyboardAvoidingView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, LayoutTokens } from '@/constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';

const BACKEND_API_URL = 'http://192.168.3.180:8000/api/extract';

const MOCK_COLLECTIONS = [
    { id: '1', title: 'camp food', count: 41, time: '1w' },
    { id: '2', title: 'dinner ideas', count: 18, time: '3d' },
];

const ENGINEERING_STEPS = [
    'Connecting to video stream...',
    'Extracting audio transcripts...',
    'Structuring ingredients & steps...',
    'Finalizing recipe card...'
];

export default function CollectionsScreen() {
    const [showMiniMenu, setShowMiniMenu] = useState(false);
    const [showDrawer, setShowDrawer] = useState(false);
    const [selectedMode, setSelectedMode] = useState<'social' | 'website' | 'manual' | null>(null);
    const [tiktokUrl, setTiktokUrl] = useState('');

    const [isExtracting, setIsExtracting] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);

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
        if (!tiktokUrl.trim()) return;

        // Trigger the premium terminal layout view panel
        setIsExtracting(true);
        setCurrentStepIndex(0);

        try {
            // Step 0 -> Step 1: Connection Initiated
            await new Promise(resolve => setTimeout(resolve, 800));
            setCurrentStepIndex(1); // 'Extracting audio transcripts...'

            // 🚀 DISPATCH LIVE FETCH TO LOCAL FASTAPI SERVER
            const response = await fetch(BACKEND_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ tiktok_url: tiktokUrl.trim() }),
            });

            // Step 1 -> Step 2: Audio Received, Parsing Core Blueprint
            setCurrentStepIndex(2); // 'Structuring ingredients & steps...'

            if (!response.ok) {
                throw new Error(`Server returned status code: ${response.status}`);
            }

            const extractedData = await response.json();
            console.log('🎉 AI Extraction Successful:', extractedData);

            // Step 2 -> Step 3: Final Verification Layout Step
            setCurrentStepIndex(3); // 'Finalizing recipe card...'
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Successfully terminate and shut drawer panel down
            closeDrawer();

        } catch (error) {
            console.error('❌ Network Connection Failed:', error);
            alert('Failed to reach local server. Check your computer IP and Wi-Fi connection!');
            setIsExtracting(false);
            setCurrentStepIndex(0);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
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
                    data={[...MOCK_COLLECTIONS, { id: 'add_card_placeholder', title: '', count: 0, time: '' }]}
                    numColumns={2}
                    keyExtractor={(item) => item.id}
                    columnWrapperStyle={styles.gridRow}
                    renderItem={({ item }) => {
                        if (item.id === 'add_card_placeholder') {
                            return (
                                <TouchableOpacity
                                    style={styles.inlineAddCard}
                                    activeOpacity={0.7}
                                    onPress={() => { }}
                                >
                                    <Ionicons name="add" size={44} color={Colors.light.text} />
                                </TouchableOpacity>
                            );
                        }
                        return (
                            <View style={styles.collectionCard}>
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
                                        {item.count} Pins • <Text style={styles.timeMeta}>{item.time}</Text>
                                    </Text>
                                </View>
                            </View>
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

            {/* 📋 INLINE ABSOLUTE OVERLAY SYSTEM (Replaced buggy native Modal) */}
            {showDrawer && (
                <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.drawerOverlay}
                    >
                        <TouchableOpacity
                            style={styles.dismissBackground}
                            onPress={isExtracting ? undefined : closeDrawer}
                            activeOpacity={1}
                        />

                        <View style={styles.drawerContentPanel}>
                            {isExtracting ? (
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
                            ) : (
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
        </SafeAreaView>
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
    drawerOverlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
        zIndex: 1000,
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