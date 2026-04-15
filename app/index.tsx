import { Redirect } from "expo-router"

export default function Index() {
    // AuthGate in _layout.tsx handles the actual redirect based on session.
    // This is just the default landing when the AuthGate is still hydrating.
    return <Redirect href="/(app)/events" />
}
