import {
    ActivityIndicator,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    ViewStyle,
} from "react-native"
import { colors, radius } from "@/theme/colors"

interface Props {
    title: string
    onPress?: () => void
    variant?: "primary" | "secondary" | "ghost" | "danger"
    disabled?: boolean
    loading?: boolean
    style?: ViewStyle
    fullWidth?: boolean
    icon?: React.ReactNode
}

export function Button({
    title,
    onPress,
    variant = "primary",
    disabled,
    loading,
    style,
    fullWidth,
    icon,
}: Props) {
    const pal = paletteFor(variant)
    const inactive = disabled || loading

    return (
        <Pressable
            onPress={onPress}
            disabled={inactive}
            style={({ pressed }) => [
                s.base,
                { backgroundColor: pal.bg },
                pal.border ? { borderWidth: 1.5, borderColor: pal.border } : null,
                fullWidth ? { width: "100%" as any } : null,
                pressed ? { opacity: 0.9, transform: [{ scale: 0.98 }] } : null,
                inactive ? { opacity: 0.55 } : null,
                variant === "primary" ? s.primaryShadow : null,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={pal.fg} />
            ) : (
                <>
                    {icon}
                    <Text style={[s.text, { color: pal.fg }]}>{title}</Text>
                </>
            )}
        </Pressable>
    )
}

function paletteFor(v: Props["variant"]) {
    switch (v) {
        case "secondary":
            return { bg: "#fff", fg: colors.navy, border: colors.navy }
        case "ghost":
            return { bg: "transparent", fg: colors.navy, border: null }
        case "danger":
            return { bg: colors.error, fg: "#fff", border: null }
        default:
            return { bg: colors.primary, fg: "#fff", border: null }
    }
}

const s = StyleSheet.create({
    base: {
        height: 50,
        paddingHorizontal: 20,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 10,
    },
    text: {
        fontSize: 15,
        fontWeight: "700",
    },
    primaryShadow: Platform.select({
        ios: { shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
        android: { elevation: 6 },
    }) as ViewStyle,
})
