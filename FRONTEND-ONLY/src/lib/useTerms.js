'use client';
import { useEffect, useState } from 'react';
import { termChoices, updateTerms } from './terms.mjs';

let request;

/** Gets Concordia's current terms once per visit. If it fails, the known list stays. */
export function refreshTerms() {
    return request ??= fetch('/api/terms')
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
        .then(({ terms }) => updateTerms(terms))
        .catch(() => { request = undefined; });
}

/** The terms to choose from. `onRefresh` runs once Concordia's list is in. */
export function useTerms(keep, onRefresh) {
    const [, redraw] = useState(0);
    useEffect(() => {
        let gone = false;
        refreshTerms().then(() => {
            if (gone) return;
            redraw((n) => n + 1);
            onRefresh?.();
        });
        return () => { gone = true; };
        // Only when the page first opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return termChoices(keep);
}
