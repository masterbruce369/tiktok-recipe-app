import { StyleSheet, Text, View } from 'react-native';
import { Colors, LayoutTokens } from '@/constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                {/* Left-aligned sharp layout header */}
                <Text style={styles.headerTitle}>Gruberoo Feed 🧑‍🍳</Text>

                <View style={styles.contentBody}>
                    <Text style={styles.subtitle}>Trending AI recipes will appear here.</Text>
                </View>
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
        paddingTop: 12
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.light.text,
        textAlign: 'left',
        marginBottom: 20
    },
    contentBody: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    subtitle: {
        fontSize: 14,
        color: Colors.light.text,
        opacity: 0.7
    },
});