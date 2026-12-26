// Who may see the private /testing page. The list lives in Vercel (OWNER_EMAILS, comma-separated),
// because this repo is public. With no list, nobody gets in.

/** True only when one of the user's verified emails is on the list. */
export function isOwner(user, list) {
    const owners = (list ?? '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
    return !!user?.emailAddresses?.some((email) => (
        email.verification?.status === 'verified' && owners.includes(email.emailAddress.toLowerCase())));
}
