import { Navigate } from "react-router-dom";
import { useIsAdmin } from "@/utils/auth";
import useAuth from "@/hooks/useAuth";

export default function AdminRoute({ children }) {
    const { token } = useAuth();
    const { isAdmin, loading } = useIsAdmin(token);

    if (loading) {
        return <p className="p-6 text-center text-gray-600">Checking admin access…</p>;
    }

    return isAdmin ? children : <Navigate to="/" replace />;
}
