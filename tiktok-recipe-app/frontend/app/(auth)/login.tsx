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

export default function LoginScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [secureText, setSecureText] = useState(true);

    const handleLogin = async () => {
        if (!email.trim() || !password.trim()) {
            Alert.alert("Missing Fields", "Please enter both your email and password.");
            return;
        }

        setLoading(true);

        try {
            // 🔐 Hit Supabase Auth Login Endpoint
            const { data, error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password: password,
            });

            if (error) throw error;

            // On success, Supabase automatically stores the session token locally.
            // Navigate the user straight into the core App/Home tabs layout!
            console.log("Logged in successfully:", data.user?.id);
            router.replace('/(tabs)');

        } catch (error: any) {
            Alert.alert("Login Failed", error.message || "Invalid email or password.");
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
                    {/* Brand Banner */}
                    <View style={styles.brandWrapper}>
                        <Ionicons name="restaurant" size={42} color="#7A7265" />
                        <Text style={styles.title}>Gruberoo</Text>
                        <Text style={styles.subtitle}>Log in to access your personal digital cookbook.</Text>
                    </View>

                    {/* Form Controls */}
                    <View style={styles.formWrapper}>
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

                        {/* Login Button */}
                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleLogin}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FAF8F5" />
                            ) : (
                                <>
                                    <Text style={styles.submitButtonText}>Log Into Kitchen</Text>
                                    <Ionicons name="log-in-outline" size={16} color="#FAF8F5" />
                                </>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Navigation Toggle */}
                    <TouchableOpacity
                        style={styles.footerLink}
                        onPress={() => router.push('/(auth)/register')}
                    >
                        <Text style={styles.footerLinkText}>
                            New to the kitchen? <Text style={styles.footerLinkBold}>Create an Account</Text>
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
    title: { fontSize: 28, fontWeight: 'bold', color: '#2C2B26', marginTop: 12, letterSpacing: 0.5 },
    subtitle: { fontSize: 14, color: '#A49B8E', textAlign: 'center', marginTop: 6, paddingHorizontal: 24 },
    formWrapper: { width: '100%' },
    inputLabel: { fontSize: 13, fontWeight: '600', color: '#2C2B26', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6DFD3', borderRadius: 10, paddingHorizontal: 12, height: 48, marginBottom: 18 },
    inputIcon: { marginRight: 8 },
    inputField: { flex: 1, color: '#2C2B26', fontSize: 15 },
    submitButton: { flexDirection: 'row', backgroundColor: '#7A7265', borderRadius: 10, height: 48, justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10 },
    submitButtonDisabled: { opacity: 0.6 },
    submitButtonText: { color: '#FAF8F5', fontSize: 15, fontWeight: 'bold' },
    footerLink: { alignItems: 'center', marginTop: 24 },
    footerLinkText: { fontSize: 14, color: '#A49B8E' },
    footerLinkBold: { color: '#7A7265', fontWeight: 'bold' }
});