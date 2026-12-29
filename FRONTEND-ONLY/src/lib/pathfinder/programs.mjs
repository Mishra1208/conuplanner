// Gina Cody programs, 2026-27 undergraduate calendar (sections 71.20 to 71.110).
// A group is either a fixed list of required courses (`req`) or credits the student chooses:
// `from` = allowed courses, `rule` = see rules.mjs, `max`/`min` = limits printed in the calendar,
// `alt` = a required course and the one the calendar accepts in its place,
// `spill` = extra credits taken here also count as general electives.
// scripts/pathfinder/ checks that every program adds up exactly.
import { JMSB_ENTRY, JMSB_PROGRAMS } from './jmsb.mjs';

const list = (s) => s.split(', ');

const CS_ELECTIVES = list('COMP 326, COMP 333, COMP 339, COMP 345, COMP 353, COMP 361, COMP 367, COMP 371, COMP 376, COMP 425, COMP 426, COMP 428, COMP 432, COMP 433, COMP 438, COMP 442, COMP 444, COMP 445, COMP 451, COMP 465, COMP 472, COMP 473, COMP 474, COMP 475, COMP 476, COMP 477, COMP 478, COMP 479, COMP 490, COMP 492, COMP 495, COMP 498, COMP 499, ENGR 490, SOEN 287, SOEN 321, SOEN 331, SOEN 357, SOEN 387, SOEN 422, SOEN 423, SOEN 471, SOEN 487');

export const PROGRAMS = [
  { id: 'aero-a', name: 'Aerospace Engineering', degree: 'BEng', credits: 120, entry: 'eng', option: 'Option A: Aerodynamics and Propulsion', groups: [
    { id: 'core', name: 'Engineering core', cr: 24, req: list('ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'aero', name: 'Aerospace core', cr: 38.75, req: list('AERO 201, AERO 290, AERO 371, AERO 390, AERO 417, AERO 490, ENGR 242, ENGR 243, ENGR 244, ENGR 361, MIAE 383') },
    { id: 'option', name: 'Option A core', cr: 50.25, req: list('AERO 455, AERO 462, AERO 464, AERO 465, AERO 481, ENGR 251, ENGR 311, MECH 343, MECH 351, MECH 352, MECH 361, MECH 461, MIAE 211, MIAE 215, MIAE 221') },
    { id: 'tech', name: 'Option A technical electives', cr: 4, from: list('AERO 431, AERO 446, AERO 471, AERO 472, AERO 480, AERO 482, AERO 485, AERO 486, ENGR 411, ENGR 412, INDU 372, INDU 412, MECH 368, MECH 373, MECH 375, MECH 426, MECH 451, MECH 452, MECH 453'), max: [{ n: 1, of: list('AERO 486, MECH 375, MECH 426, MECH 460') }] },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'aero-b', name: 'Aerospace Engineering', degree: 'BEng', credits: 120, entry: 'eng', option: 'Option B: Aerospace Structures and Materials', groups: [
    { id: 'core', name: 'Engineering core', cr: 24, req: list('ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'aero', name: 'Aerospace core', cr: 38.75, req: list('AERO 201, AERO 290, AERO 371, AERO 390, AERO 417, AERO 490, ENGR 242, ENGR 243, ENGR 244, ENGR 361, MIAE 383') },
    { id: 'option', name: 'Option B core', cr: 54.25, req: list('AERO 253, AERO 431, AERO 481, AERO 486, AERO 487, ENGR 311, MECH 343, MECH 373, MECH 375, MECH 412, MECH 460, MIAE 211, MIAE 215, MIAE 221, MIAE 311, MIAE 312, MIAE 313') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'aero-c', name: 'Aerospace Engineering', degree: 'BEng', credits: 120, entry: 'eng', option: 'Option C: Avionics and Aerospace Systems', groups: [
    { id: 'core', name: 'Engineering core', cr: 24, req: list('ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'aero', name: 'Aerospace core', cr: 38.75, req: list('AERO 201, AERO 290, AERO 371, AERO 390, AERO 417, AERO 490, ENGR 242, ENGR 243, ENGR 244, ENGR 361, MIAE 383') },
    { id: 'option', name: 'Option C core', cr: 49.5, req: list('AERO 253, AERO 482, AERO 483, COEN 212, COEN 231, COEN 243, COEN 244, COEN 311, COEN 352, ELEC 242, ELEC 273, ELEC 342, ELEC 481, ELEC 483, SOEN 341') },
    { id: 'tech', name: 'Option C technical electives', cr: 4.75, from: list('AERO 471, AERO 472, AERO 480, COEN 313, COEN 317, COEN 320, COEN 346, COEN 366, COEN 413, COEN 421, COEN 498, ELEC 251, ELEC 311, ELEC 331, ELEC 351, ELEC 367, ELEC 433, ELEC 442, ELEC 458, ELEC 464, ELEC 482, ELEC 498, ENGR 411, ENGR 412, SOEN 342, SOEN 343') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'building', name: 'Building Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 26, req: list('ELEC 275, ENCS 282, ENGR 201, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, BLDG 482') },
    { id: 'major', name: 'Building core', cr: 81.5, req: list('BCEE 231, BCEE 277, BCEE 342, BCEE 344, BCEE 345, BCEE 371, BCEE 377, BCEE 432, BCEE 451, BLDG 212, BLDG 341, BLDG 365, BLDG 371, BLDG 390, BLDG 463, BLDG 471, BLDG 476, BLDG 490, CIVI 321, ENGR 242, ENGR 243, ENGR 244, ENGR 251, ENGR 311, ENGR 361') },
    { id: 'tech', name: 'Technical electives', cr: 9.5, from: list('BLDG 366, BLDG 465, BLDG 472, BLDG 473, BLDG 474, BLDG 475, BLDG 477, BLDG 479, BLDG 483, BLDG 484, BLDG 498, ENGR 411, ENGR 412, BCEE 343, BCEE 455, BCEE 478, BCEE 492, BLDG 462, BLDG 480, BLDG 481, CIVI 435, CIVI 453, CIVI 454') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'chemical', name: 'Chemical Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 24, req: list('ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'major', name: 'Chemical core', cr: 90, req: list('CHEM 221, CHME 200, CHME 201, CHME 214, CHME 215, CHME 216, CHME 220, CHME 240, CHME 300, CHME 301, CHME 316, CHME 320, CHME 321, CHME 330, CHME 340, CHME 351, CHME 352, CHME 360, CHME 361, CHME 362, CHME 390, CHME 415, CHME 440, CHME 470, CHME 490, ENGR 245, ENGR 251, ENGR 311, ENGR 361, MIAE 221') },
    { id: 'tech', name: 'Technical electives', cr: 3, from: list('CHME 416, CHME 430, CHME 431, CHME 432, MECH 472, CHME 460, CHME 461, CHME 462, CHME 463, BIOL 226, BIOL 261, BIOL 371, CHEM 271, CHME 471, CHME 472, CHME 473, CHEM 431, CHME 480, CHME 481, COMP 333, COMP 352, COMP 433, COMP 473, COMP 474, COMP 479, SOEN 363, CHEM 327, CHEM 427, CHEM 498, CHME 420, CHME 421, CHME 422, CHME 423, CHME 424, CHME 425, CHME 400, CHME 401, CHME 402, CHME 403, CHME 404, CHME 405, CHME 406, CIVI 465, CIVI 467, CIVI 468') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'civil', name: 'Civil Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 46.25, req: list('ELEC 275, ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 242, ENGR 243, ENGR 244, ENGR 251, ENGR 301, ENGR 311, ENGR 361, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'major', name: 'Civil core', cr: 64.75, req: list('BCEE 231, BCEE 277, BCEE 342, BCEE 343, BCEE 344, BCEE 345, BCEE 371, BCEE 377, BCEE 432, BCEE 451, CIVI 212, CIVI 231, CIVI 321, CIVI 341, CIVI 361, CIVI 372, CIVI 381, CIVI 390, CIVI 483, CIVI 490') },
    { id: 'tech', name: 'Technical electives', cr: 6, from: list('BCEE 452, BCEE 455, CIVI 435, CIVI 437, CIVI 453, CIVI 454, CIVI 471, CIVI 474, CIVI 498, ENGR 411, ENGR 412, CIVI 382, CIVI 464, CIVI 465, CIVI 466, CIVI 467, CIVI 468, CIVI 469, CIVI 484, BCEE 464, BCEE 465, BCEE 466, BCEE 478, BCEE 491, BCEE 492, BCEE 493, BLDG 480, CIVI 440') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'computer', name: 'Computer Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 24.5, req: list('ELEC 273, ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 392') },
    { id: 'major', name: 'Computer engineering core', cr: 73, req: list('COEN 212, COEN 231, COEN 243, COEN 244, COEN 311, COEN 313, COEN 314, COEN 316, COEN 317, COEN 320, COEN 330, COEN 346, COEN 352, COEN 366, COEN 390, COEN 490, ELEC 242, ELEC 342, ELEC 372, ENGR 290, SOEN 341') },
    { id: 'tech', name: 'Technical electives', cr: 19.5, from: list('COEN 413, COEN 451, ELEC 311, ELEC 312, ELEC 321, ELEC 413, ELEC 423, COEN 421, COEN 422, COEN 432, COEN 448, COEN 449, SOEN 342, SOEN 343, SOEN 344, SOEN 357, COEN 433, COEN 434, ELEC 444, ELEC 445, COEN 424, COEN 474, COMP 335, COMP 353, COMP 371, COMP 426, COMP 428, COMP 442, COMP 451, COMP 472, COMP 474, COEN 446, COEN 447, ELEC 367, ELEC 442, ELEC 447, ELEC 465, ELEC 470, ELEC 472, AERO 417, AERO 480, AERO 482, AERO 483, ELEC 473, ELEC 481, ELEC 482, ELEC 483, ENGR 472, COEN 498, ENGR 411') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'electrical', name: 'Electrical Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 27.5, req: list('ELEC 273, ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'major', name: 'Electrical core', cr: 75.5, req: list('COEN 212, COEN 231, COEN 243, COEN 244, COEN 311, COEN 313, COEN 330, COEN 352, ELEC 242, ELEC 251, ELEC 311, ELEC 312, ELEC 321, ELEC 331, ELEC 342, ELEC 351, ELEC 366, ELEC 367, ELEC 372, ELEC 390, ELEC 490, ENGR 290') },
    { id: 'tech', name: 'Technical electives', cr: 14, from: list('COEN 446, COEN 447, COEN 474, ELEC 442, ELEC 447, ELEC 464, ELEC 465, ELEC 466, ELEC 470, ELEC 472, COEN 314, COEN 451, ELEC 413, ELEC 421, ELEC 422, ELEC 423, ELEC 424, ELEC 425, ELEC 441, ELEC 430, ELEC 431, ELEC 432, ELEC 433, ELEC 434, ELEC 435, ELEC 436, ELEC 437, ELEC 438, ELEC 439, ELEC 440, ELEC 443, ELEC 446, AERO 417, AERO 480, AERO 482, AERO 483, COEN 422, ELEC 473, ELEC 481, ELEC 482, ELEC 483, ENGR 472, ELEC 453, ELEC 455, ELEC 456, ELEC 457, ELEC 458, COEN 316, COEN 317, COEN 320, COEN 346, COEN 413, COEN 421, COEN 424, COEN 448, COEN 449, SOEN 341, COEN 432, COEN 433, COEN 434, ELEC 444, ELEC 445, ELEC 498, ENGR 411') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'mechanical', name: 'Mechanical Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 24, req: list('ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'major', name: 'Mechanical core', cr: 87, req: list('ENGR 242, ENGR 243, ENGR 244, ENGR 251, ENGR 311, ENGR 361, MECH 321, MECH 343, MECH 344, MECH 351, MECH 352, MECH 361, MECH 368, MECH 371, MECH 373, MECH 375, MECH 390, MECH 490, MIAE 211, MIAE 215, MIAE 221, MIAE 311, MIAE 312, MIAE 313, MIAE 380, MIAE 383') },
    { id: 'tech', name: 'Technical electives', cr: 6, from: list('AERO 417, AERO 446, AERO 455, AERO 462, AERO 464, AERO 465, AERO 480, AERO 482, AERO 485, AERO 486, AERO 487, AERO 431, ENGR 411, ENGR 412, INDU 372, INDU 410, INDU 411, INDU 412, MECH 412, MECH 414, MECH 415, MECH 421, MECH 422, MECH 423, MECH 424, MECH 425, MECH 426, MECH 428, MECH 444, MECH 447, MECH 451, MECH 452, MECH 453, MECH 454, MECH 460, MECH 461, MECH 463, MECH 468, MECH 471, MECH 472, MECH 473, MECH 474, MECH 476, MECH 498') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'industrial', name: 'Industrial Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 24, req: list('ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'gened', name: 'General education (fixed for this program)', cr: 3, req: list('ACCO 220') },
    { id: 'major', name: 'Industrial core', cr: 81, req: list('ENGR 245, ENGR 251, ENGR 311, INDU 211, INDU 311, INDU 320, INDU 321, INDU 323, INDU 324, INDU 330, INDU 342, INDU 371, INDU 372, INDU 412, INDU 421, INDU 423, INDU 490, MIAE 211, MIAE 215, MIAE 221, MIAE 311, MIAE 312, MIAE 313, MIAE 380, MIAE 383') },
    { id: 'tech', name: 'Industrial electives', cr: 12, from: list('INDU 410, INDU 411, INDU 424, INDU 431, INDU 441, INDU 466, INDU 475, INDU 480, INDU 498, BANA 478, BTM 480, ENGR 411, ENGR 412, MANA 300'), max: [{ n: 1, of: list('BANA 478, BTM 480, ENGR 411, ENGR 412, MANA 300') }], min: { n: 3, of: list('INDU 410, INDU 411, INDU 424, INDU 431, INDU 441, INDU 466, INDU 475, INDU 480, INDU 498') } },
  ] },
  { id: 'software', name: 'Software Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 24.5, req: list('ELEC 275, ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 392') },
    { id: 'major', name: 'Software engineering core', cr: 46.5, req: list('SOEN 228, SOEN 287, SOEN 321, SOEN 331, SOEN 341, SOEN 342, SOEN 343, SOEN 345, SOEN 357, SOEN 363, SOEN 384, SOEN 390, SOEN 490') },
    { id: 'cs', name: 'Computer science group', cr: 27, req: list('COMP 232, COMP 248, COMP 249, COMP 335, COMP 346, COMP 348, COMP 352, COMP 432') },
    { id: 'science', name: 'Engineering and natural science', cr: 3, from: list('ENGR 245, MIAE 221') },
    { id: 'tech', name: 'Software engineering electives', cr: 16, from: list('AERO 480, AERO 482, COEN 320, COMP 333, COMP 339, COMP 345, COMP 371, COMP 376, COMP 425, COMP 426, COMP 428, COMP 433, COMP 438, COMP 442, COMP 444, COMP 445, COMP 451, COMP 465, COMP 472, COMP 473, COMP 474, COMP 475, COMP 476, COMP 477, COMP 478, COMP 479, COMP 498, COMP 499, SOEN 298, SOEN 344, SOEN 387, SOEN 422, SOEN 423, SOEN 471, SOEN 487, SOEN 491, SOEN 498, SOEN 499, ENGR 411') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'cyber-eng', name: 'Cybersecurity Engineering', degree: 'BEng', credits: 120, entry: 'eng', groups: [
    { id: 'core', name: 'Engineering core', cr: 27.5, req: list('ELEC 275, ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 301, ENGR 371, ENGR 391, ENGR 392') },
    { id: 'major', name: 'Cybersecurity engineering core', cr: 49.5, req: list('INSE 201, INSE 221, INSE 331, INSE 349, INSE 351, INSE 386, INSE 387, INSE 390, INSE 401, INSE 412, INSE 413, INSE 441, INSE 442, INSE 445, INSE 452, INSE 490') },
    { id: 'cs', name: 'Computing courses', cr: 25, req: list('COMP 232, COMP 248, COMP 249, COMP 346, COMP 352, COMP 445, SOEN 228') },
    { id: 'science', name: 'Engineering and natural science', cr: 3, from: list('ENGR 245, MIAE 221') },
    { id: 'tech', name: 'Cybersecurity electives', cr: 12, from: list('INSE 321, INSE 411, INSE 481, INSE 482, INSE 483, INSE 484, INSE 485, INSE 486, INSE 487, INSE 488, INSE 498') },
    { id: 'gened', name: 'General education (humanities or social science)', cr: 3, rule: 'gened' },
  ] },
  { id: 'cs', name: 'Computer Science', degree: 'BCompSc', credits: 90, entry: 'cs', groups: [
    { id: 'core', name: 'Computer science core', cr: 33, req: list('COMP 228, COMP 232, COMP 233, COMP 248, COMP 249, COMP 335, COMP 346, COMP 348, COMP 352, COMP 354') },
    { id: 'comp', name: 'Writing and professional skills', cr: 6, req: list('ENCS 282, ENCS 393') },
    { id: 'ai', name: 'Artificial intelligence elective', cr: 4, from: list('COMP 425, COMP 432, COMP 433, COMP 472, COMP 473, COMP 474, COMP 479'), spill: 'general' },
    { id: 'cselec', name: 'Computer science electives', cr: 14, from: [...CS_ELECTIVES], spill: 'general' },
    { id: 'math', name: 'Mathematics electives', cr: 6, from: list('COMP 339, COMP 361, COMP 367, ENGR 213, ENGR 233, MAST 218, MAST 219, MAST 324, MAST 332, MAST 334, MATH 251, MATH 252, MATH 339, MATH 392'), spill: 'general' },
    { id: 'general', name: 'General electives', cr: 27, rule: 'general' },
  ] },
  { id: 'cs-data', name: 'Computer Science: Data Science', degree: 'BCompSc', credits: 90, entry: 'data', groups: [
    { id: 'core', name: 'Computer science core', cr: 33, req: list('COMP 228, COMP 232, COMP 248, COMP 249, COMP 335, COMP 346, COMP 348, COMP 352, COMP 354, MAST 221') },
    { id: 'comp', name: 'Writing and professional skills', cr: 6, req: list('ENCS 282, ENCS 393') },
    { id: 'data', name: 'Data science courses', cr: 16, req: list('COMP 353, COMP 432, COMP 433, SOEN 471') },
    { id: 'mathcore', name: 'Mathematics and statistics core', cr: 18, req: list('MAST 218, MAST 234, MAST 333, COMP 361, MAST 387, STAT 280'), alt: { 'COMP 361': 'MAST 334' } },
    { id: 'cselec', name: 'Computer science electives', cr: 6, from: [...CS_ELECTIVES, ...list('MAST 324')], spill: 'general' },
    { id: 'general', name: 'General electives', cr: 11, rule: 'general' },
  ] },
  { id: 'cs-health', name: 'Computer Science: Health and Life Sciences', degree: 'BCompSc', credits: 90, entry: 'health', groups: [
    { id: 'core', name: 'Computer science core', cr: 33, req: list('COMP 228, COMP 232, COMP 233, COMP 248, COMP 249, COMP 335, COMP 346, COMP 348, COMP 352, COMP 354') },
    { id: 'health', name: 'Health and life sciences core', cr: 24, req: list('BIOL 261, BIOL 266, BIOL 367, BIOL 479, BIOL 481, CHEM 212, CHEM 221, CHEM 271') },
    { id: 'comp', name: 'Writing and professional skills', cr: 6, req: list('ENCS 282, ENCS 333') },
    { id: 'tech', name: 'Health and life sciences electives', cr: 12, from: list('BIOL 226, BIOL 364, BIOL 368, BIOL 422, BIOL 461, BIOL 466, BIOL 475, BIOL 480, BIOL 482, BIOL 484, BIOL 485, BIOL 486, COEN 432, COEN 433, COEN 434, COMP 339, COMP 353, COMP 361, COMP 465, COMP 472, COMP 478, COMP 479, COMP 493, ENGR 213, ENGR 411, SOEN 287, SOEN 387'), spill: 'general' },
    { id: 'math', name: 'Mathematics electives', cr: 6, from: list('COMP 339, COMP 361, COMP 367, ENGR 213, ENGR 233, MAST 218, MAST 219, MAST 324, MAST 332, MAST 334, MATH 251, MATH 252, MATH 339, MATH 392'), spill: 'general' },
    { id: 'general', name: 'General electives', cr: 9, rule: 'general' },
  ] },
  { id: 'cs-arts', name: 'Computer Science: Computation Arts', degree: 'BCompSc', credits: 90, entry: 'arts', groups: [
    { id: 'core', name: 'Computer science core', cr: 33, req: list('COMP 228, COMP 232, COMP 233, COMP 248, COMP 249, COMP 335, COMP 346, COMP 348, COMP 352, COMP 354') },
    { id: 'joint', name: 'Joint major courses', cr: 12, req: list('COMP 345, COMP 371, ENCS 282, ENGR 411') },
    { id: 'arts', name: 'Computation arts core', cr: 24, req: list('FFAR 248, FFAR 249, CART 210, CART 211, CART 212, CART 214, CART 310, CART 470') },
    { id: 'cart3', name: '300-level CART electives', cr: 6, from: list('CART 315, CART 345, CART 346, CART 347, CART 351, CART 353, CART 360, CART 361, CART 362, CART 398'), past: list('CART 370') },
    { id: 'cart4', name: '400-level CART electives', cr: 9, from: list('CART 411, CART 412, CART 415, CART 416, CART 434, CART 444, CART 451, CART 455, CART 456, CART 457, CART 458, CART 461, CART 498, CART 499'), past: list('CART 414, CART 433, CART 453, CART 460') },
    { id: 'fine', name: 'DART or other Fine Arts electives', cr: 6, rule: 'finearts' },
  ] },
  { id: 'cyber-bsc', name: 'Cybersecurity', degree: 'BSc', credits: 90, entry: 'cyber', groups: [
    { id: 'major', name: 'Cybersecurity core', cr: 22.5, req: list('INSE 201, INSE 221, INSE 331, INSE 349, INSE 351, INSE 386, INSE 413, INSE 445') },
    { id: 'cs', name: 'Computing courses', cr: 27, req: list('COMP 228, COMP 232, COMP 248, COMP 249, COMP 346, COMP 352, COMP 445, ENCS 282') },
    { id: 'tech', name: 'Cybersecurity electives', cr: 12, from: list('INSE 321, INSE 387, INSE 401, INSE 411, INSE 412, INSE 441, INSE 442, INSE 452, INSE 481, INSE 482, INSE 483, INSE 484, INSE 485, INSE 486, INSE 487, INSE 488, INSE 490, INSE 498'), spill: 'general' },
    { id: 'math', name: 'Mathematics electives', cr: 9, from: list('ENGR 213, ENGR 233, ENGR 371, ENGR 391, MAST 218, MAST 219, MAST 221, MAST 324, MAST 332, MAST 333, MAST 334, MATH 251, MATH 252, MATH 339, MATH 366, MATH 392'), spill: 'general' },
    { id: 'general', name: 'General electives', cr: 19.5, rule: 'generalcyber' },
  ] },
  { id: 'cs-minor', name: 'Computer Science', degree: 'Minor', credits: 25, entry: null, groups: [
    { id: 'core', name: 'Minor core', cr: 16, req: list('COMP 228, COMP 232, COMP 248, COMP 249, COMP 352') },
    { id: 'cselec', name: 'Computer science electives', cr: 9, from: [...CS_ELECTIVES, ...list('COMP 335, COMP 346, COMP 348, MAST 324')] },
  ] },
  { id: 'cert', name: 'Science and Technology', degree: 'Certificate', credits: 30, entry: null, groups: [
    { id: 'core', name: 'Core courses', cr: 9, req: list('MATH 203, MATH 204, MATH 205') },
    { id: 'tech', name: 'Science and technology electives', cr: 21, from: list('CHEM 205, PHYS 204, PHYS 205, BCEE 231, BCEE 371, BLDG 212, CIVI 212, CIVI 231, COEN 212, COEN 231, COEN 243, COEN 244, COEN 311, COMP 228, COMP 232, COMP 233, COMP 248, COMP 249, ELEC 242, ELEC 251, ELEC 273, ELEC 275, ENCS 282, ENGR 201, ENGR 202, ENGR 213, ENGR 233, ENGR 242, ENGR 243, ENGR 244, ENGR 245, ENGR 251, ENGR 301, INDU 211, INDU 330, MIAE 211, MIAE 215, MIAE 313, SOEN 228, SOEN 287') },
  ] },
];

// Extra year for students who did not finish a Quebec DEC in science.
const MATHS = 'MATH 203, MATH 204, MATH 205';
const GENED6 = { id: 'ecp-gened', name: 'Humanities and social science electives', cr: 6, rule: 'gened' };
const NATSCI = list('BIOL 201, BIOL 202, BIOL 206, BIOL 261, BIOL 266, CHEM 206, CHEM 217, CHEM 221, GEOL 206, GEOL 208, PHYS 206, PHYS 252, PHYS 260, PHYS 273, PHYS 284, PHYS 367, PHYS 385, PHYS 443, PHYS 445');
const ENG = [
  { id: 'ecp-core', name: 'Maths, physics and chemistry', cr: 18, req: list('CHEM 205, MATH 203, MATH 204, MATH 205, PHYS 204, PHYS 205') },
  { id: 'ecp-science', name: 'Natural science electives', cr: 6, from: NATSCI },
  GENED6,
];
const HEALTH = [{ id: 'ecp-core', name: 'Maths and science', cr: 30, req: list('MATH 203, MATH 204, MATH 205, PHYS 204, PHYS 205, PHYS 206, PHYS 224, PHYS 225, PHYS 226, CHEM 205, CHEM 206, BIOL 201') }];
const maths = { id: 'ecp-core', name: 'Maths', cr: 9, req: list(MATHS) };
const outside = (rule) => ({ id: 'ecp-outside', name: 'Electives from outside Gina Cody', cr: 15, rule });

export const ENTRY = {
  ecp: {
    jmsb: JMSB_ENTRY.ecp,
    eng: ENG,
    cs: [maths, GENED6, outside('ecp')],
    data: [maths, GENED6, outside('ecpdata')],
    arts: [maths, GENED6, outside('ecparts')],
    cyber: [maths, GENED6, outside('ecp')],
    health: HEALTH,
  },
  mature: {
    jmsb: JMSB_ENTRY.mature,
    eng: ENG,
    cs: [maths, GENED6, { id: 'ecp-outside', name: 'Mature Entry electives', cr: 3, rule: 'advisor' }],
    data: [maths, GENED6, { id: 'ecp-outside', name: 'Mature Entry electives', cr: 3, rule: 'advisor' }],
    arts: [maths, { id: 'ecp-arts', name: 'Design and Computation Arts courses (chosen with an advisor)', cr: 6, rule: 'advisor' }, { id: 'ecp-outside', name: 'Mature Entry electives', cr: 3, rule: 'advisor' }],
    cyber: [maths, GENED6, { id: 'ecp-outside', name: 'Mature Entry electives', cr: 3, rule: 'advisor' }],
    health: HEALTH,
  },
};

export const getProgram = (id) => PROGRAMS.find((p) => p.id === id) ?? JMSB_PROGRAMS.find((p) => p.id === id);
export const isJmsb = (program) => program?.faculty === 'jmsb';
export const programLabel = (p) => `${p.name} (${p.degree})${p.option ? `, ${p.option}` : ''}`;
