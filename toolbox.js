#!/usr/bin/env node
'use strict';
const path=require('path'),cp=require('child_process');
const tools={
  doctor:['research-mode','doctor','list | run ROOT PLAN.json | report REPORT.json'],
  mode:['research-mode','mode','list | plan TASK | assess PLAN CHECKPOINT | invalidate PLAN CHECKPOINT CHANGES | report PLAN CHECKPOINT'],
  design:['research-design','design','matrix SPEC | audit SPEC RUNS | steps CONFIG RECORDS'],
  write:['research-write','write','packet CLAIM_PACKET'],
  context:['research-context','inventory','snapshot ROOT ALLOWLIST | diff OLD NEW | capture-graph ROOT GRAPH | impact ROOT GRAPH BASELINE'],
  filter:['research-filter','screen','REGISTER'],
  literature:['research-literature','literature','audit BIB [CITATIONS] | search BIB QUERY'],
  trace:['evidence-trace','trace','ROOT REGISTER'],
  data:['research-data','data','profile|prepare CSV SCHEMA'],
  audit:['research-check','audit','find ROOT REQUEST.json | run ROOT PLAN.json [PREVIOUS.json]'],
  check:['research-check','compare','RECORDS'],
  analysis:['research-analysis','analysis','summary DATA FIELD [GROUP] | sensitivity SPEC | plot DATA X Y XLABEL YLABEL'],
  review:['research-review','review-map','MAP'],
  revision:['research-revision','revision','CONTRACT'],
  reproduce:['research-reproduce','reproduce','capture|verify ROOT PLAN_OR_MANIFEST']
};
const [cmd,...args]=process.argv.slice(2);
function help(){
  console.log('ResearchForge | local research toolbox\nUsage: node toolbox.js COMMAND [ARGS]\n');
  for(const [name,[,,usage]] of Object.entries(tools))console.log('  '+name.padEnd(12)+usage);
  console.log('  extract      scan ROOT REGEX FILE... | audit ROOT SPEC.json (optional Python)');
  console.log('  doc-snapshot DOCUMENT (optional Python)');
  console.log('  doctor-demo  Generate a fictional healthy/failed project and HTML reports');
  console.log('  doctor-eval  Run the independent synthetic fault-isolation suite');
  console.log('  demo-audit   Run the synthetic linked-record audit');
  console.log('  demo         Run the synthetic end-to-end research case');
  console.log('  help         Show this guide\nInputs remain read-only; use shell redirection to save JSON or SVG outputs.\nExit: 0 completed, 1 reported findings (command dependent), 2 invalid input.');
}
if(!cmd||cmd==='help'||cmd==='--help'||cmd==='-h')help();
else if(cmd==='doctor-demo'||cmd==='doctor-eval'){
  const script=path.join(__dirname,'examples','doctor','demo.js');
  const r=cp.spawnSync(process.execPath,[script,cmd==='doctor-demo'?'demo':'eval',...args],{stdio:'inherit'});
  process.exitCode=r.status===null?2:r.status;
}
else if(cmd==='extract'||cmd==='doc-snapshot'){
  const script=cmd==='extract'?path.join(__dirname,'skills','research-check','scripts','extract.py'):path.join(__dirname,'skills','research-revision','scripts','doc-snapshot.py');
  const bin=process.env.RESEARCHFORGE_PYTHON||(process.platform==='win32'?'python':'python3');
  const r=cp.spawnSync(bin,[script,...args],{stdio:'inherit'});
  if(r.error){console.error('Python 3.10+ required for this optional command; set RESEARCHFORGE_PYTHON to its executable.');process.exitCode=2;}
  else process.exitCode=r.status===null?2:r.status;
}
else if(cmd==='demo'||cmd==='demo-audit'||Object.prototype.hasOwnProperty.call(tools,cmd)){
  const script=cmd.startsWith('demo')?path.join(__dirname,'examples',cmd==='demo'?'toolbox':'audit','demo.js'):path.join(__dirname,'skills',tools[cmd][0],'scripts',tools[cmd][1]+'.js');
  const r=cp.spawnSync(process.execPath,[script,...args],{stdio:'inherit'});
  if(r.error){console.error(r.error.message);process.exitCode=2;}
  else process.exitCode=r.status===null?2:r.status;
}else{console.error('Unknown command: '+cmd);help();process.exitCode=2;}
