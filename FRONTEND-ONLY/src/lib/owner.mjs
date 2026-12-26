import { currentUser } from '@clerk/nextjs/server';
import { isOwner } from './isOwner.mjs';

/** 'owner', 'other' or 'signed-out'. Checked on the server, never in the browser. */
export async function getVisitor() {
    const user = await currentUser();
    if (!user) return 'signed-out';
    return isOwner(user, process.env.OWNER_EMAILS) ? 'owner' : 'other';
}
