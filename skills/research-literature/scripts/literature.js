'use strict';
const fs = require('fs');
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const str = x => typeof x === 'string' && x.trim().length > 0;
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const norm = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function doi(value) {
  if (value === undefined || value === null || value === '') return null;
  assert(str(value), 'DOI must be text');
  let d = value.trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
  try { d = decodeURIComponent(d); } catch (_) { throw new Error('malformed DOI encoding'); }
  assert(/^10\.\d{4,9}\/[^\s<>"?#]+$/i.test(d), 'invalid DOI syntax: ' + value);
  return d.toLowerCase();
}
function authors(a) {
  if (a === undefined) return [];
  assert(Array.isArray(a), 'author must be an array');
  return a.map(x => {
    if (str(x)) return x;
    assert(x && typeof x === 'object', 'invalid author');
    const value = x.literal || [x.given, x.family].filter(str).join(' ');
    assert(str(value), 'author name missing');
    return value;
  });
}
function catalog(file) {
  const raw = read(file);
  assert(Array.isArray(raw), 'bibliography must be a JSON array (CSL-JSON or simple records)');
  const entries = new Map();
  for (const r of raw) {
    assert(r && str(r.id) && str(r.title), 'each record needs id and title');
    assert(!entries.has(r.id), 'duplicate citation key: ' + r.id);
    assert(r.abstract === undefined || typeof r.abstract === 'string', 'abstract must be text');
    const id = r.id.trim();
    assert(id === r.id, 'citation key must not have surrounding whitespace');
    const d1 = doi(r.DOI), d2 = doi(r.doi);
    assert(!d1 || !d2 || d1 === d2, 'conflicting DOI fields: ' + id);
    const year = r.year === undefined ? r.issued?.['date-parts']?.[0]?.[0] ?? null : r.year;
    assert(year === null || (Number.isInteger(year) && year > 0 && year <= 9999), 'invalid year: ' + id);
    entries.set(id, {id, title:r.title, doi:d1 || d2, year, authors:authors(r.author ?? r.authors), abstract:r.abstract || ''});
  }
  return entries;
}
function audit(entries) {
  const byDoi = new Map(), byTitle = new Map(), findings = [];
  for (const r of entries.values()) {
    if (!r.doi) findings.push({severity:'note', issue:'no-doi', id:r.id});
    if (!r.authors.length || r.year === null) findings.push({severity:'note', issue:'incomplete-metadata', id:r.id});
    if (r.doi) {
      const prev = byDoi.get(r.doi);
      if (prev) findings.push({severity: norm(prev.title) === norm(r.title) ? 'warning':'error', issue:norm(prev.title)===norm(r.title)?'duplicate-doi':'conflicting-doi-title', ids:[prev.id,r.id], doi:r.doi});
      else byDoi.set(r.doi,r);
    }
    const key = JSON.stringify([norm(r.title),r.year]);
    const prev = byTitle.get(key);
    if (prev && (!r.doi || !prev.doi || r.doi !== prev.doi)) findings.push({severity:'warning',issue:'possible-title-duplicate',ids:[prev.id,r.id]});
    else if (!prev) byTitle.set(key,r);
  }
  return findings;
}
function run() {
  const [op,file,arg,...extra] = process.argv.slice(2);
  assert(file && !extra.length, 'usage: literature audit BIB [CITATIONS] | search BIB QUERY');
  const entries = catalog(file);
  if (op === 'search') {
    assert(str(arg), 'query required'); const q = norm(arg).split(' ').filter(Boolean);
    assert(q.length, 'query must contain letters or numbers');
    const matches = [...entries.values()].map(r => {
      const title = norm(r.title), corpus = norm([r.title,r.abstract,...r.authors,r.doi || '',r.year || ''].join(' '));
      if (!q.every(t => corpus.includes(t))) return null;
      return {id:r.id,title:r.title,doi:r.doi,year:r.year,score:q.reduce((s,t)=>s+(title.includes(t)?3:1),0)};
    }).filter(Boolean).sort((a,b)=>b.score-a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    console.log(JSON.stringify({scope:'local-catalog-only',matches},null,2));
  } else if (op === 'audit') {
    const findings = audit(entries);
    if (arg) {
      const citations = read(arg);
      assert(Array.isArray(citations) && citations.every(str), 'citations must be an array of exact keys');
      const used = new Set(citations);
      for (const id of used) if (!entries.has(id)) findings.push({severity:'error',issue:'unresolved-citation',id});
      for (const id of entries.keys()) if (!used.has(id)) findings.push({severity:'note',issue:'uncited-record',id});
    }
    console.log(JSON.stringify({records:entries.size,metadataVerified:false,findings},null,2));
    process.exitCode = findings.some(f=>f.severity==='error')?1:0;
  } else throw new Error('unknown operation');
}
try { run(); } catch(e) { console.error('Invalid input: '+e.message); process.exitCode=2; }
