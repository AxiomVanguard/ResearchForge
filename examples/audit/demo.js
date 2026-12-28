'use strict';
// Synthetic optical beacon only. Exercise the public CLI in a disposable directory.
const fs=require('fs'), os=require('os'), path=require('path'), assert=require('assert');
const {spawnSync}=require('child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'beacon-'));
const files=['plan.json','search.json','pulses.json','prediction.json','note.md','digest.txt','forecast.json'];
const local=name=>path.join(root,name);
const save=(name,data)=>fs.writeFileSync(local(name),JSON.stringify(data));
const read=name=>JSON.parse(fs.readFileSync(local(name),'utf8'));
function run(expected,...args) {
  const r=spawnSync(process.execPath,[path.join(__dirname,'../../toolbox.js'),'audit',args[0],root,...args.slice(1)],{encoding:'utf8'});
  assert.strictEqual(r.status,expected,r.stderr || r.stdout);
  return JSON.parse(r.stdout);
}
try {
  for (const f of files) fs.copyFileSync(path.join(__dirname,f),local(f));
  const search=run(0,'find','search.json');
  const first=run(0,'run','plan.json');
  save('previous.json',first.snapshot);
  const forecast=read('forecast.json');
  save('forecast.json',[{...forecast[0],origin:'measured'}]);
  const conflict=run(1,'run','plan.json').results.find(r=>r.status==='origin-conflict');
  assert(conflict);
  fs.copyFileSync(path.join(__dirname,'forecast.json'),local('forecast.json'));
  const pulses=read('pulses.json');
  pulses[0].value+=0.5;
  save('pulses.json',pulses);
  const final=run(1,'run','plan.json','previous.json');
  const stale=final.results.find(r=>r.status==='mismatch');
  assert(stale);
  assert.deepStrictEqual(final.impact.affected,['pulses.json','note.md','digest.txt']);
  assert.deepStrictEqual(final.impact.unaffected,['prediction.json','forecast.json']);
  console.log(JSON.stringify({synthetic:true,candidateFiles:search.files.length,
    matches:first.results.length,counts:first.counts,conflict,stale,impact:final.impact},null,2));
} finally {
  for (const f of [...files,'previous.json']) if (fs.existsSync(local(f))) fs.unlinkSync(local(f));
  fs.rmdirSync(root);
}
