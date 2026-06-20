// frontend/constants/Colors.ts

const tintColorLight = '#4A6B5D'; // Our main Sage Green brand anchor
const tintColorDark = '#F9F6F0';

export const Colors = {
    light: {
        text: '#2C2C2C',          // Soft Charcoal for highly readable, crisp text
        background: '#F9F6F0',    // Light Warm Cream canvas background
        tint: tintColorLight,     // Active tab icons & primary actions
        icon: '#7A8B82',          // Subtle muted sage for inactive icons
        tabIconDefault: '#7A8B82',
        tabIconSelected: tintColorLight,
        border: '#E6DFD3',        // Geometric divider line color
        cardBackground: '#FFFFFF',// Pure white for crisp contrast cards sitting on cream
        accent: '#C27D58',        // Terracotta accent for highlighting specific items
    },
    dark: {
        text: '#F9F6F0',
        background: '#1C2320',    // Deep Forest Charcoal for an optional dark mode later
        tint: tintColorDark,
        icon: '#7A8B82',
        tabIconDefault: '#7A8B82',
        tabIconSelected: tintColorDark,
        border: '#2D3833',
        cardBackground: '#242D29',
        accent: '#C27D58',
    },
};

export const LayoutTokens = {
    borderRadius: 8,            // 📐 Your chosen clean 8px geometric corner radius
    borderWidth: 1.5,           // Defined crisp border stroke
    paddingSmall: 8,
    paddingMedium: 16,
    paddingLarge: 24,
};