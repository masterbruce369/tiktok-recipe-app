// app/(tabs)/collections.tsx
import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, FlatList, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, LayoutTokens } from '@/constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';

const MOCK_COLLECTIONS = [
    { id: '1', title: 'camp food', count: 41, time: '1w' },
    { id: '2', title: 'dinner ideas', count: 18, time: '3d' },
];

export default function CollectionsScreen() {
    const [showMiniMenu, setShowMiniMenu] = useState(false); // Controls the image_97b10d.png floating options
    const [showDrawer, setShowDrawer] = useState(false);     // Controls the image_980fb9.png bottom drawer
    const [selectedMode, setSelectedMode] = useState<'social' | 'website' | 'manual' | null>(null);
    const [tiktokUrl, setTiktokUrl] = useState('');

    const closeDrawer = () => {
        setShowDrawer(false);
        setSelectedMode(null);
        setTiktokUrl('');
    };

    const handleOpenRecipeExtractor = () => {
        setShowMiniMenu(false); // Hide the mini popup first
        setSelectedMode('social'); // Default to social media tab automatically
        setShowDrawer(true);    // Open the dark bottom sheet layout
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
                                // 🛑 Left intentionally empty for now as requested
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

                {/* 🗺️ RESTORED MINI POPUP MENU (From image_97b10d.png) */}
                {showMiniMenu && (
                    <View style={styles.fabMenuOverlay}>
                        {/* Collection Option (Function left empty for now) */}
                        <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={() => { }}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="folder" size={22} color={Colors.light.text} />
                            </View>
                            <Text style={styles.menuText}>Collection</Text>
                        </TouchableOpacity>

                        {/* Recipe Option -> Restructured to trigger the bottom drawer! */}
                        <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={handleOpenRecipeExtractor}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="document-text" size={22} color={Colors.light.text} />
                            </View>
                            <Text style={styles.menuText}>Recipe</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* 📋 MODERN BOTTOM DRAWER LAYOUT (Only pops up via the Mini Menu's Recipe trigger) */}
                <Modal
                    visible={showDrawer}
                    animationType="slide"
                    transparent={true}
                    statusBarTranslucent={true}
                    onRequestClose={closeDrawer}
                >
                    <View style={styles.drawerOverlay}>
                        <TouchableOpacity style={styles.dismissBackground} onPress={closeDrawer} activeOpacity={1} />

                        <View style={styles.drawerContentPanel}>

                            {/* Drawer Header Block */}
                            <View style={styles.drawerHeader}>
                                <TouchableOpacity onPress={closeDrawer} activeOpacity={0.7} style={styles.closeButton}>
                                    <Ionicons name="close" size={24} color="#FFFFFF" />
                                </TouchableOpacity>
                                <Text style={styles.drawerTitle}>Add Recipe</Text>
                                <View style={styles.headerSpacer} />
                            </View>

                            {/* Three-Column Mode Selection Buttons Row */}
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

                            {/* REVEAL LINK PASTE PANEL IF SOCIAL IS SELECTED */}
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

                                    <TouchableOpacity style={styles.submitExtractButton} activeOpacity={0.8}>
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

                        </View>
                    </View>
                </Modal>

                {/* ➕ BASE ANCHOR FLOATING BUTTON (Toggles the mini popup overlay menu) */}
                <TouchableOpacity
                    style={styles.mainFab}
                    activeOpacity={0.9}
                    onPress={() => setShowMiniMenu(!showMiniMenu)}
                >
                    <Ionicons name={showMiniMenu ? "close" : "add"} size={30} color={Colors.light.background} />
                </TouchableOpacity>

            </View>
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

    // 🗺️ MINI FLOATING MENU OVERLAY (From image_97b10d.png)
    fabMenuOverlay: {
        position: 'absolute',
        bottom: 90,
        right: 16,
        backgroundColor: '#E6DFD3', // Soft matching grey box background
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
        backgroundColor: '#7A7265', // Dark grey rounded square icons matching original mockup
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

    // 📋 BOTTOM DRAWER SHEET STYLING
    drawerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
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
    }
});