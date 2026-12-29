// Every checked course. `courses.json` holds Gina Cody, `jmsb-courses.json` John Molson.
// t title, c credits, o terms offered, p prerequisites, q before or together, m program credits first,
// e earned first: `n` credits of a subject (or of business), or `n` courses of a list. `by` = the same term counts.
import GINA from './courses.json' with { type: 'json' };
import JMSB from './jmsb-courses.json' with { type: 'json' };

export default { ...GINA, ...JMSB };
