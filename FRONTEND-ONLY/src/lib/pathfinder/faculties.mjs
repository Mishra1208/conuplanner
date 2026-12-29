// What differs between the two planners: names, program lists and advice. Everything else is shared.
// `store` is the name of the saved plan in the account, `draft` the one on this device.
export const FACULTIES = {
  gina: {
    store: 'ginacody', draft: 'gina-cody-plan',
    title: 'Plan your Gina Cody degree',
    papers: 'Sequences and requirements',
    regular: 'You finished CEGEP with the right maths and science.',
    sections: [
      ['Computer science and software', ['cs', 'software', 'cs-data', 'cs-health', 'cs-arts', 'cs-minor']],
      ['Cybersecurity', ['cyber-eng', 'cyber-bsc']],
      ['Computer and electrical', ['computer', 'electrical']],
      ['Mechanical, industrial and aerospace', ['mechanical', 'industrial', 'aero']],
      ['Building, civil and chemical', ['building', 'civil', 'chemical']],
      ['Certificate', ['cert']],
    ],
    tips: [
      'A 200-level course needs C- or higher before you take what it opens.',
      'Finish all required 200-level courses before any 400-level course.',
    ],
  },
  jmsb: {
    store: 'jmsb', draft: 'jmsb-plan',
    title: 'Plan your John Molson degree',
    papers: 'Worksheets and flowcharts',
    regular: 'You finished CEGEP with the right maths and economics.',
    sections: [
      ['Accounting, finance and economics', ['accountancy', 'finance', 'economics']],
      ['Technology and analytics', ['btm', 'analytics', 'supply']],
      ['Management and people', ['management', 'hrm']],
      ['Marketing and international', ['marketing', 'ib']],
      ['Honours', ['accountancy-honours', 'finance-honours', 'management-honours']],
      ['Certificates and a minor for other faculties', ['business-minor', 'business-cert', 'foundations-cert', 'accountancy-cert']],
    ],
    tips: [
      'Pass a course before you register for one that needs it.',
      'JMSB suggests at least 12 credits in your first term, and 15 is the most.',
      'In summer you can take 12 credits in all, and at most 6 in each summer term.',
      'If you must take ESL courses, finish them before your electives and core courses.',
    ],
  },
};
