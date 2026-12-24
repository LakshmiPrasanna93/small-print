// Usage: node evaluation/run.js [clauses file]. Runs every clause in the file through the engine, each as its own paste, and prints what it said.
// Verdicts are read by hand against criteria.md and recorded in results.md.
const { read } = require('../engine.js');

for (const c of require(require('path').resolve(process.argv[2] || __dirname + '/clauses.json'))) {
  const r = read(c.text);
  console.log(`\n${c.id} (${c.group}, expected topic: ${c.topic})\n  ${c.text}`);
  const flags = r.found.flatMap((f) => f.clauses);
  if (!flags.length) console.log('  > no flag');
  for (const f of flags) console.log(`  > ${f.name} [level ${f.level}]: ${f.plain}`);
  if (r.notice) console.log(`  > notice calculator: ${r.notice.n} ${r.notice.unit}`);
  else if (r.noticeStatus !== 'none') console.log(`  > notice calculator: no date, ${r.noticeStatus}`);
  for (const w of r.warnings) console.log(`  > warning: ${w.text}`);
}
