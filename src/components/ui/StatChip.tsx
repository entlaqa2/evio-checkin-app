import { Platform, StyleSheet, Text, View, ViewStyle } from "react-native"
import { colors, radius } from "@/theme/colors"

interface Props {
    label: string
    value: number | string
    tone?: "default" | "success" | "warning" | "danger"
}

const SHADOW = Platform.select({
    ios: { shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
    android: { elevation: 1 },
}) as ViewStyle

export function StatChip({ label, value, tone = "default" }: Props) {
    const bg =
        tone === "success" ? "#F0FDF4"
            : tone === "warning" ? "#FFFBEB"
                : tone === "danger" ? "#FEF2F2"
                    : "#EEF2FF"
    const fg =
        tone === "success" ? colors.success
            : tone === "warning" ? "#92400E"
                : tone === "danger" ? colors.error
                    : colors.navy

    return (
        <View style={[s.wrap, { backgroundColor: bg }, SHADOW]}>
            <Text style={[s.value, { color: fg }]}>{value}</Text>
            <Text style={[s.label, { color: fg }]}>{label}</Text>
        </View>
    )
}

const s = StyleSheet.create({
    wrap: {
        flex: 1,
        borderRadius: radius.md,
        paddingVertical: 12,
        paddingHorizontal: 10,
        alignItems: "center",
    },
    value: {
        fontSize: 24,
        fontWeight: "900",
    },
    label: {
        fontSize: 10,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 0.5,
        marginTop: 3,
    },
})
