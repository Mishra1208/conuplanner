import { readFile } from 'node:fs/promises';
import path from 'node:path';

// The full course file, read only while the site is being built.
let list = null;
export const allCourses = () => (list ??= readFile(path.join(process.cwd(), 'public', 'course_index.json'), 'utf8').then((text) => JSON.parse(text).list));
