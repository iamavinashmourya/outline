import { db } from '../src/db.mjs';

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
console.log('TABLES:', tables.map(t => t.name).join(', '));

for (const t of ['courses', 'enrollments', 'study_plans', 'progress', 'lessons']) {
  try {
    const cols = db.prepare(`PRAGMA table_info(${t})`).all();
    console.log(`\n${t} COLS:`, cols.map(c => c.name).join(', '));
  } catch (e) {
    console.log(`${t} ERROR:`, e.message);
  }
}

// Sample courses
const courses = db.prepare('SELECT * FROM courses LIMIT 5').all();
console.log('\nCOURSES count:', courses.length);
if (courses[0]) console.log('COURSE keys:', Object.keys(courses[0]).join(', '));
courses.forEach(c => console.log(' -', c.id?.slice(0,8), c.slug, c.title?.slice(0,40)));

// Dashboard query for new user
const newUserId = '12f6059e-e2fc-4308-bc62-20d0666e5a1b';
try {
  const enrolled = db.prepare('SELECT * FROM enrollments WHERE account_id = ?').all(newUserId);
  console.log('\nNEW USER enrollments:', JSON.stringify(enrolled));
} catch(e) {
  console.log('enrollments error:', e.message);
}

// Check what dashboard returns for new user
try {
  const listCourses = db.prepare('SELECT * FROM courses LIMIT 3').all();
  console.log('\nAll courses visible to query:', listCourses.map(c => c.slug));
} catch(e) {}
