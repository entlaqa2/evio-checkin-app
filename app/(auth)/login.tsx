import { useEffect, useState } from "react"
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native"
import { useRouter } from "expo-router"

import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { AuthApi } from "@/api/auth"
import { extractErrorMessage } from "@/api/client"
import { useAuthStore } from "@/auth/auth-store"
import { SecureStorage } from "@/auth/secure-storage"
import {
    isBiometricAvailable,
    promptBiometric,
} from "@/auth/biometric"
import { colors, spacing } from "@/theme/colors"

export default function LoginScreen() {
    const router = useRouter()
    const { setSession } = useAuthStore()
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [biometricAvailable, setBiometricAvailable] = useState(false)
    const [biometricEnabled, setBiometricEnabled] = useState(false)

    useEffect(() => {
        ;(async () => {
            const available = await isBiometricAvailable()
            const enabled = await SecureStorage.isBiometricEnabled()
            setBiometricAvailable(available)
            setBiometricEnabled(enabled)
        })()
    }, [])

    async function handleLogin() {
        if (!username.trim() || !password) {
            Alert.alert("Missing fields", "Please enter your username and password.")
            return
        }
        setSubmitting(true)
        try {
            const { user, tokens } = await AuthApi.login(username.trim(), password)
            await setSession(user, tokens)

            // First-time biometric enrollment prompt
            if (biometricAvailable && !biometricEnabled) {
                const ok = await promptBiometric("Enable biometric login?")
                if (ok) await SecureStorage.setBiometricEnabled(true)
            }

            router.replace("/(app)/events")
        } catch (err) {
            Alert.alert("Sign in failed", extractErrorMessage(err))
        } finally {
            setSubmitting(false)
        }
    }

    async function handleBiometricSignIn() {
        if (!biometricEnabled) return
        const ok = await promptBiometric("Sign in to Evio")
        if (!ok) return
        // If biometric succeeds, try /me with the stored access token. If the
        // token is still valid we're good; otherwise the interceptor refreshes.
        try {
            await useAuthStore.getState().hydrate()
            const { user } = await AuthApi.me()
            // hydrate already put the tokens in memory; just use them.
            const { accessToken, refreshToken } = useAuthStore.getState()
            if (accessToken && refreshToken) {
                await setSession(user, {
                    accessToken,
                    refreshToken,
                    expiresIn: "12h",
                })
                router.replace("/(app)/events")
            }
        } catch {
            Alert.alert("Session expired", "Please sign in with your password.")
        }
    }

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{ flex: 1, backgroundColor: colors.bg }}
        >
            <ScrollView
                contentContainerStyle={styles.container}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.logoWrap}>
                    <View style={styles.logoBadge}>
                        <Text style={styles.logoText}>E</Text>
                    </View>
                    <Text style={styles.title}>Evio Check-in</Text>
                    <Text style={styles.subtitle}>Security access</Text>
                </View>

                <View style={styles.form}>
                    <Input
                        label="Username"
                        value={username}
                        onChangeText={setUsername}
                        autoCapitalize="none"
                        autoCorrect={false}
                        placeholder="ahmed.gate"
                        returnKeyType="next"
                    />
                    <Input
                        label="Password"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        placeholder="Your password"
                        returnKeyType="done"
                        onSubmitEditing={handleLogin}
                    />
                    <Button
                        title="Sign in"
                        onPress={handleLogin}
                        loading={submitting}
                        fullWidth
                    />

                    {biometricAvailable && biometricEnabled ? (
                        <Button
                            title="Use biometric"
                            onPress={handleBiometricSignIn}
                            variant="secondary"
                            fullWidth
                        />
                    ) : null}
                </View>

                <Text style={styles.footer}>
                    Your administrator created this account. If you've lost your password,
                    ask them to reset it.
                </Text>
            </ScrollView>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: spacing.xl,
        justifyContent: "center",
        gap: spacing.xxl,
    },
    logoWrap: {
        alignItems: "center",
        gap: spacing.sm,
    },
    logoBadge: {
        width: 72,
        height: 72,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: colors.primary,
        shadowOpacity: 0.3,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
    },
    logoText: {
        color: "#fff",
        fontSize: 34,
        fontWeight: "800",
    },
    title: {
        fontSize: 22,
        fontWeight: "800",
        color: colors.navy,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textMuted,
    },
    form: {
        gap: spacing.md,
    },
    footer: {
        fontSize: 12,
        color: colors.textMuted,
        textAlign: "center",
    },
})
