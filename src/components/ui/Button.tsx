import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    ViewStyle,
} from "react-native"
import { colors, radius, spacing } from "@/theme/colors"

interface Props {
    title: string
    onPress?: () => void
    variant?: "primary" | "secondary" | "ghost" | "danger"
    disabled?: boolean
    loading?: boolean
    style?: ViewStyle
    fullWidth?: boolean
}

export function Button({
    title,
    onPress,
    variant = "primary",
    disabled,
    loading,
    style,
    fullWidth,
}: Props) {
    const palette = paletteFor(variant, disabled ?? loading ?? false)
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || loading}
            style={({ pressed }) => [
                styles.base,
                { backgroundColor: palette.bg },
                palette.border ? { borderWidth: 1, borderColor: palette.border } : null,
                fullWidth ? { width: "100%" } : null,
                pressed ? { opacity: 0.85 } : null,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={palette.fg} />
            ) : (
                <Text style={[styles.text, { color: palette.fg }]}>{title}</Text>
            )}
        </Pressable>
    )
}

function paletteFor(variant: Props["variant"], inactive: boolean) {
    const dim = inactive ? 0.5 : 1
    switch (variant) {
        case "secondary":
            return {
                bg: "transparent",
                fg: colors.navy,
                border: colors.border,
                opacity: dim,
            }
        case "ghost":
            return { bg: "transparent", fg: colors.navy, border: null, opacity: dim }
        case "danger":
            return { bg: colors.error, fg: "#fff", border: null, opacity: dim }
        default:
            return { bg: colors.primary, fg: "#fff", border: null, opacity: dim }
    }
}

const styles = StyleSheet.create({
    base: {
        height: 48,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
    },
    text: {
        fontSize: 15,
        fontWeight: "600",
    },
})
