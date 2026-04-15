import { StyleSheet, Text, View } from "react-native"
import { colors, radius } from "@/theme/colors"

interface Props {
    label: string
    value: number | string
    tone?: "default" | "success" | "warning" | "danger"
}

export function StatChip({ label, value, tone = "default" }: Props) {
    const bg =
        tone === "success"
            ? "#DCFCE7"
            : tone === "warning"
              ? "#FEF3C7"
              : tone === "danger"
                ? "#FEE2E2"
                : "#EEF2FF"
    const fg =
        tone === "success"
            ? colors.success
            : tone === "warning"
              ? colors.warning
              : tone === "danger"
                ? colors.error
                : colors.navy

    return (
        <View style={[styles.wrap, { backgroundColor: bg }]}>
            <Text style={[styles.value, { color: fg }]}>{value}</Text>
            <Text style={[styles.label, { color: fg }]}>{label}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: {
        borderRadius: radius.md,
        paddingVertical: 10,
        paddingHorizontal: 12,
        minWidth: 90,
        alignItems: "center",
    },
    value: {
        fontSize: 22,
        fontWeight: "800",
    },
    label: {
        fontSize: 11,
        fontWeight: "600",
        textTransform: "uppercase",
        letterSpacing: 0.5,
        marginTop: 2,
    },
})
