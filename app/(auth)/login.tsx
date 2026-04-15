import { useEffect, useState } from "react"
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native"
import { useRouter } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import { Fingerprint, LogIn, ScanLine, User, Lock, Scan } from "lucide-react-native"

import { AuthApi } from "@/api/auth"
import { extractErrorMessage } from "@/api/client"
import { useAuthStore } from "@/auth/auth-store"
import { SecureStorage } from "@/auth/secure-storage"
import { isBiometricAvailable, promptBiometric, getBiometricType } from "@/auth/biometric"
import { colors, radius, spacing } from "@/theme/colors"

const SHADOW = Platform.select({
    ios: { shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
    android: { elevation: 4 },
}) as object

export default function LoginScreen() {
    const router = useRouter()
    const { setSession } = useAuthStore()
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [bioAvailable, setBioAvailable] = useState(false)
    const [bioReady, setBioReady] = useState(false) // has stored creds
    const [bioType, setBioType] = useState<"face" | "fingerprint" | "unknown">("unknown")

    useEffect(() => {
        ;(async () => {
            const available = await isBiometricAvailable()
            setBioAvailable(available)
            if (available) {
                const enabled = await SecureStorage.isBiometricEnabled()
                const hasCreds = await SecureStorage.hasBioCredentials()
                setBioReady(enabled && hasCreds)
                setBioType(await getBiometricType())
            }
        })()
    }, [])

    async function handleLogin() {
        if (!username.trim() || !password) {
            Alert.alert("Missing fields", "Enter your username and password.")
            return
        }
        setSubmitting(true)
        try {
            const { user, tokens } = await AuthApi.login(username.trim(), password)
            await setSession(user, tokens)

            // Save credentials for biometric re-login
            const bioEnabled = await SecureStorage.isBiometricEnabled()
            if (bioEnabled) {
                await SecureStorage.saveBioCredentials(username.trim(), password)
            } else if (bioAvailable) {
                // First login + biometric available — prompt enrollment
                const ok = await promptBiometric("Enable biometric login?")
                if (ok) {
                    await SecureStorage.setBiometricEnabled(true)
                    await SecureStorage.saveBioCredentials(username.trim(), password)
                }
            }

            router.replace("/(app)/events")
        } catch (err) {
            Alert.alert("Sign in failed", extractErrorMessage(err))
        } finally {
            setSubmitting(false)
        }
    }

    async function handleBioLogin() {
        const ok = await promptBiometric(
            bioType === "face" ? "Sign in with Face ID" : "Sign in with fingerprint"
        )
        if (!ok) return

        const creds = await SecureStorage.getBioCredentials()
        if (!creds) {
            Alert.alert(
                "No saved credentials",
                "Please sign in with your password first. Biometric will work on future logins."
            )
            return
        }

        setSubmitting(true)
        try {
            const { user, tokens } = await AuthApi.login(creds.username, creds.password)
            await setSession(user, tokens)
            // Refresh stored creds (in case password was changed but old one still worked on server)
            await SecureStorage.saveBioCredentials(creds.username, creds.password)
            router.replace("/(app)/events")
        } catch (err) {
            const msg = extractErrorMessage(err)
            if (msg.includes("Invalid credentials")) {
                Alert.alert(
                    "Password changed",
                    "Your password was changed. Please sign in with your new password. Biometric will update automatically."
                )
                // Clear stale creds
                await SecureStorage.setBiometricEnabled(false)
                setBioReady(false)
            } else {
                Alert.alert("Sign in failed", msg)
            }
        } finally {
            setSubmitting(false)
        }
    }

    const bioLabel =
        bioType === "face" ? "Sign in with Face ID"
            : bioType === "fingerprint" ? "Sign in with Fingerprint"
                : "Sign in with Biometric"

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{ flex: 1, backgroundColor: colors.bg }}
        >
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView
                    contentContainerStyle={s.scroll}
                    keyboardShouldPersistTaps="handled"
                    bounces={false}
                >
                    {/* Logo */}
                    <View style={s.hero}>
                        <View style={s.logoBadge}>
                            <ScanLine size={30} color="#fff" />
                        </View>
                        <Text style={s.heroTitle}>Evio Check-in</Text>
                        <Text style={s.heroSub}>Security staff access</Text>
                    </View>

                    {/* Login card */}
                    <View style={s.card}>
                        <View style={s.cardBand} />
                        <View style={s.cardBody}>
                            <Text style={s.cardTitle}>Sign In</Text>

                            {/* Username */}
                            <View style={s.field}>
                                <Text style={s.label}>Username</Text>
                                <View style={s.inputWrap}>
                                    <User size={16} color={colors.textMuted} />
                                    <TextInput
                                        value={username}
                                        onChangeText={setUsername}
                                        placeholder="ahmed.gate"
                                        placeholderTextColor={colors.textMuted}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        returnKeyType="next"
                                        style={s.inputText}
                                    />
                                </View>
                            </View>

                            {/* Password */}
                            <View style={s.field}>
                                <Text style={s.label}>Password</Text>
                                <View style={s.inputWrap}>
                                    <Lock size={16} color={colors.textMuted} />
                                    <TextInput
                                        value={password}
                                        onChangeText={setPassword}
                                        placeholder="Your password"
                                        placeholderTextColor={colors.textMuted}
                                        secureTextEntry
                                        returnKeyType="done"
                                        onSubmitEditing={handleLogin}
                                        style={s.inputText}
                                    />
                                </View>
                            </View>

                            {/* Sign in button */}
                            <Pressable
                                onPress={handleLogin}
                                disabled={submitting}
                                style={({ pressed }) => [
                                    s.primaryBtn,
                                    pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                                    submitting && { opacity: 0.6 },
                                ]}
                            >
                                <LogIn size={18} color="#fff" />
                                <Text style={s.primaryBtnText}>
                                    {submitting ? "Signing in…" : "Sign In"}
                                </Text>
                            </Pressable>

                            {/* Biometric button */}
                            {bioReady && (
                                <Pressable
                                    onPress={handleBioLogin}
                                    disabled={submitting}
                                    style={({ pressed }) => [
                                        s.bioBtn,
                                        pressed && { opacity: 0.85 },
                                        submitting && { opacity: 0.5 },
                                    ]}
                                >
                                    <Fingerprint size={20} color={colors.navy} />
                                    <Text style={s.bioBtnText}>{bioLabel}</Text>
                                </Pressable>
                            )}
                        </View>
                    </View>

                    <Text style={s.footer}>
                        Your administrator created this account.{"\n"}
                        Lost your password? Ask them to reset it.
                    </Text>
                </ScrollView>
            </SafeAreaView>
        </KeyboardAvoidingView>
    )
}

const s = StyleSheet.create({
    scroll: {
        flexGrow: 1,
        padding: 24,
        justifyContent: "center",
        gap: 28,
    },
    hero: { alignItems: "center", gap: 8 },
    logoBadge: {
        width: 72,
        height: 72,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: colors.primary,
        shadowOpacity: 0.35,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 8 },
        elevation: 10,
    },
    heroTitle: { fontSize: 24, fontWeight: "900", color: colors.navy, letterSpacing: -0.5 },
    heroSub: { fontSize: 14, color: colors.textMuted, fontWeight: "500" },
    card: {
        backgroundColor: "#fff",
        borderRadius: 20,
        overflow: "hidden",
        ...SHADOW,
    },
    cardBand: { height: 5, backgroundColor: colors.primary },
    cardBody: { padding: 20, gap: 18 },
    cardTitle: {
        fontSize: 16,
        fontWeight: "800",
        color: colors.navy,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    field: { gap: 6 },
    label: {
        fontSize: 12,
        fontWeight: "700",
        color: colors.navy,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    inputWrap: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F8FAFC",
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        height: 50,
        paddingHorizontal: 14,
        gap: 10,
    },
    inputText: {
        flex: 1,
        fontSize: 15,
        color: colors.text,
        fontWeight: "500",
        height: 50,
    },
    primaryBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        height: 52,
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        shadowColor: colors.primary,
        shadowOpacity: 0.3,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
    },
    primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
    bioBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        height: 50,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.navy,
        backgroundColor: "#fff",
    },
    bioBtnText: { color: colors.navy, fontSize: 15, fontWeight: "700" },
    footer: {
        fontSize: 12,
        color: colors.textMuted,
        textAlign: "center",
        lineHeight: 18,
    },
})
