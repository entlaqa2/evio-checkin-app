import { useEffect, useRef } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import { Check, X, AlertTriangle, User, Mail } from "lucide-react-native"
import { colors, radius, spacing } from "@/theme/colors"
import type { CheckInResult } from "@/types/api"

interface Props {
    result: CheckInResult | null
    onDismiss: () => void
}

const AUTO_DISMISS_MS = 3500

export function ScanResultOverlay({ result, onDismiss }: Props) {
    const scale = useSharedValue(0.92)
    const opacity = useSharedValue(0)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        if (result) {
            scale.value = withSpring(1, { damping: 20, stiffness: 260 })
            opacity.value = withTiming(1, { duration: 200 })

            // Auto-dismiss successful scans
            if (result.success) {
                timerRef.current = setTimeout(onDismiss, AUTO_DISMISS_MS)
            }
        } else {
            scale.value = 0.92
            opacity.value = 0
        }
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current)
        }
    }, [result, opacity, scale, onDismiss])

    const aStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }))

    if (!result) return null

    const kind = kindOf(result)
    const tone = toneOf(kind)

    return (
        <View style={s.backdrop}>
            {/* Tap backdrop to dismiss */}
            <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} />

            <Animated.View style={[s.card, aStyle]}>
                {/* Color band at top */}
                <View style={[s.band, { backgroundColor: tone.bg }]} />

                {/* Icon */}
                <View style={[s.iconCircle, { backgroundColor: tone.bg }]}>
                    {kind === "ok" && <Check color="#fff" size={32} strokeWidth={3} />}
                    {kind === "dup" && <AlertTriangle color="#fff" size={30} strokeWidth={2.5} />}
                    {kind === "deny" && <X color="#fff" size={32} strokeWidth={3} />}
                </View>

                {/* Title */}
                <Text style={[s.title, { color: tone.fg }]}>{tone.label}</Text>

                {/* Attendee info */}
                {result.attendee?.name && (
                    <View style={s.row}>
                        <User size={14} color={colors.navy} />
                        <Text style={s.name}>{result.attendee.name}</Text>
                    </View>
                )}
                {result.attendee?.email && (
                    <View style={s.row}>
                        <Mail size={13} color={colors.textMuted} />
                        <Text style={s.email}>{result.attendee.email}</Text>
                    </View>
                )}

                {/* Message */}
                <View style={[s.msgBox, { backgroundColor: tone.msgBg }]}>
                    <Text style={[s.msgText, { color: tone.msgFg }]}>{result.message}</Text>
                </View>

                {/* Duplicate detail */}
                {result.existing_checkin && (
                    <View style={s.dupBox}>
                        <Text style={s.dupText}>
                            Previously scanned at{" "}
                            {new Date(result.existing_checkin.checked_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            {result.existing_checkin.gate_name ? ` · ${result.existing_checkin.gate_name}` : ""}
                        </Text>
                    </View>
                )}

                {/* Stats */}
                {result.stats && (
                    <View style={s.statsRow}>
                        <Stat label="In" value={result.stats.checkedIn} tone="success" />
                        <View style={s.statsDivider} />
                        <Stat label="Pending" value={result.stats.pending} tone="warning" />
                        <View style={s.statsDivider} />
                        <Stat label="Total" value={result.stats.total} tone="default" />
                    </View>
                )}

                {/* CTA */}
                <Pressable
                    style={[s.btn, { backgroundColor: kind === "ok" ? colors.primary : colors.navy }]}
                    onPress={onDismiss}
                >
                    <Text style={s.btnText}>
                        {kind === "ok" ? "Scan Next" : "Try Again"}
                    </Text>
                </Pressable>

                {kind === "ok" && (
                    <Text style={s.autoDismiss}>Auto-closing in a few seconds…</Text>
                )}
            </Animated.View>
        </View>
    )
}

// ─── Stat chip ───────────────────────────────────────────────────────────────
function Stat({ label, value, tone }: { label: string; value: number; tone: "success" | "warning" | "default" }) {
    const fg =
        tone === "success" ? colors.success
            : tone === "warning" ? colors.warning
                : colors.navy
    return (
        <View style={s.statCol}>
            <Text style={[s.statVal, { color: fg }]}>{value}</Text>
            <Text style={s.statLabel}>{label}</Text>
        </View>
    )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function kindOf(r: CheckInResult): "ok" | "dup" | "deny" {
    if (r.success) return "ok"
    if (r.outcome === "duplicate_already_checked_in") return "dup"
    return "deny"
}

function toneOf(kind: "ok" | "dup" | "deny") {
    switch (kind) {
        case "ok":
            return {
                bg: colors.success, fg: colors.success, label: "Admitted",
                msgBg: "#F0FDF4", msgFg: "#166534",
            }
        case "dup":
            return {
                bg: colors.warning, fg: "#92400E", label: "Already Checked In",
                msgBg: "#FFFBEB", msgFg: "#92400E",
            }
        default:
            return {
                bg: colors.error, fg: colors.error, label: "Entry Denied",
                msgBg: "#FEF2F2", msgFg: "#991B1B",
            }
    }
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 50,
    },
    card: {
        width: "100%",
        maxWidth: 360,
        backgroundColor: "#fff",
        borderRadius: 24,
        overflow: "hidden",
        alignItems: "center",
    },
    band: {
        width: "100%",
        height: 5,
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 24,
    },
    title: {
        fontSize: 22,
        fontWeight: "900",
        marginTop: 14,
        letterSpacing: -0.3,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 8,
        paddingHorizontal: 24,
    },
    name: {
        fontSize: 16,
        fontWeight: "700",
        color: colors.navy,
    },
    email: {
        fontSize: 13,
        color: colors.textMuted,
    },
    msgBox: {
        marginTop: 16,
        marginHorizontal: 20,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: radius.md,
        alignSelf: "stretch",
    },
    msgText: {
        fontSize: 13,
        fontWeight: "600",
        textAlign: "center",
        lineHeight: 18,
    },
    dupBox: {
        marginTop: 8,
        marginHorizontal: 20,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: radius.sm,
        backgroundColor: "#FEF3C7",
        alignSelf: "stretch",
    },
    dupText: {
        fontSize: 12,
        color: "#92400E",
        textAlign: "center",
    },
    statsRow: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "stretch",
        marginTop: 18,
        marginHorizontal: 20,
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: radius.md,
        backgroundColor: "#F8FAFC",
    },
    statsDivider: {
        width: 1,
        height: 28,
        backgroundColor: colors.border,
    },
    statCol: {
        flex: 1,
        alignItems: "center",
    },
    statVal: {
        fontSize: 20,
        fontWeight: "900",
    },
    statLabel: {
        fontSize: 10,
        fontWeight: "600",
        color: colors.textMuted,
        textTransform: "uppercase",
        letterSpacing: 0.5,
        marginTop: 2,
    },
    btn: {
        marginTop: 20,
        marginHorizontal: 20,
        marginBottom: 8,
        alignSelf: "stretch",
        height: 48,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
    },
    btnText: {
        color: "#fff",
        fontSize: 15,
        fontWeight: "700",
    },
    autoDismiss: {
        fontSize: 11,
        color: colors.textMuted,
        marginBottom: 20,
        marginTop: 4,
    },
})
