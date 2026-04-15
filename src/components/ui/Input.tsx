import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native"
import { colors, radius } from "@/theme/colors"

interface Props extends TextInputProps {
    label?: string
    errorText?: string
    icon?: React.ReactNode
}

export function Input({ label, errorText, icon, style, ...rest }: Props) {
    return (
        <View style={{ gap: 6 }}>
            {label && (
                <Text style={s.label}>{label}</Text>
            )}
            <View style={[s.wrap, errorText ? { borderColor: colors.error } : null]}>
                {icon && <View style={s.iconWrap}>{icon}</View>}
                <TextInput
                    placeholderTextColor={colors.textMuted}
                    style={[s.input, icon ? { paddingLeft: 0 } : null, style]}
                    {...rest}
                />
            </View>
            {errorText && <Text style={s.error}>{errorText}</Text>}
        </View>
    )
}

const s = StyleSheet.create({
    label: {
        fontSize: 12,
        fontWeight: "700",
        color: colors.navy,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    wrap: {
        flexDirection: "row",
        alignItems: "center",
        height: 50,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        backgroundColor: "#F8FAFC",
        borderRadius: radius.md,
        paddingHorizontal: 14,
        gap: 10,
    },
    iconWrap: {
        width: 20,
        alignItems: "center",
    },
    input: {
        flex: 1,
        height: 50,
        fontSize: 15,
        fontWeight: "500",
        color: colors.text,
    },
    error: {
        fontSize: 12,
        color: colors.error,
        fontWeight: "500",
    },
})
