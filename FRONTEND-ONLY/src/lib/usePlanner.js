'use client';
import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { clean, keyOf, open } from './plannerList.mjs';

const KEY = 'conu-planner:selected';
const OWNER = 'conu-planner:owner'; // the account that this exact list was last saved to
const LAST = 'conu-planner:last-account'; // the account last used on this device
const get = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const set = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* storage is off */ } };
const load = () => { try { return clean(JSON.parse(get(KEY) ?? '[]')); } catch { return []; } };
const write = (list) => { set(KEY, JSON.stringify(list)); window.dispatchEvent(new Event('planner:update')); };

let opened = null; // the account already opened since the page loaded
let queue = Promise.resolve(); // saves go out one at a time, in order

/** The planner's list, kept on the device and, when someone is logged in, in their account. */
export function usePlanner() {
    const { user, isLoaded } = useUser();
    const [list, setList] = useState(null);
    const [saved, setSaved] = useState('yes'); // yes, saving or failed

    useEffect(() => {
        const refresh = () => setList(load());
        refresh();
        for (const name of ['storage', 'planner:update', 'focus']) window.addEventListener(name, refresh);
        return () => { for (const name of ['storage', 'planner:update', 'focus']) window.removeEventListener(name, refresh); };
    }, []);

    const send = (next) => {
        set(OWNER, null); // until the account has it, this list is newer
        if (!user) return;
        setSaved('saving');
        queue = queue.then(() => user.update({ unsafeMetadata: { ...user.unsafeMetadata, planner: next } })).then(() => {
            if (JSON.stringify(load()) !== JSON.stringify(next)) return; // a newer save is on its way
            set(OWNER, user.id);
            setSaved('yes');
        }).catch((err) => { console.error('The planner was not saved to the account:', err); setSaved('failed'); });
    };
    const save = (next) => { write(next); send(next); };

    useEffect(() => {
        if (isLoaded && !user) opened = null; // logged out: the account is opened again at the next login
        if (!isLoaded || !user || opened === user.id) return;
        opened = user.id;
        const account = Array.isArray(user.unsafeMetadata?.planner) ? user.unsafeMetadata.planner : [];
        const last = get(LAST);
        const next = open({ device: load(), account, mine: get(OWNER) === user.id, others: last !== null && last !== user.id });
        set(LAST, user.id);
        write(next);
        if (JSON.stringify(next) === JSON.stringify(clean(account))) set(OWNER, user.id);
        else send(next);
        // Once for each account.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoaded, user]);

    return {
        list,
        save,
        status: !isLoaded ? '' : user ? saved : 'device',
        retry: () => send(load()),
        has: (course, term) => (list ?? []).some((c) => keyOf(c) === keyOf({ ...course, term })),
        toggle: (course, term) => {
            const now = load();
            const key = keyOf({ ...course, term });
            save(now.some((c) => keyOf(c) === key) ? now.filter((c) => keyOf(c) !== key) : clean([...now, { ...course, term }]));
        },
    };
}
