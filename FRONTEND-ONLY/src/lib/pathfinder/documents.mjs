// Concordia's own PDFs for each program, linked at the source so students always get the current file.
// Links copied from the department pages in PAGES on 2026-12-29. Course data was checked against these files the same day.
const DAM = 'https://www.concordia.ca/content/dam/ginacody/';
const CSSE = `${DAM}csse/docs/`, MIAE = `${DAM}miae/docs/undergraduate/`, ECE = `${DAM}ece/docs/`, BCEE = `${DAM}bcee/docs/`, CME = `${DAM}cme/docs/`, CISE = `${DAM}cise/docs/course-sequence/CourseSequence-`;
const SITE = 'https://www.concordia.ca/ginacody/';
const CALENDAR = 'https://www.concordia.ca/academics/undergraduate/calendar/current/section-71-gina-cody-school-of-engineering-and-computer-science/';

const PAGES = {
  csse: `${SITE}computer-science-software-eng/programs/course-sequences.html`,
  cyber: `${SITE}cybersecurity-intelligent-systems-eng/students/undergraduate.html`,
  computer: `${SITE}electrical-computer-eng/students/undergraduate/course-sequences/course-sequences.html`,
  electrical: `${SITE}electrical-computer-eng/students/undergraduate/course-sequences/course-sequences1.html`,
  mechanical: `${SITE}mechanical-industrial-aerospace-eng/programs/mechanical-eng/bachelor-course-sequences.html`,
  industrial: `${SITE}mechanical-industrial-aerospace-eng/programs/industrial-eng/bachelor-course-sequences.html`,
  aero: `${SITE}mechanical-industrial-aerospace-eng/programs/aerospace-eng/bachelor-course-sequences.html`,
  building: `${SITE}building-civil-environmental-eng/programs/building-eng/bachelor/course-sequences.html`,
  civil: `${SITE}building-civil-environmental-eng/programs/civil-eng/bachelor/course-sequences.html`,
  chemical: `${SITE}chemical-materials-eng/students/undergraduate.html`,
};

const computing = (regular, ecp, mature) => ({ page: PAGES.csse, files: [['Course sequence', CSSE + regular]], ecp: ['Extended Credit courses', CSSE + ecp], mature: ['Mature Entry courses', CSSE + mature] });
const miae = (page, september, january, coop, letter) => ({
  page, files: [['September start', `${MIAE}sequences/${september}`], ['January start', `${MIAE}sequences/${january}`], ['Co-op, September start', `${MIAE}sequences/${coop}`]],
  ecp: ['Extended Credit handbook', `${MIAE}ECP_for_MIAE.pdf`], changes: `${MIAE}Curriculum%20letters/2026-02-Curriculum_Letter_${letter}.pdf`,
});
const aero = (x, jan) => miae(PAGES.aero, `AERO/Sept-Entry-AERO-${x}.pdf`, `AERO/${jan}`, `AERO/Sept-Entry-COOP-AERO-${x}.pdf`, 'AERO');
const cyber = (degree) => ({ page: PAGES.cyber, files: [['Course sequence', `${CISE}${degree}-Reg-RevMay01-2026.pdf`], ['Co-op sequence', `${CISE}${degree}-Coop-RevMay01-2026.pdf`]] });

const DOCUMENTS = {
  cs: computing('COMP_General_Program.pdf', 'ECP_BCompSc.pdf', 'Mature_Entry_Program_BCompSc.pdf'),
  'cs-data': computing('Data-Science.pdf', 'ECP_Data_Science.pdf', 'Mature_Entry_Program_Data_Science.pdf'),
  'cs-health': computing('Health-and-Life-Sciences.pdf', 'ECP_Health_and_Life_Sciences.pdf', 'Mature_Entry_Program_Health_and_Life_Sciences.pdf'),
  'cs-arts': computing('Computation_Arts.pdf', 'ECP_Computation_Arts.pdf', 'Mature_Entry_Program_Computation_Arts.pdf'),
  software: computing('SOEN_General_Program.pdf', 'ECP_and_MEP_SOEN.pdf', 'ECP_and_MEP_SOEN.pdf'),
  'cyber-eng': cyber('BEng'),
  'cyber-bsc': cyber('BSc'),
  computer: { page: PAGES.computer, files: [['Course sequence', `${ECE}CourseSequence/COEN_Sequence_2026-27-June_final.pdf`], ['Required courses and prerequisites', `${ECE}CourseSequence/COEN_Requiement_2026-27.pdf`]], changes: `${ECE}curriculum-letters/Curriculumletter_for_ComputerEngineering_2026-March-Final.pdf` },
  electrical: { page: PAGES.electrical, files: [['Course sequence', `${ECE}CourseSequence/ELEC_Sequence_2026-27_June_final.pdf`], ['Required courses and prerequisites', `${ECE}CourseSequence/ELEC_Requiement_2026-27.pdf`]], changes: `${ECE}curriculum-letters/Curriculumletter_for_ElectricalEngineering_February-2026-Final.pdf` },
  mechanical: miae(PAGES.mechanical, 'MECH/September-Entry-Mechanical.pdf', 'MECH/January-Entry-Mechanical.pdf', 'MECH/September-Entry-Coop-Mechanical.pdf', 'MECH'),
  industrial: miae(PAGES.industrial, 'INDU/September-Entry-Industrial.pdf', 'INDU/January-Entry-Industrial.pdf', 'INDU/September-Entry-Coop-Industrial.pdf', 'INDU'),
  'aero-a': aero('A', 'Jan-Entry-Aero-A.pdf'),
  'aero-b': aero('B', 'Jan-Entry-AERO-B.pdf'),
  'aero-c': aero('C', 'Jan-Entry-AERO-C.pdf'),
  building: { page: PAGES.building, files: [['Course sequence, all starts and co-op', `${BCEE}BCEEWebsite/BCEECourseSequence/March2026/buildingengineeringsequence20260303.pdf`]], changes: `${BCEE}CurriculumLetters/April2026/Building-Curriculum-2026-27-Revised.pdf` },
  civil: { page: PAGES.civil, files: [['Course sequence, all starts and co-op', `${BCEE}BCEEWebsite/BCEECourseSequence/March2026/civilengineeringsequence20260303.pdf`]], changes: `${BCEE}CurriculumLetters/April2026/Civil-Curriculum-2026-27-Revised.pdf` },
  'cs-minor': { page: `${CALENDAR}section-71-70-department-of-computer-science-and-software-engineering/section-71-70-5-minor-in-computer-science.html`, files: [] },
  cert: { page: `${CALENDAR}section-71-20-beng/section-71-20-9-certificate-in-science-and-technology.html`, files: [] },
  chemical: { page: PAGES.chemical, files: [['Fall start', `${CME}Fall_Regular_Sequence_updated_Nov_16.pdf`], ['Winter start', `${CME}Winter_Regular_Sequence_updated_Nov_16.pdf`], ['Co-op, fall start', `${CME}Fall_CoOp_Sequence_updated_Nov_16.pdf`], ['Co-op, winter start', `${CME}Winter_Co-op.pdf`]], changes: `${CME}Curriculum_Letter_February_2026.pdf` },
};

// John Molson: the worksheet for each entry type and the flowchart with prerequisites. Links copied from its worksheets page the same day.
const JMSB = 'https://www.concordia.ca/content/dam/jmsb/docs/programs/undergraduate/';
const JMSB_PAGE = 'https://www.concordia.ca/jmsb/programs/undergraduate/bachelor/students/course-registration/worksheets.html';
const MINORS_PAGE = 'https://www.concordia.ca/jmsb/programs/undergraduate/bachelor/program-structure/minors.html';
const SHEETS = `${JMSB}degree-worksheets/2026-2027/`;
const bcomm = (flowchart, regular, mature, ecp, hint) => ({
  regular: `90-Credit/${regular}`, mature: `108-Credit/${mature}`, ecp: `120-Credit/${ecp}`,
  flowchart: { name: 'Prerequisite flowchart', url: `${JMSB}flowcharts/2026-2027/${flowchart}`, hint },
});
// These two flowcharts still list an earlier set of major courses.
const OLDER = 'PDF. Its list of major courses differs from the calendar, which we follow.';
const JMSB_DOCUMENTS = {
  accountancy: bcomm('ACCO-Major-2026-2027-Updated.pdf', '90-credits-BComm-Accountancy_2026-2027.pdf', '108-Credits-BComm-Accountancy_2026-2027.pdf', '120-credits-BComm-Accountancy_2026-2027.pdf'),
  btm: bcomm('BTM-Major_2026.pdf', '90-credits-BComm-BTM_2026-2027.pdf', '108-Credits-BComm-BTM_2026-2027.pdf', '120-credits-BComm-BTM_2026-2027.pdf', OLDER),
  supply: bcomm('SCOM-Major-2026.pdf', '90-credits-BComm-SCOM_2026-2027-.pdf', '108-Credits-BComm-SCOM_2026-2027-.pdf', '120-credits-BComm-SCOM_2026-2027.pdf', OLDER),
  analytics: bcomm('BANA-Major_2026.pdf', '90-credits-BComm-BANA_2026-2027.pdf', '108-Credits-BComm-BANA_2026-2027.pdf', '120-credits-BComm-BANA-2026-2027.pdf'),
  economics: bcomm('ECON-Major_2026.pdf', '90-credits-BComm-Economics2026-2027.pdf', '108-Credits-BComm-Economics2026-2027.pdf', '120-credits-BComm-Economics-2026-2027.pdf'),
  finance: bcomm('FINA-Major_2026-2027.pdf', '90-credits-BComm-finance_2026-2027.pdf', '108-Credits-BComm-finance_2026-2027.pdf', '120-credits-BComm-Finance_2026-2027.pdf'),
  hrm: bcomm('HRM-Major_2026-2027.pdf', '90-Credits-BComm-HRM_2026-2027.pdf', '108-Credits-BComm-HRM_2026-2027.pdf', '120-Credits-BComm-HRM_2026-2027.pdf'),
  ib: bcomm('IBUS-Major_2026.pdf', '90-credits-BComm-IB_2026-2027.pdf', '108-Credits-BComm-IB_2026-2027.pdf', '120-credits-BComm-IB_2026-2027.pdf'),
  management: bcomm('MANA-Major_2026-2027.pdf', '90-Credits-BComm-Management_2026-2027.pdf', '108-Credits-BComm-Management_2026-2027.pdf', '120-Credits-BComm-Management_2026-2027.pdf'),
  marketing: bcomm('MARK-Major_2026-2027.pdf', '90-Credits-BComm-Marketing_2026-2027.pdf', '108-credits-BComm-Marketing_2026-2027.pdf', '120-Credits-BComm-Marketing_2026-2027.pdf'),
  'business-minor': { regular: 'Minor/Minor-in-Business-Studies_2026-2027.pdf' },
  'business-cert': { regular: 'Certificate/30-Credits-Business-Studies-Cert_2026-2027.pdf' },
  'accountancy-cert': { regular: 'Certificate/30-Credits-Accountancy-Cert_2026-2027.pdf' },
  'foundations-cert': { regular: 'Certificate/30-Credits-Cert-Foundations-for-Business_2026-2027.pdf' },
};
const HONOURS = { 'accountancy-honours': ['ACCO', 'accountancy'], 'finance-honours': ['FINA', 'finance'], 'management-honours': ['MANA', 'management'] };

function jmsbDocuments(programId, entry, second) {
  const files = [];
  const [dept, field] = HONOURS[programId] ?? [];
  if (dept) {
    // Concordia has not posted 2026-27 honours worksheets, and its 120-credit Accountancy link opens the 90-credit one.
    const size = { regular: '90-credits', mature: '108-Credits', ecp: dept === 'ACCO' ? null : '120-credits' }[entry];
    if (size) files.push({ name: 'Honours worksheet, 2025–26', url: `${JMSB}degree-worksheets/2025-2026/${dept}/HONS-${size}-BComm-${dept}_2025-2026.pdf`, hint: 'PDF. The newest one Concordia has posted.' });
    files.push(JMSB_DOCUMENTS[field].flowchart);
  } else {
    const d = JMSB_DOCUMENTS[programId];
    files.push({ name: d.flowchart ? 'Degree worksheet' : 'Program worksheet', url: SHEETS + (d[entry] ?? d.regular) });
    if (d.flowchart) files.push(d.flowchart);
  }
  const other = JMSB_DOCUMENTS[second]?.flowchart;
  if (other) files.push({ ...other, name: 'Flowchart of your second major' });
  return { page: JMSB_PAGE, rules: null, more: second?.startsWith('m-') ? MINORS_PAGE : null, files };
}

export function documentsFor(programId, entry = 'regular', second = '') {
  if (JMSB_DOCUMENTS[programId] || HONOURS[programId]) return jmsbDocuments(programId, entry, second);
  const d = DOCUMENTS[programId];
  const files = [...(entry !== 'regular' && d[entry] ? [d[entry]] : []), ...d.files, ...(d.changes ? [['What changed for 2026–27', d.changes]] : [])];
  // No PDF for the extra first year of these engineering programs, only the calendar page.
  const rules = entry !== 'regular' && !d[entry] && !programId.startsWith('cyber') ? `${CALENDAR}section-71-20-beng/section-71-20-2-alternative-entry-programs.html` : null;
  return { page: d.page, rules, files: files.map(([name, url]) => ({ name, url })) };
}
