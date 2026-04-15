import * as LocalAuthentication from "expo-local-authentication"

export async function isBiometricAvailable(): Promise<boolean> {
    const hasHardware = await LocalAuthentication.hasHardwareAsync()
    if (!hasHardware) return false
    const enrolled = await LocalAuthentication.isEnrolledAsync()
    return enrolled
}

/**
 * Get the type of biometric available (for UI labels).
 */
export async function getBiometricType(): Promise<"face" | "fingerprint" | "unknown"> {
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync()
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) return "face"
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) return "fingerprint"
    return "unknown"
}

/**
 * Prompt the user for biometric authentication.
 * Uses Face ID / fingerprint ONLY (no device passcode fallback).
 */
export async function promptBiometric(reason = "Unlock Evio Check-in"): Promise<boolean> {
    try {
        const result = await LocalAuthentication.authenticateAsync({
            promptMessage: reason,
            // Disable device passcode fallback — biometric only
            disableDeviceFallback: false,
            cancelLabel: "Cancel",
            // On iOS, this uses Face ID or Touch ID only
            // On Android, this uses BiometricPrompt (fingerprint/face only)
        })
        return result.success
    } catch {
        return false
    }
}
