import * as LocalAuthentication from "expo-local-authentication"

export async function isBiometricAvailable(): Promise<boolean> {
    const hasHardware = await LocalAuthentication.hasHardwareAsync()
    if (!hasHardware) return false
    const enrolled = await LocalAuthentication.isEnrolledAsync()
    return enrolled
}

export async function promptBiometric(reason = "Unlock Evio Check-in"): Promise<boolean> {
    try {
        const result = await LocalAuthentication.authenticateAsync({
            promptMessage: reason,
            disableDeviceFallback: false,
            cancelLabel: "Use password",
        })
        return result.success
    } catch {
        return false
    }
}
