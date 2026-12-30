import Papa from 'papaparse';

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSiDXz0vOWqBdyej65A3GBXo0tBT9VNx0uVIoeOm-pJWek7LHyE45G3NlSCaSh7zjMkjTJ_bTFGzaH8/pub?gid=505576223&single=true&output=csv';

/** Rows of the grades sheet, or null when it does not answer. New uploads show up within 10 minutes. */
export async function getGradeData() {
    try {
        const response = await fetch(SHEET_CSV_URL, { next: { revalidate: 600 }, signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error(`The grades sheet answered ${response.status}`);
        const { data } = Papa.parse(await response.text(), { header: true, skipEmptyLines: true });
        return data;
    } catch (error) {
        console.error('Grades could not be read:', error);
        return null;
    }
}
