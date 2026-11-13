import { useCallback, useMemo, useState } from "react";
import Cookies from "js-cookie";
import { AuthContext } from "./auth";
import {
    clearActiveAccountToken,
    getSavedAccounts,
    saveAccountToken,
    setActiveAccountToken,
} from "@/utils/accountSessions";

export default function AuthProvider({ children }) {
    const [token, setToken] = useState(() => Cookies.get("token") || null);
    const [accounts, setAccounts] = useState(() => {
        const activeToken = Cookies.get("token");
        if (activeToken) {
            saveAccountToken(activeToken);
        }
        return getSavedAccounts();
    });

    const login = useCallback((nextToken, label) => {
        setActiveAccountToken(nextToken);
        saveAccountToken(nextToken, label);
        setToken(nextToken);
        setAccounts(getSavedAccounts());
    }, []);

    const switchAccount = useCallback((accountId) => {
        const account = getSavedAccounts().find((savedAccount) => savedAccount.id === String(accountId));
        if (!account) {
            throw new Error("The selected account is no longer available.");
        }
        setActiveAccountToken(account.token);
        setToken(account.token);
        setAccounts(getSavedAccounts());
    }, []);

    const logout = useCallback(() => {
        clearActiveAccountToken();
        setToken(null);
    }, []);

    const value = useMemo(
        () => ({ token, accounts, login, switchAccount, logout }),
        [token, accounts, login, switchAccount, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
