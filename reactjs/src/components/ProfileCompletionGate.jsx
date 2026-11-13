import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import api, { getApiErrorMessage } from "@/utils/api";
import useAuth from "@/hooks/useAuth";
import useApiCache from "@/hooks/useApiCache";

const PROFILE_PATH = "/complete-profile";

function isProfileComplete(client) {
    return Boolean(
        client?.firstName?.trim() &&
        client?.lastName?.trim() &&
        client?.email?.trim() &&
        client?.phone?.trim() &&
        (client?.address || client?.addras)?.trim()
    );
}

export default function ProfileCompletionGate({ children }) {
    const { token, logout } = useAuth();
    const { getCached, version } = useApiCache();
    const location = useLocation();
    const navigate = useNavigate();
    const [result, setResult] = useState({ token: null, version: -1, complete: false, error: "" });

    useEffect(() => {
        if (!token) {
            return undefined;
        }

        let active = true;
        let payload;
        try {
            payload = jwtDecode(token);
        } catch {
            logout();
            return undefined;
        }
        const userId = payload.userId || payload.id || payload.sub;
        if (!userId) {
            logout();
            return undefined;
        }

        getCached(`profile:${userId}`, async () => {
            const response = await api.get(`/auth/v1/${userId}`);
            return response.data?.data;
        })
            .then((client) => {
                if (active) {
                    setResult({
                        token,
                        version,
                        complete: isProfileComplete(client),
                        error: "",
                    });
                }
            })
            .catch((error) => {
                if (active) {
                    setResult({ token, version, complete: false, error: getApiErrorMessage(error) });
                }
            });

        return () => {
            active = false;
        };
    }, [getCached, logout, token, version]);

    const profileResult = result.token === token && result.version === version ? result : null;

    useEffect(() => {
        if (!token || !profileResult) {
            return;
        }
        if (!profileResult.error && !profileResult.complete && location.pathname !== PROFILE_PATH) {
            navigate(PROFILE_PATH, { replace: true, state: { from: location.pathname } });
        } else if (profileResult.complete && location.pathname === PROFILE_PATH) {
            navigate("/", { replace: true });
        }
    }, [location.pathname, navigate, profileResult, token]);

    if (token && !profileResult) {
        return (
            <main className="flex min-h-svh items-center justify-center bg-zinc-50 p-6">
                <p role="status" className="text-sm text-zinc-600">Checking your profile…</p>
            </main>
        );
    }

    if (profileResult?.error && location.pathname !== PROFILE_PATH) {
        return (
            <main className="flex min-h-svh items-center justify-center bg-zinc-50 p-6">
                <div className="max-w-md space-y-4 text-center">
                    <p role="alert" className="text-sm text-red-700">
                        We couldn&apos;t verify your profile. {profileResult.error}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            logout();
                            navigate("/Login", { replace: true });
                        }}
                        className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                    >
                        Sign in again
                    </button>
                </div>
            </main>
        );
    }

    return children;
}
