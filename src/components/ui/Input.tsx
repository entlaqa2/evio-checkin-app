import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native"
import { colors, radius, spacing } from "@/theme/colors"

interface Props extends TextInputProps {
    label?: string
    errorText?: string
}

export function Input({ label, errorText, style, ...rest }: Props) {
    return (
        <View style={{ gap: 6 }}>
            {label ? <Text style={styles.label}>{label}</Text> : null}
            <TextInput
                placeholderTextColor={colors.textMuted}
                style={[
                    styles.input,
                    errorText ? { borderColor: colors.error } : null,
                    style,
                ]}
                {...rest}
            />
            {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
        </View>
    )
}

const styles = StyleSheet.create({
    label: {
        fontSize: 13,
        fontWeight: "600",
        color: colors.navy,
    },
    input: {
        height: 48,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        fontSize: 15,
        color: colors.text,
    },
    error: {
        fontSize: 12,
        color: colors.error,
    },
})
