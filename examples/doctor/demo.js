'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
const {run,render}=require('../../skills/research-mode/scripts/doctor');
const {create,faults}=require('./fixture');
const save=(root,name,value)=>fs.writeFileSync(path.join(root,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
function evaluate(){
  // Do not accept arbitrary user directories for the evaluation. Each fixture is a fresh generated copy.
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'doctor-eval-')),folders=[];
  let clean,checks=[];
  try{
    let dir=path.join(tmp,'clean');create(dir);folders.push(dir);
    clean=run(dir,'doctor.json');assert.strictEqual(clean.decision,'checks-passed');
    assert(clean.checks.every(x=>x.status==='passed'));
    for(const [i,f] of faults.entries()){
      dir=path.join(tmp,'case-'+i);create(dir);folders.push(dir);f.apply(dir);
      const r=run(dir,'doctor.json'),target=r.checks.find(x=>x.id===f.gate);
      const other=r.checks.filter(x=>x.id!==f.gate&&x.status!=='passed').map(x=>x.id);
      checks.push({fault:f.name,expectedGate:f.gate,expectedStatus:f.status,actualStatus:target.status,unrelatedFindings:other,detected:target.status===f.status&&other.length===0});
    }
    return {synthetic:true,modelBenchmark:false,cleanChecks:clean.summary.passed,seededFaults:checks.length,detected:checks.filter(x=>x.detected).length,cases:checks,scope:'Seeded deterministic fault isolation only; not a model efficiency or real-research accuracy benchmark.'};
  }finally{
    // These directories contain only fixture files created by this process.
    for(const dir of folders.reverse()){for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));fs.rmdirSync(dir);}
    fs.rmdirSync(tmp);
  }
}
function demo(outArg){
  assert(outArg,'usage: doctor-demo NEW_OUTPUT_DIR');
  const out=path.resolve(outArg);fs.mkdirSync(out,{recursive:false}); // refuses any existing directory
  const cleanPath=path.join(out,'clean'),issuePath=path.join(out,'faulty');
  create(cleanPath);create(issuePath);
  for(const name of ['stale-numeric-value','simulated-as-measured','altered-quote','artifact-drift'])faults.find(f=>f.name===name).apply(issuePath);
  const a=run(cleanPath,'doctor.json'),b=run(issuePath,'doctor.json');
  assert.strictEqual(a.decision,'checks-passed');assert.strictEqual(b.summary.findings,4);
  for(const [name,r] of [['clean',a],['faulty',b]]){
    save(out,name+'-report.json',r);fs.writeFileSync(path.join(out,name+'-report.html'),render(r),{flag:'wx'});
  }
  return {synthetic:true,clean:a.summary,faulty:b.summary,findings:b.checks.filter(x=>x.status!=='passed').map(x=>x.id),reports:['clean-report.html','faulty-report.html','clean-report.json','faulty-report.json'],outputDirectory:out};
}
module.exports={evaluate,demo};
if(require.main===module){try{
  const [op,arg,...extra]=process.argv.slice(2);assert(!extra.length,'unexpected arguments');
  const result=op==='eval'&&!arg?evaluate():op==='demo'&&arg?demo(arg):null;
  assert(result,'usage: demo.js demo NEW_OUTPUT_DIR | eval');
  console.log(JSON.stringify(result,null,2));if(op==='eval'&&result.detected!==result.seededFaults)process.exitCode=1;
}catch(e){console.error('Doctor example failed: '+e.message);process.exitCode=2;}}
