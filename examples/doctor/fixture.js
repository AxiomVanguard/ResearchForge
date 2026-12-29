'use strict';
// Original fictional color-sensor study: no real research or external citations.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const claim='In this fictional bench scenario, the violet signal lasts 73.125 ms.';
const row={key:'pulse',metric:'duration',version:'r1',condition:'violet',point:'sensor',reference:'rising edge',origin:'measured',sample:'lamp-a',stage:'warm',reading:'first',value:73.125,unit:'ms'};
const simple={key:'pulse',value:73.125,unit:'ms',locator:'signal',context:{loadCase:'violet',modelVersion:'r1',point:'sensor',dataType:'measured'}};
const control={
  'numbers.json':{baseline:[simple],observed:[simple]},
  'source.json':[row],
  'note.json':[row],
  'linked.json':{sources:[{path:'source.json',origin:'measured',keys:['pulse']}],documents:[{path:'note.json',expects:['pulse']}]},
  'schema.json':{columns:[{name:'id',type:'string',required:true},{name:'duration',type:'number',required:true}],key:['id']},
  'claims.json':{claims:[{id:'C1',claim,status:'direct',sources:[{path:'source.txt',locator:'line1',quote:claim}]}]},
  'bibliography.json':[{id:'synthetic-a',title:'Fictional optical study',year:2026,authors:['Synthetic Author']}],
  'citations.json':['synthetic-a'],
  'review.json':{questions:[{id:'q',text:'What is the fictional duration?'}],methods:[{id:'m',locator:'method note'}],evidence:[{id:'e',locator:'source.txt#line1'}],validations:[{id:'v',locator:'declared numerical check',status:'passed'}],claims:[{id:'c',question:'q',text:claim,analysis:'declared comparison',methods:['m'],evidence:['e'],validation:['v']}]},
  'revision.json':{before:[{id:'caption',kind:'text',value:'original caption'},{id:'result',kind:'number',value:73.125}],after:[{id:'caption',kind:'text',value:'revised caption'},{id:'result',kind:'number',value:73.125}],allowed:[{id:'caption',operation:'change',reason:'requested edit'}]},
  'manifest.json':{version:1,runId:'fictional-run',command:['never-execute-this-synthetic-command'],environment:{kind:'synthetic'},files:[{path:'run-output.txt',role:'output',status:'present',bytes:Buffer.byteLength('fictional output\n'),sha256:sha('fictional output\n')}]},
  'design.json':{question:'Fictional sensor comparison',outcome:'duration',layout:'factorial',observationUnit:'sample ID',replicateRationale:'synthetic example only',replicates:1,factors:[{name:'color',levels:['violet','amber']}],baseline:{color:'violet'}},
  'runs.json':[{sampleId:'lamp-a',replicate:1,factors:{color:'violet'}},{sampleId:'lamp-b',replicate:1,factors:{color:'amber'}}],
  'packet.json':{goal:'Fictional study brief',audience:'reader',sections:[{id:'results',heading:'Results',purpose:'report observed duration',claimIds:['c']}],claims:[{id:'c',statement:claim,type:'observed',status:'supported',sources:[{locator:'source.txt#line1',role:'reviewed source'}]}]}
};
const plain={'source.txt':claim+'\n','samples.csv':'id,duration\nlamp-a,73.125\nlamp-b,74.25\n','run-output.txt':'fictional output\n'};
const checks=[
  ['numbers','numerical',{records:'numbers.json'}],['linked','linked',{plan:'linked.json'}],['data','data',{csv:'samples.csv',schema:'schema.json'}],
  ['evidence','evidence',{register:'claims.json'}],['literature','literature',{bibliography:'bibliography.json',citations:'citations.json'}],
  ['review','review',{map:'review.json'}],['revision','revision',{contract:'revision.json'}],['reproduce','reproduce',{manifest:'manifest.json'}],
  ['design','design',{spec:'design.json',runs:'runs.json'}],['writing','writing',{packet:'packet.json'}]
];
const plan={version:1,title:'Fictional color-sensor study',files:[...Object.keys(control),...Object.keys(plain)],checks:checks.map(([id,kind,inputs])=>({id,kind,inputs}))};
const clone=d=>JSON.parse(JSON.stringify(d));
function create(root){
  fs.mkdirSync(root);
  for(const [name,value] of Object.entries(control))fs.writeFileSync(path.join(root,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  for(const [name,value] of Object.entries(plain))fs.writeFileSync(path.join(root,name),value,{flag:'wx'});
  fs.writeFileSync(path.join(root,'doctor.json'),JSON.stringify(plan,null,2)+'\n',{flag:'wx'});
}
function change(root,name,fn){const p=path.join(root,name),d=JSON.parse(fs.readFileSync(p,'utf8'));fn(d);fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');}
const faults=[
  {name:'stale-numeric-value',gate:'numbers',status:'findings',apply:r=>change(r,'numbers.json',d=>d.observed[0].value=72.5)},
  {name:'simulated-as-measured',gate:'linked',status:'findings',apply:r=>change(r,'note.json',d=>d[0].origin='simulated')},
  {name:'duplicate-sample-row',gate:'data',status:'findings',apply:r=>fs.appendFileSync(path.join(r,'samples.csv'),'lamp-a,73.125\n')},
  {name:'altered-quote',gate:'evidence',status:'findings',apply:r=>change(r,'claims.json',d=>d.claims[0].sources[0].quote=claim.replace('73.125','37.125'))},
  {name:'unchecked-external-evidence',gate:'evidence',status:'blocked',apply:r=>change(r,'claims.json',d=>d.claims[0].sources=[{url:'https://example.invalid/paper',locator:'unverified external link'}])},
  {name:'unresolved-citation',gate:'literature',status:'findings',apply:r=>change(r,'citations.json',d=>d.push('unregistered-key'))},
  {name:'pending-validation',gate:'review',status:'findings',apply:r=>change(r,'review.json',d=>d.validations[0].status='pending')},
  {name:'protected-number-changed',gate:'revision',status:'findings',apply:r=>change(r,'revision.json',d=>d.after[1].value=75)},
  {name:'artifact-drift',gate:'reproduce',status:'findings',apply:r=>fs.appendFileSync(path.join(r,'run-output.txt'),'changed\n')},
  {name:'duplicate-specimen-id',gate:'design',status:'findings',apply:r=>change(r,'runs.json',d=>d[1].sampleId='lamp-a')},
  {name:'unsupported-claim',gate:'writing',status:'findings',apply:r=>change(r,'packet.json',d=>d.claims[0].status='unverified')},
  {name:'required-input-absent',gate:'numbers',status:'blocked',apply:r=>fs.unlinkSync(path.join(r,'numbers.json'))}
];
module.exports={create,change,faults,plan};
