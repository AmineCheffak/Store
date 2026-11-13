import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";

const ACCOUNT_COOKIE_PREFIX = "account_token_";
const ACCOUNT_LABEL_PREFIX = "account_label_";

const cookieOptions = {
    expires: 14,
    path: "/",
    sameSite: "Lax",
    secure: window.location.protocol === "https:",
};

export function getAccountDetails(token) {
    try {
        const payload = jwtDecode(token);
        const id = payload.userId ?? payload.id ?? payload.sub;
        if (id == null) {
            return null;
        }

        return {
            id: String(id),
            label: payload.username || payload.preferred_username || payload.name || payload.email || `Account ${id}`,
        };
    } catch {
        return null;
    }
}

export function saveAccountToken(token, label) {
    const account = getAccountDetails(token);
    if (!account) {
        return null;
    }

    Cookies.set(`${ACCOUNT_COOKIE_PREFIX}${account.id}`, token, cookieOptions);
    const accountLabel = label?.trim() || Cookies.get(`${ACCOUNT_LABEL_PREFIX}${account.id}`) || account.label;
    if (accountLabel) {
        Cookies.set(`${ACCOUNT_LABEL_PREFIX}${account.id}`, accountLabel, cookieOptions);
    }
    return { ...account, label: accountLabel };
}

export function getSavedAccounts() {
    const cookies = Cookies.get();
    return Object.entries(cookies)
        .filter(([name]) => name.startsWith(ACCOUNT_COOKIE_PREFIX))
        .map(([name, token]) => {
            const details = getAccountDetails(token);
            const id = name.slice(ACCOUNT_COOKIE_PREFIX.length);
            return details
                ? { ...details, label: cookies[`${ACCOUNT_LABEL_PREFIX}${id}`] || details.label, token }
                : null;
        })
        .filter(Boolean);
}

export function setActiveAccountToken(token) {
    Cookies.set("token", token, cookieOptions);
    localStorage.removeItem("userId");
    const account = getAccountDetails(token);
    if (account) {
        localStorage.setItem("userId", account.id);
    }
    return account;
}

export function clearActiveAccountToken() {
    Cookies.remove("token", { path: "/" });
    localStorage.removeItem("userId");
    localStorage.removeItem("datelogin");
}
