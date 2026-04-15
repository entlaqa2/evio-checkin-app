import { useEffect } from "react"
import { StyleSheet, View, ViewStyle } from "react-native"
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
    Easing,
    cancelAnimation,
} from "react-native-reanimated"

interface Props {
    width?: number | `${number}%`
    height?: number
    radius?: number
    style?: ViewStyle
}

export function Skeleton({ width = "100%", height = 16, radius: r = 8, style }: Props) {
    const opacity = useSharedValue(0.35)

    useEffect(() => {
        opacity.value = withRepeat(
            withSequence(
                withTiming(0.8, { duration: 800, easing: Easing.inOut(Easing.ease) }),
                withTiming(0.35, { duration: 800, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            false
        )
        return () => cancelAnimation(opacity)
    }, [opacity])

    const animStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }))

    return (
        <Animated.View
            style={[
                {
                    width: width as any,
                    height,
                    borderRadius: r,
                    backgroundColor: "#E2E8F0",
                },
                animStyle,
                style,
            ]}
        />
    )
}

/** A row of skeleton elements for a card layout */
export function SkeletonCard({
    bandColor = "#E2E8F0",
    lines = 3,
    style,
}: {
    bandColor?: string
    lines?: number
    style?: ViewStyle
}) {
    return (
        <View style={[s.card, style]}>
            <View style={[s.band, { backgroundColor: bandColor }]} />
            <View style={s.body}>
                {Array.from({ length: lines }).map((_, i) => (
                    <Skeleton
                        key={i}
                        width={i === 0 ? "50%" : i === lines - 1 ? "70%" : "100%"}
                        height={i === 0 ? 14 : 20}
                    />
                ))}
            </View>
        </View>
    )
}

const s = StyleSheet.create({
    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    band: { height: 4 },
    body: { padding: 16, gap: 12 },
})
