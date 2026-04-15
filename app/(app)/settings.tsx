import { useEffect, useState } from "react"
import {
    Alert,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    View,
} from "react-native"
import { Stack, useRouter } from "expo-router"
import {
    Fingerprint,
    LogOut,
} from "lucide-react-native"
import { AuthApi } from "@/api/auth"
import { useAuthStore } from "@/auth/auth-store"
import { SecureStorage } from "@/auth/secure-storage"
import { isBiometricAvailable, promptBiometric, getBiometricType } from "@/auth/biometric"
import { colors } from "@/theme/colors"

const SHADOW = Platform.select({
    ios: { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 2 },
}) as object

export default function SettingsScreen() {
    const router = useRouter()
    const { user, refreshToken, clear } = useAuthStore()

    const [bioAvailable, setBioAvailable] = useState(false)
    const [bioEnabled, setBioEnabled] = useState(false)
    const [bioType, setBioType] = useState<"face" | "fingerprint" | "unknown">("unknown")

    useEffect(() => {
        ; (async () => {
            const avail = await isBiometricAvailable()
            setBioAvailable(avail)
            if (avail) {
                setBioEnabled(await SecureStorage.isBiometricEnabled())
                setBioType(await getBiometricType())
            }
        })()
    }, [])

    async function toggleBio(value: boolean) {
        if (value) {
            const hasCreds = await SecureStorage.hasBioCredentials()
            if (!hasCreds) {
                Alert.alert(
                    "Sign in required",
                    "Please sign out and sign back in with your password. Biometric will be offered during login."
                )
                return
            }
            const ok = await promptBiometric("Enable biometric login")
            if (!ok) return
            await SecureStorage.setBiometricEnabled(true)
            setBioEnabled(true)
        } else {
            await SecureStorage.setBiometricEnabled(false)
            setBioEnabled(false)
        }
    }

    async function logout() {
        try {
            if (refreshToken) await AuthApi.logout(refreshToken)
        } catch { /* ignore */ }
        await clear()
        router.replace("/(auth)/login")
    }

    return (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
            <Stack.Screen
                options={{
                    title: "Settings",
                    headerTitleStyle: { fontWeight: "800", fontSize: 17, color: colors.navy },
                }}
            />
            <ScrollView contentContainerStyle={s.scroll}>
                {/* Profile card */}
                <View style={s.card}>
                    <View style={[s.band, { backgroundColor: colors.navy }]} />
                    <View style={s.cardBody}>
                        <View style={s.profileRow}>
                            <View style={s.avatar}>
                                <Text style={s.avatarText}>
                                    {(user?.full_name ?? "?")[0].toUpperCase()}
                                </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={s.profileName}>{user?.full_name ?? "—"}</Text>
                                <Text style={s.profileUser}>{user?.username ?? "—"}</Text>
                            </View>
                        </View>

                        {user?.phone && (
                            <View style={s.infoRow}>
                                <Text style={s.infoLabel}>Phone</Text>
                                <Text style={s.infoValue}>{user.phone}</Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* Security section */}
                {bioAvailable && (
                    <View style={{ gap: 8 }}>
                        <Text style={s.sectionHead}>Security</Text>

                        <View style={s.card}>
                            <View style={[s.band, { backgroundColor: colors.primary }]} />
                            <View style={[s.cardBody, { gap: 0 }]}>
                                <View style={s.settingRow}>
                                    <Fingerprint size={20} color={colors.navy} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={s.settingLabel}>
                                            {bioType === "face" ? "Face ID" : bioType === "fingerprint" ? "Fingerprint" : "Biometric"} Login
                                        </Text>
                                        <Text style={s.settingHint}>
                                            {bioType === "face"
                                                ? "Use Face ID to sign in quickly"
                                                : bioType === "fingerprint"
                                                    ? "Use your fingerprint to sign in quickly"
                                                    : "Use biometric to sign in quickly"}
                                        </Text>
                                    </View>
                                    <Switch
                                        value={bioEnabled}
                                        onValueChange={toggleBio}
                                        trackColor={{ true: colors.primary, false: "#E2E8F0" }}
                                        thumbColor="#fff"
                                    />
                                </View>
                            </View>
                        </View>
                    </View>
                )}

                {/* Logout */}
                <Pressable
                    onPress={logout}
                    style={({ pressed }) => [s.logoutBtn, pressed && { opacity: 0.9 }]}
                >
                    <LogOut size={18} color={colors.error} />
                    <Text style={s.logoutText}>Sign Out</Text>
                </Pressable>

                {/* Version */}
                <Text style={s.version}>Evio Check-in v0.1.0</Text>
            </ScrollView>
        </View>
    )
}

const s = StyleSheet.create({
    scroll: { padding: 16, gap: 16, paddingBottom: 40 },

    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        ...SHADOW,
    },
    band: { height: 4 },
    cardBody: { padding: 16, gap: 12 },

    profileRow: { flexDirection: "row", alignItems: "center", gap: 14 },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.navy,
        alignItems: "center",
        justifyContent: "center",
    },
    avatarText: { color: "#fff", fontSize: 20, fontWeight: "800" },
    profileName: { fontSize: 17, fontWeight: "800", color: colors.navy },
    profileUser: { fontSize: 13, color: colors.textMuted, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" },
    infoRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.borderSubtle,
    },
    infoLabel: { fontSize: 13, color: colors.textMuted },
    infoValue: { fontSize: 13, fontWeight: "600", color: colors.navy },

    sectionHead: {
        fontSize: 13,
        fontWeight: "800",
        color: colors.navy,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },

    settingRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 14,
    },
    settingLabel: { fontSize: 15, fontWeight: "600", color: colors.navy },
    settingHint: { fontSize: 12, color: colors.textMuted, marginTop: 1 },

    logoutBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        height: 50,
        backgroundColor: "#FEF2F2",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#FECACA",
    },
    logoutText: { fontSize: 15, fontWeight: "700", color: colors.error },

    version: { textAlign: "center", fontSize: 12, color: colors.textMuted },
})
