import { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import api from "./api";

function getRole(payload) {
    const role = payload.role ?? payload.roles ?? payload.authorities;
    if (Array.isArray(role)) {
        return role.some((item) => item === "ADMIN" || item === "ROLE_ADMIN" || item?.authority === "ROLE_ADMIN");
    }
    return role === "ADMIN" || role === "ROLE_ADMIN";
}

export function isAdminToken(token) {
    if (!token) {
        return false;
    }

    try {
        return getRole(jwtDecode(token));
    } catch {
        return false;
    }
}

export function useIsAdmin(token) {
    const payload = decodeToken(token);
    const tokenHasRole = Boolean(payload && hasRoleClaim(token));
    const userId = payload?.userId ?? payload?.id ?? payload?.sub;
    const shouldLookupRole = Boolean(token && payload && !tokenHasRole && userId);
    const [lookup, setLookup] = useState({ token: null, isAdmin: false });

    useEffect(() => {
        if (!shouldLookupRole) {
            return undefined;
        }

        let active = true;
        api.get(`/auth/v1/${userId}`)
            .then((response) => {
                if (active) {
                    setLookup({ token, isAdmin: response.data?.data?.role === "ADMIN" });
                }
            })
            .catch(() => {
                if (active) {
                    setLookup({ token, isAdmin: false });
                }
            });

        return () => {
            active = false;
        };
    }, [shouldLookupRole, token, userId]);

    if (tokenHasRole) {
        return { isAdmin: isAdminToken(token), loading: false };
    }

    return {
        isAdmin: lookup.token === token && lookup.isAdmin,
        loading: shouldLookupRole && lookup.token !== token,
    };
}

function decodeToken(token) {
    if (!token) {
        return null;
    }
    try {
        return jwtDecode(token);
    } catch {
        return null;
    }
}

function hasRoleClaim(token) {
    const payload = decodeToken(token);
    return Boolean(payload && (payload.role != null || payload.roles != null || payload.authorities != null));
}