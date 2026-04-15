import { useCallback, useEffect, useRef, useState } from "react"
import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import { CameraView, useCameraPermissions } from "expo-camera"
import * as Haptics from "expo-haptics"
import { X } from "lucide-react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { EventsApi } from "@/api/events"
import { extractErrorMessage } from "@/api/client"
import { ScanResultOverlay } from "@/components/ScanResultOverlay"
import { useScanContext } from "@/state/scan-context-store"
import { colors, radius, spacing } from "@/theme/colors"
import type { CheckInResult } from "@/types/api"

const COOLDOWN_MS = 1500

export default function ScanScreen() {
    const router = useRouter()
    const params = useLocalSearchParams<{ eventId: string }>()
    const context = useScanContext((s) => s.context)
    const [permission, requestPermission] = useCameraPermissions()
    const [torch, setTorch] = useState(false)
    const [busy, setBusy] = useState(false)
    const [result, setResult] = useState<CheckInResult | null>(null)
    const lastScanRef = useRef<{ value: string; at: number } | null>(null)

    useEffect(() => {
        if (!context || context.eventId !== params.eventId) {
            Alert.alert("No scan context", "Please pick a mode first.")
            router.back()
        }
    }, [context, params.eventId, router])

    useEffect(() => {
        if (permission && !permission.granted && permission.canAskAgain) {
            requestPermission()
        }
    }, [permission, requestPermission])

    const onScanned = useCallback(
        async ({ data }: { data: string }) => {
            if (!context) return
            if (busy || result) return
            const now = Date.now()
            const last = lastScanRef.current
            // Debounce same QR (avoid continuous re-fires from the camera)
            if (last && last.value === data && now - last.at < COOLDOWN_MS) return
            lastScanRef.current = { value: data, at: now }

            setBusy(true)
            try {
                let response: CheckInResult
                if (context.scope === "event") {
                    response = await EventsApi.scanForEvent({
                        eventId: context.eventId,
                        qr: data,
                        gateId: context.gateId,
                    })
                } else {
                    response = await EventsApi.scanForSession({
                        sessionId: context.sessionId!,
                        qr: data,
                        gateId: context.gateId,
                    })
                }

                if (response.success) {
                    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
                } else if (response.outcome === "duplicate_already_checked_in") {
                    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
                } else {
                    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
                }
                setResult(response)
            } catch (err) {
                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
                Alert.alert("Scan failed", extractErrorMessage(err))
            } finally {
                setBusy(false)
            }
        },
        [context, busy, result]
    )

    function closeOverlay() {
        setResult(null)
        // small delay so camera doesn't re-capture the same frame
        setTimeout(() => {
            lastScanRef.current = null
        }, 150)
    }

    if (!context) return null

    if (!permission) {
        return (
            <View style={styles.centered}>
                <Text style={styles.permText}>Checking camera permission…</Text>
            </View>
        )
    }
    if (!permission.granted) {
        return (
            <View style={styles.centered}>
                <Text style={styles.permText}>
                    Camera access is required to scan QR codes.
                </Text>
                <Pressable style={styles.permBtn} onPress={requestPermission}>
                    <Text style={styles.permBtnText}>Grant access</Text>
                </Pressable>
            </View>
        )
    }

    const title =
        context.scope === "session" ? context.sessionTitle ?? "Session" : "Event gate"
    const subtitle = context.gateName ? `Gate: ${context.gateName}` : null

    return (
        <View style={{ flex: 1, backgroundColor: "#000" }}>
            <Stack.Screen options={{ headerShown: false }} />

            <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                enableTorch={torch}
                barcodeScannerSettings={{
                    barcodeTypes: ["qr"],
                }}
                onBarcodeScanned={result ? undefined : onScanned}
            />

            {/* Darken edges with a "window" cutout */}
            <View pointerEvents="none" style={styles.mask}>
                <View style={styles.reticle} />
            </View>

            <SafeAreaView edges={["top"]} style={styles.topBar}>
                <Pressable onPress={() => router.back()} style={styles.iconBtn}>
                    <X size={22} color="#fff" />
                </Pressable>
                <View style={{ flex: 1 }}>
                    <Text style={styles.topTitle} numberOfLines={1}>
                        {title}
                    </Text>
                    {subtitle ? (
                        <Text style={styles.topSubtitle} numberOfLines={1}>
                            {subtitle}
                        </Text>
                    ) : null}
                </View>
                <Pressable
                    onPress={() => setTorch((t) => !t)}
                    style={styles.iconBtn}
                >
                    <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>
                        {torch ? "🔦 on" : "🔦"}
                    </Text>
                </Pressable>
            </SafeAreaView>

            <SafeAreaView edges={["bottom"]} style={styles.bottomHint}>
                <Text style={styles.hintText}>
                    {context.scope === "session"
                        ? "Scanning for session check-in"
                        : "Scanning for event entry"}
                </Text>
            </SafeAreaView>

            <ScanResultOverlay result={result} onDismiss={closeOverlay} />
        </View>
    )
}

const styles = StyleSheet.create({
    centered: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: spacing.xl,
        backgroundColor: colors.bg,
    },
    permText: {
        fontSize: 15,
        color: colors.text,
        textAlign: "center",
        marginBottom: spacing.lg,
    },
    permBtn: {
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.lg,
        paddingVertical: 12,
        borderRadius: radius.md,
    },
    permBtnText: {
        color: "#fff",
        fontWeight: "700",
    },
    mask: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
    },
    reticle: {
        width: 260,
        height: 260,
        borderRadius: 24,
        borderWidth: 3,
        borderColor: "rgba(255,255,255,0.9)",
    },
    topBar: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: spacing.lg,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
    },
    iconBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(0,0,0,0.45)",
        alignItems: "center",
        justifyContent: "center",
    },
    topTitle: {
        color: "#fff",
        fontWeight: "800",
        fontSize: 16,
    },
    topSubtitle: {
        color: "rgba(255,255,255,0.8)",
        fontSize: 12,
    },
    bottomHint: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        paddingBottom: spacing.lg,
    },
    hintText: {
        color: "#fff",
        fontSize: 13,
        fontWeight: "600",
        backgroundColor: "rgba(0,0,0,0.45)",
        paddingHorizontal: spacing.lg,
        paddingVertical: 8,
        borderRadius: radius.full,
    },
})
