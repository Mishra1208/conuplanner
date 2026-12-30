import Policy from '@/components/Policy';
import Lockers from './Lockers';

const title = 'Privacy | ConU Planner';
const description = 'What ConU Planner keeps about you, where it is, and how to have it deleted.';
const url = 'https://conuplanner.com/pages/privacy';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

const Out = ({ to, children }) => <a href={to} target="_blank" rel="noreferrer">{children}</a>;
const SECTIONS = [
    ['On your device first', <>
        <p>You can use every tool without an account. Your course list, the grades you type in, your passed courses, your recent searches and a degree plan in progress are kept in your browser’s own storage. We cannot see them there.</p>
        <p>If you log in, your course list is copied to your account, so that you find it on your other devices. A degree plan is copied to our database only when you save it.</p>
    </>],
    ['We never sell your data', <p>We do not sell, rent or trade your personal information. This project is built by students, for students.</p>],
    ['Who helps us run the site', <>
        <p>These services handle data for us, each for one job:</p>
        <ul>
            <li><Out to="https://clerk.com/legal/privacy">Clerk</Out>: logins and accounts.</li>
            <li><Out to="https://firebase.google.com/support/privacy">Google Firebase</Out>: seat alerts, saved degree plans, and checking the email address in the contact form.</li>
            <li>Google Sheets: contact messages, newsletter addresses, reviews and class grades.</li>
            <li><Out to="https://resend.com/legal/privacy-policy">Resend</Out>: sending emails.</li>
            <li><Out to="https://vercel.com/legal/privacy-policy">Vercel</Out>: hosting the site.</li>
        </ul>
        <p>Clara, our chat guide, finds most answers inside your browser, and we do not save your questions. When you ask about a professor, our server sends the name you typed to RateMyProfessors. When you ask about seats, it sends the course code to Concordia. Your chat stays in the browser tab until you close it.</p>
    </>],
    ['Cookies and analytics', <>
        <ul>
            <li><strong>Needed:</strong> cookies that keep you logged in, from Clerk. The site cannot log you in without them.</li>
            <li><strong>Optional:</strong> visit counts, from Vercel and Google Analytics. They load only after you accept them.</li>
        </ul>
        <p>You can change your answer at any time with “Cookie settings” at the bottom of every page.</p>
    </>],
    ['The browser extension', <>
        <p>ConU Planner Ultimate helps Concordia students export their schedule and share grade tables. It collects something only when you use one of these buttons:</p>
        <h3>What it collects</h3>
        <ul>
            <li><strong>Grade tables</strong>, with “Sync Grades” in the Student Centre: the course code, the term, and how many students got each grade. It does not collect your student ID, name, GPA or own record.</li>
            <li><strong>Your transcript</strong>, with “Sync Academic History” on the unofficial transcript page: your courses, grades and academic standing.</li>
            <li><strong>Your schedule</strong>, when you export it from the Visual Schedule Builder. This happens on your device.</li>
        </ul>
        <h3>What it is used for</h3>
        <ul>
            <li>Grade tables become the past grades in Insights. By using “Sync Grades” you agree to add that table to our public data. It has no names in it.</li>
            <li>Your transcript is used only to show your own progress to you. We do not share it.</li>
            <li>Your schedule is used only to make your calendar file.</li>
        </ul>
        <p>We do not sell, trade or rent any of it.</p>
    </>],
    ['Course information', <p>Courses, seats and requirements come from Concordia’s public pages. We check them with care, but the official Concordia information always comes first.</p>],
    ['See, correct or delete your data', <p>Write to <a href="mailto:contact.conuplanner@gmail.com">contact.conuplanner@gmail.com</a> to ask what we have about you, to correct it, or to have it deleted. Use the same address for questions about the extension, or to tell us about a security problem.</p>],
];

export default function PrivacyPage() {
    return <Policy heading={<>Your data is <span className="text-burgundy dark:text-[#e0687f]">yours.</span></>} intro="Open a locker to see what we keep, and where." updated="January 2027" sections={SECTIONS}><Lockers /></Policy>;
}
