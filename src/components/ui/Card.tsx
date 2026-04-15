import { Platform, StyleSheet, View, ViewProps, ViewStyle } from "react-native"
import { colors } from "@/theme/colors"

interface Props extends ViewProps {
    /** Color for the thin top band. Pass null to hide. Default: colors.navy */
    bandColor?: string | null
}

const SHADOW = Platform.select({
    ios: { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 2 },
}) as ViewStyle

export function Card({ bandColor = colors.navy, style, children, ...rest }: Props) {
    return (
        <View style={[s.card, style]} {...rest}>
            {bandColor !== null && <View style={[s.band, { backgroundColor: bandColor }]} />}
            <View style={s.body}>{children}</View>
        </View>
    )
}

const s = StyleSheet.create({
    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        ...SHADOW,
    },
    band: { height: 4 },
    body: { padding: 16 },
})
