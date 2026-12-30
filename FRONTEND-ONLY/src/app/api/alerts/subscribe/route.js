import { NextResponse } from 'next/server';
import { addSeatAlert } from '@/lib/firebase/firestore';
import { isTermOpen, termLabel } from '@/lib/terms.mjs';
import { ensureTerm } from '../../../../../scraper/concordiaTerms.mjs';
import { isValidAlert } from '../../../../../scripts/seat-alerts/rules.mjs';

export async function POST(req) {
    try {
        const body = await req.json();
        const { email, term, subject, courseNumber, classNumber, initialStatus = 'unknown' } = body;
        const alert = { email, term, subject, courseNumber, classNumber };

        // Validation
        if (!email || !term || !subject || !courseNumber || !classNumber) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields' }, 
                { status: 400 }
            );
        }

        if (!isValidAlert(alert)) {
            return NextResponse.json(
                { success: false, error: 'Please check your email address and course details' },
                { status: 400 }
            );
        }

        await ensureTerm(term);
        if (!isTermOpen(term)) {
            return NextResponse.json(
                { success: false, error: `The deadline to add ${termLabel(term)} courses has passed` },
                { status: 400 }
            );
        }

        // Add to database
        const result = await addSeatAlert({
            ...alert,
            initialStatus,
            // The checker compares against this to notice changes.
            ...(['closed', 'waitlist'].includes(initialStatus) && { lastStatus: initialStatus })
        });

        if (!result.success) {
            return NextResponse.json(
                { success: false, error: result.message }, 
                { status: 400 }
            );
        }

        return NextResponse.json({ success: true, id: result.id });
    } catch (error) {
        console.error('Seat alert subscription error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error while subscribing' }, 
            { status: 500 }
        );
    }
}
