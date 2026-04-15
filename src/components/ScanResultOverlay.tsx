import { useEffect } from "react"
import { StyleSheet, Text, View } from "react-native"
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated"
import { Check, X, AlertTriangle } from "lucide-react-native"
import { Button } from "@/components/ui/Button"
import { colors, radius, spacing } from "@/theme/colors"
import type { CheckInResult } from "@/types/api"

interface Props {
    result: CheckInResult | null
    onDismiss: () => void
}

export function ScanResultOverlay({ result, onDismiss }: Props) {
    const scale = useSharedValue(0.9)
    const opacity = useSharedValue(0)

    useEffect(() => {
        if (result) {
            scale.value = withSpring(1, { damping: 18, stiffness: 200 })
            opacity.value = withTiming(1, { duration: 180 })
        } else {
            scale.value = 0.9
            opacity.value = 0
        }
    }, [result, opacity, scale])

    const aStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }))

    if (!result) return null

    const kind = kindFor(result)
    const tone = toneFor(kind)

    return (
        <View style={styles.backdrop} pointerEvents="box-none">
            <Animated.View style={[styles.card, aStyle]}>
                <View style={[styles.iconWrap, { backgroundColor: tone.iconBg }]}>
                    {kind === "ok" ? (
                        <Check color="#fff" size={36} strokeWidth={3} />
                    ) : kind === "duplicate" ? (
                        <AlertTriangle color="#fff" size={34} strokeWidth={2.5} />
                    ) : (
                        <X color="#fff" size={36} strokeWidth={3} />
                    )}
                </View>

                <Text style={[styles.title, { color: tone.fg }]}>
                    {titleFor(kind)}
                </Text>

                {result.attendee?.name ? (
                    <Text style={styles.name}>{result.attendee.name}</Text>
                ) : null}
                {result.attendee?.email ? (
                    <Text style={styles.email}>{result.attendee.email}</Text>
                ) : null}

                <Text style={styles.message}>{result.message}</Text>

                {result.existing_checkin ? (
                    <View style={styles.meta}>
                        <Text style={styles.metaText}>
                            First scan at{" "}
                            {new Date(result.existing_checkin.checked_in_at).toLocaleTimeString()}
                            {result.existing_checkin.gate_name
                                ? ` · ${result.existing_checkin.gate_name}`
                                : ""}
                        </Text>
                    </View>
                ) : null}

                {result.stats ? (
                    <View style={styles.stats}>
                        <StatText label="Checked in" value={result.stats.checkedIn} />
                        <StatText label="Pending" value={result.stats.pending} />
                        <StatText label="Total" value={result.stats.total} />
                    </View>
                ) : null}

                <Button
                    title="Scan next"
                    onPress={onDismiss}
                    fullWidth
                    variant={kind === "ok" ? "primary" : "secondary"}
                    style={{ marginTop: spacing.lg }}
                />
            </Animated.View>
        </View>
    )
}

function StatText({ label, value }: { label: string; value: number }) {
    return (
        <View style={styles.statCol}>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    )
}

// ----------------------------------------------------------------------------
function kindFor(result: CheckInResult): "ok" | "duplicate" | "deny" {
    if (result.success) return "ok"
    if (result.outcome === "duplicate_already_checked_in") return "duplicate"
    return "deny"
}

function titleFor(kind: "ok" | "duplicate" | "deny") {
    return kind === "ok" ? "Admitted" : kind === "duplicate" ? "Already checked in" : "Denied"
}

function toneFor(kind: "ok" | "duplicate" | "deny") {
    switch (kind) {
        case "ok":
            return { iconBg: colors.success, fg: colors.success }
        case "duplicate":
            return { iconBg: colors.warning, fg: colors.warning }
        default:
            return { iconBg: colors.error, fg: colors.error }
    }
}

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(5, 6, 20, 0.55)",
        alignItems: "center",
        justifyContent: "center",
        padding: spacing.xl,
    },
    card: {
        width: "100%",
        backgroundColor: "#fff",
        borderRadius: radius.xl,
        padding: spacing.xl,
        alignItems: "center",
    },
    iconWrap: {
        width: 72,
        height: 72,
        borderRadius: 36,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: spacing.md,
    },
    title: {
        fontSize: 22,
        fontWeight: "800",
        marginBottom: 4,
    },
    name: {
        fontSize: 17,
        fontWeight: "700",
        color: colors.navy,
        marginTop: 6,
    },
    email: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: 4,
    },
    message: {
        fontSize: 14,
        color: colors.text,
        textAlign: "center",
        marginTop: spacing.sm,
    },
    meta: {
        marginTop: spacing.md,
        padding: 10,
        borderRadius: radius.sm,
        backgroundColor: "#FFF7E6",
    },
    metaText: {
        fontSize: 12,
        color: "#92400E",
        textAlign: "center",
    },
    stats: {
        flexDirection: "row",
        justifyContent: "space-around",
        alignSelf: "stretch",
        marginTop: spacing.lg,
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.borderSubtle,
    },
    statCol: {
        alignItems: "center",
    },
    statValue: {
        fontSize: 18,
        fontWeight: "800",
        color: colors.navy,
    },
    statLabel: {
        fontSize: 11,
        color: colors.textMuted,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
})
