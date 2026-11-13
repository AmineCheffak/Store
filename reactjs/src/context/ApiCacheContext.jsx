import { useCallback, useMemo, useRef, useState } from "react";
import { ApiCacheContext } from "./apiCache";

export function ApiCacheProvider({ children }) {
    const cache = useRef(new Map());
    const [version, setVersion] = useState(0);

    const getCached = useCallback((key, load) => {
        const existing = cache.current.get(key);
        if (existing?.value !== undefined) {
            return Promise.resolve(existing.value);
        }
        if (existing?.promise) {
            return existing.promise;
        }

        const promise = Promise.resolve()
            .then(load)
            .then((value) => {
                if (cache.current.get(key)?.promise === promise) {
                    cache.current.set(key, { value });
                }
                return value;
            })
            .catch((error) => {
                if (cache.current.get(key)?.promise === promise) {
                    cache.current.delete(key);
                }
                throw error;
            });
        cache.current.set(key, { promise });
        return promise;
    }, []);

    const invalidate = useCallback((prefix) => {
        let changed = false;
        for (const key of cache.current.keys()) {
            if (key.startsWith(prefix)) {
                cache.current.delete(key);
                changed = true;
            }
        }
        if (changed) {
            setVersion((current) => current + 1);
        }
    }, []);

    const value = useMemo(
        () => ({ getCached, invalidate, version }),
        [getCached, invalidate, version]
    );

    return <ApiCacheContext.Provider value={value}>{children}</ApiCacheContext.Provider>;
}
