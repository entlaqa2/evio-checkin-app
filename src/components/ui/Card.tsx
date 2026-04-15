import { StyleSheet, View, ViewProps } from "react-native"
import { colors, radius } from "@/theme/colors"

export function Card({ style, ...rest }: ViewProps) {
    return <View style={[styles.card, style]} {...rest} />
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
    },
})
