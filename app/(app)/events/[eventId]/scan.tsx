import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
    Alert,
    Dimensions,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import { CameraView, useCameraPermissions } from "expo-camera"
import * as Haptics from "expo-haptics"
import {
    X,
    ChevronDown,
    Flashlight,
    FlashlightOff,
    DoorOpen,
    CalendarCheck,
    Check,
    ScanLine,
    ArrowLeft,
} from "lucide-react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useQuery } from "@tanstack/react-query"
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
    Easing,
    cancelAnimation,
} from "react-native-reanimated"

import { EventsApi } from "@/api/events"
import { extractErrorMessage } from "@/api/client"
import { formatTime } from "@/lib/format"
import { ScanResultOverlay } from "@/components/ScanResultOverlay"
import { colors, radius, spacing } from "@/theme/colors"
import type {
    CheckInResult,
    EventDetail,
    Gate,
    SecurityAssignment,
    SessionLite,
} from "@/types/api"

const { width: SCREEN_W } = Dimensions.get("window")
const RETICLE_SIZE = Math.min(SCREEN_W * 0.7, 280)
const CORNER_LEN = 32
const CORNER_THICK = 4
const COOLDOWN_MS = 1500
const EVENT_ENTRY_ID = "__event__"

// ─── Assignment helpers ──────────────────────────────────────────────────────
function hasEventWideAssignment(a: SecurityAssignment[]) {
    return a.some(r => r.gate_id === null && r.session_id === null)
}
function getAllowedGates(gates: Gate[], a: SecurityAssignment[]) {
    const active = gates.filter(g => g.is_active)
    if (hasEventWideAssignment(a)) return active
    const ids = new Set(a.filter(r => r.gate_id).map(r => r.gate_id as string))
    return active.filter(g => ids.has(g.id))
}
function getAllowedSessions(sessions: SessionLite[], a: SecurityAssignment[]) {
    if (hasEventWideAssignment(a)) return sessions
    const ids = new Set(a.filter(r => r.session_id).map(r => r.session_id as string))
    if (ids.size === 0) return sessions
    return sessions.filter(s => ids.has(s.id))
}
function canSkipGate(a: SecurityAssignment[]) {
    return hasEventWideAssignment(a)
}

// ─── Corner bracket component ────────────────────────────────────────────────
function ScanCorners() {
    const c = "rgba(255,255,255,0.85)"
    const base = { position: "absolute" as const, borderColor: c }
    return (
        <>
            <View style={[base, { top: 0, left: 0, width: CORNER_LEN, height: CORNER_LEN, borderTopWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK, borderTopLeftRadius: 14 }]} />
            <View style={[base, { top: 0, right: 0, width: CORNER_LEN, height: CORNER_LEN, borderTopWidth: CORNER_THICK, borderRightWidth: CORNER_THICK, borderTopRightRadius: 14 }]} />
            <View style={[base, { bottom: 0, left: 0, width: CORNER_LEN, height: CORNER_LEN, borderBottomWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK, borderBottomLeftRadius: 14 }]} />
            <View style={[base, { bottom: 0, right: 0, width: CORNER_LEN, height: CORNER_LEN, borderBottomWidth: CORNER_THICK, borderRightWidth: CORNER_THICK, borderBottomRightRadius: 14 }]} />
        </>
    )
}

// ─── Scanning line animation ─────────────────────────────────────────────────
function ScanningLine() {
    const translateY = useSharedValue(0)
    useEffect(() => {
        translateY.value = withRepeat(
            withSequence(
                withTiming(RETICLE_SIZE - 4, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
                withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
            ),
            -1, false
        )
        return () => cancelAnimation(translateY)
    }, [translateY])
    const style = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }))
    return (
        <Animated.View style={[{
            position: "absolute", top: 0, left: 8, right: 8,
            height: 2, backgroundColor: colors.primary, borderRadius: 1,
            shadowColor: colors.primary, shadowOpacity: 0.6, shadowRadius: 8,
            shadowOffset: { width: 0, height: 0 }, elevation: 4,
        }, style]} />
    )
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function ScanScreen() {
    const router = useRouter()
    const { eventId } = useLocalSearchParams<{ eventId: string }>()

    const [permission, requestPermission] = useCameraPermissions()
    const [torch, setTorch] = useState(false)
    const [busy, setBusy] = useState(false)
    const [result, setResult] = useState<CheckInResult | null>(null)
    const lastScanRef = useRef<{ value: string; at: number } | null>(null)

    const [modeId, setModeId] = useState<string>(EVENT_ENTRY_ID)
    const [gateId, setGateId] = useState<string | null>(null)
    const [showMode, setShowMode] = useState(false)
    const [showGate, setShowGate] = useState(false)
    const [gateInit, setGateInit] = useState(false)

    const detail = useQuery<EventDetail>({
        queryKey: ["event-detail", eventId],
        queryFn: () => EventsApi.detail(eventId!),
        enabled: !!eventId,
    })

    const assignments = detail.data?.assignments ?? []
    const gates = useMemo(() => getAllowedGates(detail.data?.gates ?? [], assignments), [detail.data?.gates, assignments])
    const sessions = useMemo(() => getAllowedSessions(detail.data?.sessions ?? [], assignments), [detail.data?.sessions, assignments])
    const eventName = detail.data?.event.name ?? "Event"
    const allowNoGate = canSkipGate(assignments)

    // Auto-select gate
    useEffect(() => {
        if (gateInit || gates.length === 0) return
        if (gates.length >= 1 && !allowNoGate) setGateId(gates[0].id)
        else if (gates.length === 1) setGateId(gates[0].id)
        setGateInit(true)
    }, [gates, allowNoGate, gateInit])

    const selectedSession = (detail.data?.sessions ?? []).find(s => s.id === modeId)
    const selectedGate = (detail.data?.gates ?? []).find(g => g.id === gateId)
    const singleGate = gates.length === 1 && !allowNoGate
    const noGates = gates.length === 0

    useEffect(() => {
        if (permission && !permission.granted && permission.canAskAgain) requestPermission()
    }, [permission, requestPermission])

    // ── Scan handler ─────────────────────────────────────────────────────────
    const onScanned = useCallback(async ({ data }: { data: string }) => {
        if (busy || result) return
        const now = Date.now()
        const last = lastScanRef.current
        if (last && last.value === data && now - last.at < COOLDOWN_MS) return
        lastScanRef.current = { value: data, at: now }

        setBusy(true)
        try {
            const response = modeId === EVENT_ENTRY_ID
                ? await EventsApi.scanForEvent({ eventId: eventId!, qr: data, gateId })
                : await EventsApi.scanForSession({ sessionId: modeId, qr: data, gateId })
            const hap = response.success
                ? Haptics.NotificationFeedbackType.Success
                : response.outcome === "duplicate_already_checked_in"
                    ? Haptics.NotificationFeedbackType.Warning
                    : Haptics.NotificationFeedbackType.Error
            await Haptics.notificationAsync(hap)
            setResult(response)
        } catch (err) {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
            Alert.alert("Scan failed", extractErrorMessage(err))
        } finally {
            setBusy(false)
        }
    }, [modeId, gateId, eventId, busy, result])

    function dismiss() {
        setResult(null)
        setTimeout(() => { lastScanRef.current = null }, 200)
    }

    function closeDropdowns() { setShowMode(false); setShowGate(false) }

    // ── Permission screens ───────────────────────────────────────────────────
    if (!permission || !permission.granted) {
        return (
            <View style={s.permWrap}>
                <Stack.Screen options={{ headerShown: false }} />
                <ScanLine size={48} color={colors.primary} style={{ marginBottom: 16 }} />
                <Text style={s.permTitle}>Camera Access Needed</Text>
                <Text style={s.permBody}>
                    We need your camera to scan attendee QR codes.
                </Text>
                {permission?.canAskAgain !== false && (
                    <Pressable style={s.permBtn} onPress={requestPermission}>
                        <Text style={s.permBtnText}>Allow Camera</Text>
                    </Pressable>
                )}
            </View>
        )
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <View style={{ flex: 1, backgroundColor: "#000" }}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Camera */}
            <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                enableTorch={torch}
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                onBarcodeScanned={result ? undefined : onScanned}
            />

            {/* Semi-transparent vignette */}
            <View pointerEvents="none" style={s.vignette} />

            {/* Reticle with corners + scanning line */}
            <View pointerEvents="none" style={s.reticleWrap}>
                <View style={s.reticle}>
                    <ScanCorners />
                    <ScanningLine />
                </View>
            </View>

            {/* ── Top header ─────────────────────────────────────────────── */}
            <SafeAreaView edges={["top"]} style={s.header}>
                <View style={s.headerInner}>
                    <Pressable onPress={() => router.back()} style={s.headerBtn} hitSlop={12}>
                        <ArrowLeft size={20} color="#fff" />
                    </Pressable>

                    <View style={s.headerCenter}>
                        <Text style={s.headerTitle} numberOfLines={1}>{eventName}</Text>
                        {singleGate && (
                            <Text style={s.headerSub} numberOfLines={1}>{gates[0].name}</Text>
                        )}
                    </View>

                    <Pressable
                        onPress={() => setTorch(t => !t)}
                        style={[s.headerBtn, torch && { backgroundColor: colors.primary }]}
                        hitSlop={12}
                    >
                        {torch
                            ? <Flashlight size={18} color="#fff" />
                            : <FlashlightOff size={18} color="rgba(255,255,255,0.7)" />}
                    </Pressable>
                </View>
            </SafeAreaView>

            {/* ── Selector pills ─────────────────────────────────────────── */}
            <SafeAreaView edges={["top"]} style={s.pillsWrap}>
                <View style={s.pillsRow}>
                    {/* Mode pill */}
                    <Pressable
                        style={[s.pill, showMode && s.pillOpen]}
                        onPress={() => { setShowMode(!showMode); setShowGate(false) }}
                    >
                        {modeId === EVENT_ENTRY_ID
                            ? <DoorOpen size={15} color="#fff" />
                            : <CalendarCheck size={15} color="#fff" />}
                        <Text style={s.pillText} numberOfLines={1}>
                            {modeId === EVENT_ENTRY_ID ? "Event Entry" : selectedSession?.title ?? "Session"}
                        </Text>
                        <ChevronDown size={13} color="rgba(255,255,255,0.6)" />
                    </Pressable>

                    {/* Gate pill */}
                    {!noGates && !singleGate && (
                        <Pressable
                            style={[s.pill, s.pillSmall, showGate && s.pillOpen]}
                            onPress={() => { setShowGate(!showGate); setShowMode(false) }}
                        >
                            <DoorOpen size={14} color="#fff" />
                            <Text style={s.pillText} numberOfLines={1}>
                                {selectedGate?.name ?? "Gate"}
                            </Text>
                            <ChevronDown size={13} color="rgba(255,255,255,0.6)" />
                        </Pressable>
                    )}
                </View>
            </SafeAreaView>

            {/* ── Dropdown backdrop (tap to dismiss) ─────────────────────── */}
            {(showMode || showGate) && (
                <Pressable style={StyleSheet.absoluteFill} onPress={closeDropdowns} />
            )}

            {/* ── Mode dropdown ──────────────────────────────────────────── */}
            {showMode && (
                <SafeAreaView edges={["top"]} style={s.dropWrap}>
                    <View style={s.drop}>
                        <ScrollView style={{ maxHeight: 340 }} bounces={false}>
                            <DropItem
                                label="Event Entry"
                                hint="Any approved attendee"
                                icon={<DoorOpen size={16} color={modeId === EVENT_ENTRY_ID ? "#fff" : colors.navy} />}
                                active={modeId === EVENT_ENTRY_ID}
                                onPress={() => { setModeId(EVENT_ENTRY_ID); setShowMode(false) }}
                            />
                            {sessions.map(ses => (
                                <DropItem
                                    key={ses.id}
                                    label={ses.title}
                                    hint={
                                        (ses.access_mode === "restricted" ? "Restricted" : "Public") +
                                        (ses.start_time ? ` · ${formatTime(ses.start_time)}` : "")
                                    }
                                    icon={<CalendarCheck size={16} color={modeId === ses.id ? "#fff" : colors.navy} />}
                                    active={modeId === ses.id}
                                    onPress={() => { setModeId(ses.id); setShowMode(false) }}
                                />
                            ))}
                        </ScrollView>
                    </View>
                </SafeAreaView>
            )}

            {/* ── Gate dropdown ──────────────────────────────────────────── */}
            {showGate && !singleGate && !noGates && (
                <SafeAreaView edges={["top"]} style={s.dropWrap}>
                    <View style={s.drop}>
                        <ScrollView style={{ maxHeight: 300 }} bounces={false}>
                            {allowNoGate && (
                                <DropItem
                                    label="No gate"
                                    icon={<DoorOpen size={16} color={!gateId ? "#fff" : colors.textMuted} />}
                                    active={!gateId}
                                    onPress={() => { setGateId(null); setShowGate(false) }}
                                />
                            )}
                            {gates.map(g => (
                                <DropItem
                                    key={g.id}
                                    label={g.name}
                                    hint={g.description ?? undefined}
                                    icon={<DoorOpen size={16} color={gateId === g.id ? "#fff" : colors.navy} />}
                                    active={gateId === g.id}
                                    onPress={() => { setGateId(g.id); setShowGate(false) }}
                                />
                            ))}
                        </ScrollView>
                    </View>
                </SafeAreaView>
            )}

            {/* ── Bottom status ──────────────────────────────────────────── */}
            <SafeAreaView edges={["bottom"]} style={s.bottomWrap}>
                <View style={s.bottomCard}>
                    <View style={[s.dot, { backgroundColor: busy ? colors.warning : colors.success }]} />
                    <Text style={s.bottomText}>
                        {busy ? "Processing…" : modeId === EVENT_ENTRY_ID
                            ? "Scanning for event entry"
                            : `Scanning: ${selectedSession?.title ?? "session"}`}
                        {selectedGate ? `  ·  ${selectedGate.name}` : ""}
                    </Text>
                </View>
            </SafeAreaView>

            {/* ── Result overlay ──────────────────────────────────────────── */}
            <ScanResultOverlay result={result} onDismiss={dismiss} />
        </View>
    )
}

// ─── Dropdown item ───────────────────────────────────────────────────────────
function DropItem({ label, hint, icon, active, onPress }: {
    label: string; hint?: string; icon: React.ReactNode
    active: boolean; onPress: () => void
}) {
    return (
        <Pressable
            onPress={onPress}
            style={[s.dropItem, active && { backgroundColor: colors.primary }]}
        >
            <View style={{ width: 28, alignItems: "center" }}>{icon}</View>
            <View style={{ flex: 1 }}>
                <Text style={[s.dropLabel, active && { color: "#fff", fontWeight: "800" }]}>{label}</Text>
                {hint ? <Text style={[s.dropHint, active && { color: "rgba(255,255,255,0.7)" }]}>{hint}</Text> : null}
            </View>
            {active && <Check size={16} color="#fff" />}
        </Pressable>
    )
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const GLASS = {
    backgroundColor: "rgba(10, 12, 28, 0.65)",
    ...(Platform.OS === "ios" ? {
        // iOS backdrop blur is only possible via BlurView — fake it with darker bg
    } : {}),
}

const s = StyleSheet.create({
    // Permission
    permWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, backgroundColor: colors.bg },
    permTitle: { fontSize: 20, fontWeight: "800", color: colors.navy, marginBottom: 8 },
    permBody: { fontSize: 14, color: colors.textMuted, textAlign: "center", marginBottom: 24 },
    permBtn: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: radius.md },
    permBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },

    // Vignette
    vignette: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0,0,0,0.35)",
    },

    // Reticle
    reticleWrap: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
    },
    reticle: {
        width: RETICLE_SIZE,
        height: RETICLE_SIZE,
        // Cut a transparent hole through the vignette
        backgroundColor: "transparent",
    },

    // Header
    header: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
    },
    headerInner: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
        gap: 12,
        ...GLASS,
    },
    headerBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: "rgba(255,255,255,0.12)",
        alignItems: "center",
        justifyContent: "center",
    },
    headerCenter: { flex: 1 },
    headerTitle: { color: "#fff", fontWeight: "800", fontSize: 17 },
    headerSub: { color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 1 },

    // Selector pills
    pillsWrap: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9,
    },
    pillsRow: {
        flexDirection: "row",
        gap: 8,
        paddingHorizontal: 16,
        marginTop: 72,       // pushed below the header
    },
    pill: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: radius.full,
        ...GLASS,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.12)",
    },
    pillSmall: {
        flex: 0,
        minWidth: 110,
    },
    pillOpen: {
        borderColor: colors.primary,
        backgroundColor: "rgba(255, 72, 30, 0.25)",
    },
    pillText: {
        color: "#fff",
        fontSize: 13,
        fontWeight: "700",
        flexShrink: 1,
    },

    // Dropdown
    dropWrap: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 20,
    },
    drop: {
        marginHorizontal: 16,
        marginTop: 112,       // below pills
        borderRadius: radius.lg,
        overflow: "hidden",
        backgroundColor: "#fff",
        // Shadow
        shadowColor: "#000",
        shadowOpacity: 0.25,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 8 },
        elevation: 12,
    },
    dropItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderSubtle,
    },
    dropLabel: {
        fontSize: 15,
        fontWeight: "600",
        color: colors.navy,
    },
    dropHint: {
        fontSize: 11,
        color: colors.textMuted,
        marginTop: 2,
    },

    // Bottom status
    bottomWrap: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    bottomCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: radius.full,
        ...GLASS,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        maxWidth: 380,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    bottomText: {
        color: "#fff",
        fontSize: 13,
        fontWeight: "600",
        flexShrink: 1,
    },
})
