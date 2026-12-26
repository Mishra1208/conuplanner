// Minimal Firestore client (service account + REST), so the checker needs no npm install.
import crypto from 'node:crypto';

const PROJECT = 'conuplanner-auth';
const DOCUMENTS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const COLLECTION = 'seat_alerts';

async function getAccessToken(clientEmail, privateKey) {
    const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
        iss: clientEmail,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
    })}`;
    const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), privateKey).toString('base64url');
    const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
            grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            assertion: `${unsigned}.${signature}`,
        }),
    });
    if (!res.ok) throw new Error(`Google sign-in failed (HTTP ${res.status})`);
    return (await res.json()).access_token;
}

export async function connect(clientEmail, privateKey) {
    const token = await getAccessToken(clientEmail, privateKey.replace(/\\n/g, '\n'));
    const call = async (path, method, body) => {
        const res = await fetch(`${DOCUMENTS}${path}`, {
            method,
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: body && JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`Firestore ${method} failed (HTTP ${res.status})`);
        return res.json();
    };

    return {
        /** Only reads alerts for the given terms, to stay inside the free daily read limit. */
        async listAlerts(termCodes) {
            const rows = await call(':runQuery', 'POST', {
                structuredQuery: {
                    from: [{ collectionId: COLLECTION }],
                    where: {
                        fieldFilter: {
                            field: { fieldPath: 'term' },
                            op: 'IN',
                            value: { arrayValue: { values: termCodes.map((stringValue) => ({ stringValue })) } },
                        },
                    },
                },
            });
            return rows.filter((row) => row.document).map(({ document }) => ({
                id: document.name.split('/').pop(),
                ...Object.fromEntries(Object.entries(document.fields ?? {}).map(
                    ([key, value]) => [key, String(value.stringValue ?? value.integerValue ?? '')],
                )),
            }));
        },
        saveStatus: (id, lastStatus) => call(
            `/${COLLECTION}/${id}?updateMask.fieldPaths=lastStatus&currentDocument.exists=true`,
            'PATCH',
            { fields: { lastStatus: { stringValue: lastStatus } } },
        ),
        deleteAlert: (id) => call(`/${COLLECTION}/${id}`, 'DELETE'),
    };
}
