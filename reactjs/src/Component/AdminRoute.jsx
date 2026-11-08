import Cookies from "js-cookie";
import { Navigate } from "react-router-dom";
import { useIsAdmin } from "../utils/auth";

export default function AdminRoute({ children }) {
    const { isAdmin, loading } = useIsAdmin(Cookies.get("token"));

    if (loading) {
        return <p className="p-6 text-center text-gray-600">Checking admin access…</p>;
    }

    return isAdmin ? children : <Navigate to="/" replace />;
}
