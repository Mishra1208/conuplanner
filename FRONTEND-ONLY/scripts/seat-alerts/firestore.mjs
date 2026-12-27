// Minimal Firestore client (service account + REST), so the checker needs no npm install.
import crypto from 'node:crypto';

const PROJECT = 'conuplanner-auth';
const DOCUMENTS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const COLLECTION = 'seat_alerts';
const HISTORY = 'seat_history';
const TRACKING = 'seat_tracking';
const ATTEMPTS = 3;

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
        let res;
        // Google is sometimes unavailable for a moment (HTTP 503). Every call here is safe to repeat.
        for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
            res = await fetch(`${DOCUMENTS}${path}`, {
                method,
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: body && JSON.stringify(body),
            });
            if (res.status < 500 || attempt === ATTEMPTS) break;
            await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        }
        if (res.status === 404 && method === 'GET') return null;
        if (!res.ok) throw new Error(`Firestore ${method} failed (HTTP ${res.status})`);
        return res.json();
    };
    const queryByTerm = async (collectionId, termCodes) => {
        const rows = await call(':runQuery', 'POST', {
            structuredQuery: {
                from: [{ collectionId }],
                where: {
                    fieldFilter: {
                        field: { fieldPath: 'term' },
                        op: 'IN',
                        value: { arrayValue: { values: termCodes.map((stringValue) => ({ stringValue })) } },
                    },
                },
            },
        });
        return rows.filter((row) => row.document).map((row) => row.document);
    };
    const parseHistory = (document) => JSON.parse(document.fields.data.stringValue);

    return {
        /** Only reads alerts for the given terms, to stay inside the free daily read limit. */
        async listAlerts(termCodes) {
            const documents = await queryByTerm(COLLECTION, termCodes);
            return documents.map((document) => ({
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

        /** Seat history by document id (see src/lib/seatHistory.mjs). Holds no student data. */
        async listHistory(termCodes) {
            const documents = await queryByTerm(HISTORY, termCodes);
            return new Map(documents.map((document) => [document.name.split('/').pop(), parseHistory(document)]));
        },
        async getHistory(id) {
            const document = await call(`/${HISTORY}/${id}`, 'GET');
            return document && parseHistory(document);
        },
        saveHistory: (id, history) => call(`/${HISTORY}/${id}`, 'PATCH', {
            fields: { term: { stringValue: id.split('_')[0] }, data: { stringValue: JSON.stringify(history) } },
        }),

        /** Documents of the all-course tracker (see src/lib/seatTracking.mjs). Holds no student data. */
        async getTracking(id) {
            const document = await call(`/${TRACKING}/${id}`, 'GET');
            return document && parseHistory(document);
        },
        saveTracking: (id, data) => call(`/${TRACKING}/${id}`, 'PATCH', {
            fields: { data: { stringValue: JSON.stringify(data) } },
        }),
        /** { id: data } for the ids that exist. */
        async getManyTracking(ids) {
            const found = {};
            for (let i = 0; i < ids.length; i += 100) {
                const rows = await call(':batchGet', 'POST', {
                    documents: ids.slice(i, i + 100).map((id) => `projects/${PROJECT}/databases/(default)/documents/${TRACKING}/${id}`),
                });
                for (const { found: document } of rows) {
                    if (document) found[document.name.split('/').pop()] = parseHistory(document);
                }
            }
            return found;
        },
    };
}
