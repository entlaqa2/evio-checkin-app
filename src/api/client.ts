import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios"
import { Platform } from "react-native"
import { API_BASE_URL } from "@/config/env"
import { useAuthStore } from "@/auth/auth-store"

const http: AxiosInstance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        "X-Client": `evio-checkin-${Platform.OS}`,
    },
})

// -- Request: attach access token -------------------------------------------
http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken
    if (token) {
        config.headers = config.headers ?? {}
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// -- Response: refresh on 401 once ------------------------------------------
let refreshPromise: Promise<void> | null = null

async function refreshAccessToken(): Promise<void> {
    const { refreshToken, updateTokens, clear } = useAuthStore.getState()
    if (!refreshToken) {
        await clear()
        throw new Error("No refresh token")
    }

    try {
        const res = await axios.post(
            `${API_BASE_URL}/api/mobile/v1/auth/refresh`,
            { refreshToken },
            { timeout: 15000 }
        )
        await updateTokens(res.data.tokens)
    } catch (err) {
        await clear()
        throw err
    }
}

http.interceptors.response.use(
    (r) => r,
    async (error: AxiosError & { config?: InternalAxiosRequestConfig & { _retried?: boolean } }) => {
        const status = error.response?.status
        const original = error.config
        if (status === 401 && original && !original._retried) {
            original._retried = true
            try {
                if (!refreshPromise) refreshPromise = refreshAccessToken().finally(() => {
                    refreshPromise = null
                })
                await refreshPromise
                const token = useAuthStore.getState().accessToken
                if (token) {
                    original.headers = original.headers ?? {}
                    original.headers.Authorization = `Bearer ${token}`
                }
                return http(original)
            } catch {
                // fall through to reject with the original error
            }
        }
        return Promise.reject(error)
    }
)

export { http }

// ----------------------------------------------------------------------------
// Error surface helper
// ----------------------------------------------------------------------------
export function extractErrorMessage(err: unknown, fallback = "Something went wrong"): string {
    if (axios.isAxiosError(err)) {
        const data = err.response?.data as { error?: string } | undefined
        return data?.error ?? err.message ?? fallback
    }
    if (err instanceof Error) return err.message
    return fallback
}
