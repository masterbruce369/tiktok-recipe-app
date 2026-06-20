import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '@/src/lib/supabase';

export default function RegisterScreen() {
    const router = useRouter();

    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [secureText, setSecureText] = useState(true);

    const handleRegister = async () => {
        // 🚀 Guardrails: Basic input validation
        if (!email.trim() || !password.trim() || !displayName.trim()) {
            Alert.alert("Missing Fields", "Please fill in all fields to create your cookbook account.");
            return;
        }

        if (password.length < 6) {
            Alert.alert("Weak Password", "Password must be at least 6 characters long.");
            return;
        }

        setLoading(true);

        try {
            // 🔐 Hit Supabase Auth Signup Endpoint
            const { data, error } = await supabase.auth.signUp({
                email: email.trim(),
                password: password,
                options: {
                    // This data maps directly into the trigger function we built on Day 15!
                    data: {
                        display_name: displayName.trim(),
                        avatar_url: null,
                    }
                }
            });

            if (error) throw error;

            // Supabase auto-creates the row in your public.profiles table via the DB trigger now!
            Alert.alert(
                "Account Created!",
                "Welcome to Gruberoo! Check your email inbox if verification is enabled, otherwise you can now log in.",
                [{ text: "Awesome", onPress: () => router.push('/(auth)/login') }]
            );

        } catch (error: any) {
            Alert.alert("Registration Failed", error.message || "An unexpected registration error occurred.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
            >
                <View style={styles.innerContainer}>
                    {/* Header Brand Block */}
                    <View style={styles.brandWrapper}>
                        <Ionicons name="restaurant" size={42} color="#7A7265" />
                        <Text style={styles.title}>Create Cookbook</Text>
                        <Text style={styles.subtitle}>Sign up to safely extract, customize, and save your private recipes.</Text>
                    </View>

                    {/* Form Fields */}
                    <View style={styles.formWrapper}>
                        {/* Display Name Input */}
                        <Text style={styles.inputLabel}>Display Name</Text>
                        <View style={styles.inputContainer}>
                            <Ionicons name="person-outline" size={18} color="#A49B8E" style={styles.inputIcon} />
                            <TextInput
                                style={styles.inputField}
                                placeholder="Chef Name"
                                placeholderTextColor="#A49B8E"
                                value={displayName}
                                onChangeText={setDisplayName}
                                autoCapitalize="words"
                            />
                        </View>

                        {/* Email Input */}
                        <Text style={styles.inputLabel}>Email Address</Text>
                        <View style={styles.inputContainer}>
                            <Ionicons name="mail-outline" size={18} color="#A49B8E" style={styles.inputIcon} />
                            <TextInput
                                style={styles.inputField}
                                placeholder="chef@gruberoo.com"
                                placeholderTextColor="#A49B8E"
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                keyboardType="email-address"
                            />
                        </View>

                        {/* Password Input */}
                        <Text style={styles.inputLabel}>Password</Text>
                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed-outline" size={18} color="#A49B8E" style={styles.inputIcon} />
                            <TextInput
                                style={styles.inputField}
                                placeholder="••••••••"
                                placeholderTextColor="#A49B8E"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={secureText}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity onPress={() => setSecureText(!secureText)}>
                                <Ionicons name={secureText ? "eye-off-outline" : "eye-outline"} size={18} color="#A49B8E" />
                            </TouchableOpacity>
                        </View>

                        {/* Submit Action Button */}
                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleRegister}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FAF8F5" />
                            ) : (
                                <>
                                    <Text style={styles.submitButtonText}>Create Account</Text>
                                    <Ionicons name="arrow-forward" size={16} color="#FAF8F5" />
                                </>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Footer Toggle Switch */}
                    <TouchableOpacity
                        style={styles.footerLink}
                        onPress={() => router.push('/(auth)/login')}
                    >
                        <Text style={styles.footerLinkText}>
                            Already have a kitchen account? <Text style={styles.footerLinkBold}>Log In</Text>
                        </Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAF8F5' },
    innerContainer: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
    brandWrapper: { alignItems: 'center', marginBottom: 32 },
    title: { fontSize: 26, fontWeight: 'bold', color: '#2C2B26', marginTop: 12 },
    subtitle: { fontSize: 14, color: '#A49B8E', textAlign: 'center', marginTop: 6, paddingHorizontal: 16 },
    formWrapper: { width: '100%' },
    inputLabel: { fontSize: 13, fontWeight: '600', color: '#2C2B26', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6DFD3', borderRadius: 10, paddingHorizontal: 12, height: 48, marginBottom: 18 },
    inputIcon: { marginRight: 8 },
    inputField: { flex: 1, color: '#2C2B26', fontSize: 15 },
    submitButton: { flexDirection: 'row', backgroundColor: '#7A7265', borderRadius: 10, height: 48, justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
    submitButtonDisabled: { opacity: 0.6 },
    submitButtonText: { color: '#FAF8F5', fontSize: 15, fontWeight: 'bold' },
    footerLink: { alignItems: 'center', marginTop: 24 },
    footerLinkText: { fontSize: 14, color: '#A49B8E' },
    footerLinkBold: { color: '#7A7265', fontWeight: 'bold' }
});