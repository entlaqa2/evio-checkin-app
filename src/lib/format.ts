/**
 * Human-readable date/time formatters for the mobile app.
 */

/**
 * Format a date string to "Wed, May 28, 2026"
 */
export function formatDate(raw: string | null | undefined): string {
    if (!raw) return ""
    try {
        const d = new Date(raw)
        if (isNaN(d.getTime())) return raw
        return d.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
        })
    } catch {
        return raw
    }
}

/**
 * Format a time string like "09:00:00" or "09:00" to "9:00 AM"
 */
export function formatTime(raw: string | null | undefined): string {
    if (!raw) return ""
    try {
        // Handle HH:MM:SS or HH:MM
        const parts = raw.split(":")
        if (parts.length < 2) return raw
        const h = parseInt(parts[0], 10)
        const m = parseInt(parts[1], 10)
        if (isNaN(h) || isNaN(m)) return raw
        const ampm = h >= 12 ? "PM" : "AM"
        const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
        return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`
    } catch {
        return raw
    }
}

/**
 * Format a time range like "9:00 AM - 10:00 AM"
 */
export function formatTimeRange(
    start: string | null | undefined,
    end: string | null | undefined
): string {
    const s = formatTime(start)
    const e = formatTime(end)
    if (s && e) return `${s} - ${e}`
    if (s) return s
    return ""
}

/**
 * Format a date string to "May 28" (short, no year)
 */
export function formatDateShort(raw: string | null | undefined): string {
    if (!raw) return ""
    try {
        const d = new Date(raw)
        if (isNaN(d.getTime())) return raw
        return d.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
        })
    } catch {
        return raw
    }
}
