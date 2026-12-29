// Concordia's recommended course sequences for 2026-27, copied from the program PDFs.
// "1F" = year 1, Fall. F and W are the September and January entries. A bare word such as
// `tech` is an elective from that group. CART 470 stands where an older PDF prints CART 410. Electives the PDF only calls "Elective" are left out.
const seq = (text) => Object.fromEntries(text.trim().split('\n').map((line) => {
  const [term, rest] = line.trim().split(': ');
  let subject = '';
  return [term, rest.split(' ').map((w) => (/^[A-Z]+$/.test(w) ? ((subject = w), null) : /^\d/.test(w) ? `${subject} ${w}` : w)).filter(Boolean)];
}));

// John Molson worksheets print one sample first year, "Term 1" and "Term 2". Every core course runs in both terms.
const firstYear = (one, two) => ({ F: seq(`1F: COMM ${one}\n1W: COMM ${two}`), W: seq(`1W: COMM ${one}\n1F: COMM ${two}`) });
const ACCO = firstYear('205 211 213 214 216', '217 219 221 226 316');
const TECH = firstYear('205 211 213 214 216', '217 219 225 226 316');
const FINA = firstYear('205 211 213 214 219 221', '216 217 223 226 309 316');
const MANA = firstYear('205 211 213 214 219', '216 217 227 229 316');

export const SEQUENCES = {
  accountancy: ACCO, 'accountancy-honours': ACCO, btm: TECH, analytics: TECH, finance: FINA, hrm: MANA, management: MANA,
  // Honours students start in the major and apply later, and the honours worksheets are a year older, so both follow the major.
  'finance-honours': FINA, 'management-honours': MANA,
  economics: firstYear('205 211 213 214 216', '219 221 223 225 316'), ib: firstYear('205 211 213 214 216', '217 219 221 227 316'),
  marketing: firstYear('205 211 213 214 219', '216 217 223 226 316'), supply: firstYear('205 211 213 214 216', '217 219 223 225 316'),
  cs: { F: seq(`
    1F: COMP 232 248 general general general
    1W: COMP 228 233 249 ENCS 282 general
    2F: COMP 348 352
    2W: COMP 346
    3F: COMP 335 354
    3W: ENCS 393`), W: seq(`
    1W: COMP 232 248 general general general
    1S: COMP 228 233 249 ENCS 282
    2F: COMP 348 352
    2W: COMP 346
    3F: COMP 335 354
    3W: ENCS 393`) },
  'cs-data': { F: seq(`
    1F: MAST 218 221 STAT 280 COMP 248
    1W: MAST 234 333 COMP 228 232 249
    2F: COMP 335 352 361 ENCS 282
    2W: COMP 348 354 432
    3F: MAST 387 COMP 346 433
    3W: ENCS 393 COMP 353 SOEN 471`), W: seq(`
    1W: MAST 218 234 COMP 248
    1S: COMP 228 232 249
    2F: COMP 335 352 MAST 221 STAT 280 ENCS 282
    2W: COMP 346 348 354 432 MAST 333
    3F: MAST 387 COMP 361 433
    3W: ENCS 393 COMP 353 SOEN 471`) },
  'cs-health': { F: seq(`
    1F: COMP 232 248 233 BIOL 261 266
    1W: COMP 228 249 CHEM 212 221
    2F: ENCS 282 CHEM 271 COMP 348 352
    2W: BIOL 367 COMP 346
    3F: COMP 335 BIOL 481 ENCS 333
    3W: COMP 354 BIOL 479`), W: seq(`
    1W: CHEM 212 221 COMP 232 248
    1S: ENCS 282 COMP 228 233 249
    2F: BIOL 261 266 CHEM 271 COMP 335 352
    2W: BIOL 367 COMP 346
    3F: COMP 354 BIOL 481 ENCS 333
    3W: COMP 348 BIOL 479`) },
  'cs-arts': { F: seq(`
    1F: CART 211 214 COMP 232 248 FFAR 248
    1W: CART 212 COMP 228 233 249 FFAR 249
    2F: CART 210 COMP 345 348 352
    2W: CART 310 COMP 335 346 ENCS 282
    3F: CART 470 COMP 354
    3W: COMP 371 ENGR 411`) },
  software: { F: seq(`
    1F: COMP 232 248 ENGR 201 213
    1W: COMP 249 ENGR 233 SOEN 228 287
    2F: COMP 348 352 ENCS 282 ENGR 202 SOEN 341
    2W: COMP 346 ELEC 275 ENGR 371 SOEN 331
    3F: COMP 335 432 SOEN 342 343 384
    3W: SOEN 363 345 357 390 tech
    4F: ENGR 301 SOEN 321 490 tech
    4W: ENGR 392 tech`), W: seq(`
    1W: COMP 232 248 ENGR 201 213 SOEN 228
    1S: COMP 249 ENGR 202 233 SOEN 287
    2F: COMP 348 352 ENCS 282 ELEC 275 SOEN 341
    2W: COMP 346 ENGR 371 SOEN 331
    3F: COMP 335 432 SOEN 342 343 384
    3W: SOEN 363 345 357 390 tech
    4F: ENGR 301 SOEN 321 490 tech
    4W: ENGR 392 tech`) },
  'cyber-eng': { F: seq(`
    1F: ENGR 213 INSE 201 COMP 232 248 ELEC 275
    1W: ENGR 233 gened INSE 221 COMP 249 science
    2F: ENGR 201 371 INSE 349 COMP 352 SOEN 228
    2W: ENGR 202 391 COMP 346 INSE 386 ENCS 282
    3F: INSE 331 351 387 401 COMP 445
    3W: ENGR 301 INSE 390 445 442 413
    4F: INSE 441 412 tech tech 490
    4W: ENGR 392 INSE 452 tech tech`) },
  'cyber-bsc': { F: seq(`
    1F: INSE 201 COMP 232 248 general math
    1W: INSE 221 COMP 228 249 ENCS 282 general
    2F: INSE 349 386 COMP 352 tech math
    2W: INSE 331 COMP 346 tech tech general
    3F: INSE 351 COMP 445 tech math general
    3W: INSE 445 413 general general general`) },
  computer: { F: seq(`
    1F: COEN 243 212 231 ENGR 213 201
    1W: COEN 311 ELEC 273 COEN 244 ENGR 233 ENCS 282
    2F: ELEC 242 COEN 352 313 ENGR 371 202
    2W: ELEC 342 COEN 330 ENGR 290 392 COEN 346
    3F: ENGR 301 COEN 316 314 320 SOEN 341
    3W: gened ELEC 372 COEN 317 366 390
    4F: COEN 490 tech tech tech tech
    4W: tech tech tech`), W: seq(`
    1W: COEN 243 212 231 ENGR 213 201
    1S: ELEC 273 COEN 244 ENGR 233 ENCS 282
    2F: ELEC 242 COEN 311 ENGR 371 COEN 352 ENGR 202
    2W: ELEC 342 COEN 330 ENGR 290 COEN 313 346
    3F: ENGR 392 COEN 316 314 320 SOEN 341
    3W: ENGR 301 ELEC 372 COEN 317 366 390
    4F: COEN 490 gened tech tech tech
    4W: tech tech tech tech`) },
  electrical: { F: seq(`
    1F: COEN 243 212 231 ENGR 213 201
    1W: COEN 311 ELEC 273 COEN 244 ENGR 233 ENCS 282
    2F: ELEC 242 251 311 COEN 352 ENGR 202
    2W: ELEC 342 331 ENGR 290 371 ELEC 321
    3F: COEN 313 330 ELEC 312 372 ENGR 391
    3W: ENGR 301 ELEC 366 367 351 390
    4F: ELEC 490 ENGR 392 tech tech tech
    4W: gened tech tech tech`), W: seq(`
    1W: COEN 243 212 231 ENGR 213 201 202
    1S: ELEC 273 COEN 244 ENGR 233 ENCS 282
    2F: ELEC 242 251 311 COEN 352 311
    2W: ELEC 342 331 ENGR 290 371 ELEC 321
    3F: COEN 313 330 ELEC 312 372 ENGR 391
    3W: ENGR 301 ELEC 366 367 351 390
    4F: ELEC 490 ENGR 392 tech tech tech
    4W: gened tech tech tech`) },
  mechanical: { F: seq(`
    1F: ENGR 213 242 MIAE 211 215 221
    1W: ENCS 282 ENGR 233 243 244 MIAE 313
    2F: ENGR 201 202 251 311 MIAE 311 312
    2W: ENGR 361 371 MECH 343 371 MIAE 380
    3F: MECH 344 352 361 373 390
    3W: ENGR 301 MECH 321 351 368 MIAE 383
    4F: ENGR 391 MECH 375 490 tech
    4W: ENGR 392 gened tech`), W: seq(`
    1W: ENGR 201 213 233 242 MIAE 211
    2S: ENCS 282 ENGR 202 243 244 311
    2F: ENGR 251 371 MIAE 215 221 313
    2W: ENGR 361 MIAE 380 MECH 321 343 371
    3F: ENGR 301 MIAE 311 312 MECH 344 352 373
    3W: MECH 351 361 368 390 MIAE 383
    4F: ENGR 391 MECH 375 490 tech
    4W: ENGR 392 gened tech`) },
  industrial: { F: seq(`
    1F: ENGR 213 INDU 211 MIAE 211 215 221
    1W: ACCO 220 ENCS 282 ENGR 201 233 245
    2F: ENGR 202 251 311 371 391
    2W: ENGR 301 392 INDU 323 371 MIAE 313
    3F: INDU 311 320 324 330 MIAE 311 312
    3W: INDU 321 342 372 MIAE 380 383
    4F: INDU 412 421 423 490
    4W: tech`), W: seq(`
    1W: ENGR 201 213 233 245 MIAE 215
    2S: ENCS 282 ENGR 202 251 301 311
    2F: ENGR 371 391 INDU 211 MIAE 211 221
    2W: ACCO 220 ENGR 392 INDU 323 371 MIAE 313
    3F: INDU 311 320 324 330 MIAE 311 312
    3W: INDU 321 342 372 MIAE 380 383
    4F: INDU 412 421 423 490
    4W: tech`) },
  'aero-a': { F: seq(`
    1F: AERO 201 ENGR 201 213 242 MIAE 215
    1W: ENCS 282 ENGR 233 243 244 251
    2F: ENGR 202 311 371 MIAE 221 211
    2W: AERO 290 371 ENGR 361 MECH 343 351
    3F: AERO 390 481 ENGR 391 MECH 361 MIAE 383
    3W: AERO 455 464 ENGR 301 392 MECH 352
    4F: AERO 417 462 MECH 461 AERO 490
    4W: AERO 465 gened tech`), W: seq(`
    1W: AERO 201 ENGR 201 202 213 233 242
    2S: ENCS 282 ENGR 243 244 311
    2F: ENGR 251 371 MIAE 211 215 221
    2W: AERO 290 371 ENGR 361 MECH 343 351
    3F: AERO 390 481 ENGR 391 MECH 361 MIAE 383
    3W: AERO 455 464 ENGR 301 392 MECH 352
    4F: AERO 417 462 MECH 461 AERO 490
    4W: AERO 465 gened tech`) },
  'aero-b': { F: seq(`
    1F: AERO 201 ENGR 213 201 242 MIAE 215
    1W: AERO 253 ENCS 282 ENGR 233 243 244
    2F: ENGR 202 311 371 MIAE 211 221
    2W: AERO 290 371 ENGR 361 MECH 343 MIAE 313
    3F: AERO 390 417 481 MECH 373 MIAE 311 312
    3W: ENGR 301 391 392 MECH 375 MIAE 383
    4F: AERO 431 486 MECH 412 AERO 490
    4W: AERO 487 MECH 460 gened`), W: seq(`
    1W: AERO 201 ENGR 213 233 242 MIAE 211
    2S: ENCS 282 ENGR 201 202 243 244
    2F: ENGR 311 371 MIAE 215 221 313
    2W: AERO 253 290 371 ENGR 391 MECH 343
    3F: AERO 390 417 481 MECH 373 MIAE 311 312
    3W: ENGR 301 361 392 MECH 375 MIAE 383
    4F: AERO 431 486 MECH 412 AERO 490
    4W: AERO 487 gened MECH 460`) },
  'aero-c': { F: seq(`
    1F: AERO 201 COEN 243 ENGR 213 233 242
    1W: ELEC 273 ENCS 282 ENGR 243 244 201
    2F: COEN 212 231 ELEC 242 ENGR 202 371
    2W: AERO 290 371 COEN 244 ELEC 342 AERO 253
    3F: AERO 390 COEN 352 ELEC 481 ENGR 361 MIAE 383
    3W: COEN 311 ELEC 483 ENGR 301 391 SOEN 341
    4F: AERO 417 482 ENGR 392 AERO 490
    4W: AERO 483 gened tech`), W: seq(`
    1W: AERO 201 COEN 243 ENGR 213 233 242
    2S: ELEC 273 ENCS 282 ENGR 243 244 201
    2F: COEN 212 231 ELEC 242 ENGR 202 371
    2W: AERO 253 290 371 COEN 244 ELEC 342
    3F: AERO 390 COEN 352 ELEC 481 ENGR 361 MIAE 383
    3W: COEN 311 ELEC 483 ENGR 301 391 SOEN 341
    4F: AERO 417 482 ENGR 392 AERO 490
    4W: AERO 483 gened tech`) },
  building: { F: seq(`
    1F: BCEE 231 BLDG 212 ENCS 282 ENGR 213 242
    1W: ENGR 201 233 243 244 251
    1S: BCEE 371
    2F: BCEE 342 BLDG 341 ELEC 275 BCEE 277 ENGR 361
    2W: BCEE 344 BLDG 365 ENGR 301 391 311
    3F: BCEE 345 BLDG 390 476 BCEE 432 BLDG 371
    3W: CIVI 321 ENGR 371 BCEE 451 377
    4F: BLDG 463 471 490 tech
    4W: BLDG 482 gened tech tech`), W: seq(`
    1W: ELEC 275 ENGR 213 233 242 251
    1S: ENGR 243 244 361
    2F: BCEE 231 342 BLDG 212 341 BCEE 277
    2W: BCEE 344 BLDG 365 ENCS 282 ENGR 311 201
    2S: BCEE 371
    3F: BCEE 345 BLDG 390 476 BCEE 432 ENGR 301
    3W: ENGR 391 BLDG 371 CIVI 321 BCEE 377 gened
    4F: BLDG 463 471 490 tech tech
    4W: BCEE 451 BLDG 482 ENGR 371 tech`) },
  civil: { F: seq(`
    1F: BCEE 231 CIVI 212 ENGR 201 213 242
    1W: ENGR 202 233 243 244 251
    1S: BCEE 371
    2F: BCEE 342 CIVI 231 ELEC 275 ENCS 282 BCEE 277 ENGR 361
    2W: BCEE 343 344 CIVI 341 361 ENGR 391
    3F: BCEE 345 CIVI 372 381 390 ENGR 371
    3W: BCEE 451 CIVI 321 ENGR 301 BCEE 377
    4F: CIVI 490 BCEE 432 ENGR 311 tech
    4W: ENGR 392 CIVI 483 tech gened`), W: seq(`
    1W: ENGR 201 213 233 242 251
    1S: BCEE 342 ENCS 282 ENGR 202 243 244
    2F: BCEE 231 345 CIVI 212 231 ENGR 361
    2W: ENGR 392 BCEE 344 CIVI 341 361 ELEC 275
    2S: BCEE 371 ENGR 311 391
    3F: CIVI 372 381 390 BCEE 343 277
    3W: CIVI 321 ENGR 301 BCEE 451 377
    4F: CIVI 490 BCEE 432 ENGR 371 tech
    4W: gened CIVI 483 tech`) },
  chemical: { F: seq(`
    1F: ENGR 213 MIAE 221 CHME 200 214 215
    1W: ENCS 282 ENGR 233 251 CHME 216 220
    2F: ENGR 201 202 311 361 CHEM 221 CHME 351
    2W: ENGR 245 CHME 201 240 301 320 360
    3F: ENGR 371 CHME 300 321 361 470
    3W: ENGR 301 391 CHME 330 340 362 390
    4F: CHME 316 352 415 440 490
    4W: ENGR 392 gened tech`), W: seq(`
    1W: ENGR 201 213 233 251 MIAE 221 CHME 220
    1S: ENGR 202 245 311 361 ENCS 282
    2F: CHEM 221 CHME 200 214 215 351
    2W: CHME 201 216 240 301 320 360
    3F: ENGR 371 CHME 300 321 361 470
    3W: ENGR 301 391 CHME 330 340 362 390
    4F: CHME 316 352 415 440 490
    4W: ENGR 392 tech gened`) },
};

const ORDER = { W: 0, S: 1, F: 2 };

// The official sequence laid on real terms for a student starting in `start`, or null.
// Returns { season, terms: { '2027F': [codes and groups] } }.
export function officialTerms(programId, start) {
  const season = start.endsWith('F') ? 'F' : 'W';
  const found = SEQUENCES[programId]?.[season] ?? SEQUENCES[programId]?.F;
  if (!found) return null;
  const terms = {};
  let year = Number(start.slice(0, 4)), last = null;
  for (const [key, codes] of Object.entries(found)) {
    if (last && ORDER[key[1]] <= ORDER[last]) year += 1;
    last = key[1];
    terms[`${year}${key[1]}`] = codes;
  }
  return { season: SEQUENCES[programId][season] ? season : 'F', exact: !!SEQUENCES[programId][season] && start[4] === season, terms };
}
