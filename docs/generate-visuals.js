'use strict';
// Recreate documentation images from only the repository's fabricated test scenario.
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),assert=require('assert');
const root=path.resolve(__dirname,'..'),catalog=require('../skills/research-mode/references/playbooks.json'),pkg=require('../package.json');
const count=fs.readdirSync(path.join(root,'skills')).filter(x=>fs.existsSync(path.join(root,'skills',x,'SKILL.md'))).length;
const total=catalog.workflows.reduce((n,w)=>n+w.steps.length,0);
const check=process.argv[2]==='--check';assert(!process.argv[2]||check,'usage: node docs/generate-visuals.js [--check]');
const out=path.join(__dirname,'assets');if(!check)fs.mkdirSync(out,{recursive:true});
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const T=(x,y,str,sz=20,color='#eaf4fb',weight=500,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" fill="'+color+'" font-weight="'+weight+'" '+extra+'>'+e(str)+'</text>';
const rect=(x,y,w,h,fill,stroke='#28405a',rx=14)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const rule=(x1,y1,x2,y2,color='#3b6077')=>'<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="'+color+'" stroke-width="2" fill="none"/>';
function start(w,h,title,desc){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-labelledby="title desc"><title id="title">'+e(title)+'</title><desc id="desc">'+e(desc)+'</desc><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#09172a"/><stop offset="1" stop-color="#132c43"/></linearGradient><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#2a4a59" stroke-opacity=".22"/></pattern></defs><rect width="'+w+'" height="'+h+'" rx="22" fill="url(#bg)"/><rect width="'+w+'" height="'+h+'" rx="22" fill="url(#grid)"/><g font-family="Inter,Arial,Helvetica,sans-serif">';
}
const end='</g></svg>\n';
function logo(x,y){
 return '<g transform="translate('+x+' '+y+')"><polygon points="0,24 24,0 57,0 81,24 81,57 57,81 24,81 0,57" fill="#123a4c" stroke="#5de6c8" stroke-width="2"/><path d="M18 57V23H40 Q55 23 55 36Q55 49 40 49H30 L55 63 M62 23V57 M62 23H75" fill="none" stroke="#5de6c8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>';
}
function titleSvg(){
 let a=start(1200,630,'ResearchForge toolbox architecture','Research Mode coordinates independent skills across research planning, literature evidence, data analysis, writing quality and reproducibility.');
 a+=logo(40,38)+T(143,60,'RESEARCHFORGE',15,'#5de6c8',800,'letter-spacing="3"')+T(141,110,'Research with evidence.',47,'#f3f8fb',750)+T(41,155,'From question to verified result, without losing the thread.',23,'#b6cfdd',500);
 a+=rect(897,36,262,136,'#142c3e','#36586b',14)+T(920,67,'LOCAL-FIRST  /  CODEX',15,'#69e2ca',700,'letter-spacing="1"')+T(920,108,count+' skills',31,'#e9fcf9',750)+T(920,138,catalog.workflows.length+' playbooks  ·  '+total+' steps',19,'#aac5d6',500);
 a+=T(42,205,'ONE ENTRY POINT',15,'#79a6bd',800,'letter-spacing="2"');
 const cards=[['01  GOAL','Question + boundaries','User acceptance checks'],['02  RESEARCH MODE','Choose a playbook','Route available skills'],['03  VERIFY & RESUME','Evidence + checkpoints','Invalidate affected steps']];
 cards.forEach((c,i)=>{
   const x=42+i*397;
   a+=rect(x,224,322,134,i===1?'#123f46':'#14283e',i===1?'#5de6c8':'#2e4c64')+T(x+20,255,c[0],15,i===1?'#6bf1d4':'#91b5cb',800,'letter-spacing="1"')+T(x+20,293,c[1],25,'#f1f7fa',700)+T(x+20,327,c[2],18,'#acc4d2',500);
   if(i<2){const ax=x+337;a+=rule(ax,289,ax+37,289,'#69e2ca')+'<path d="M'+(ax+32)+' 282l9 7-9 7" fill="none" stroke="#69e2ca" stroke-width="2"/>';}
 });
 a+=T(42,404,'FIVE RESEARCH MODULES',15,'#79a6bd',800,'letter-spacing="2"');
 const mods=[['Planning','Context · filter','Design'],['Evidence','Literature search','Source trace'],['Data & analysis','Data validation','Analysis · figures'],['Writing & QA','Write · check','Review · revision'],['Reproduce','Run manifest','Artifact drift']];
 mods.forEach((m,i)=>{
  const x=42+i*225;a+=rect(x,423,214,133,'#102439','#2d4c61',12)+T(x+14,452,String(i+1).padStart(2,'0'),14,'#72dac7',800)+T(x+14,481,m[0],22,'#e8f4fa',750)+T(x+14,510,m[1],16,'#9fbdcf')+T(x+14,533,m[2],16,'#9fbdcf');
 });
 a+=rule(42,582,1158,582,'#284b60')+T(42,608,'Offline commands · independent skills · explicit evidence · no automatic publication',17,'#9bb9cc',500)+T(1158,607,'v'+pkg.version,16,'#63d7c4',700,'text-anchor="end"');
 return a+end;
}
function demoSvg(d,run){
 const read=n=>JSON.parse(fs.readFileSync(path.join(d,n),'utf8'));
 const before=read('resume-report.json'),after=read('completion.json'),stale=read('invalidation.json'),diff=read('stale-value.json').results[0],corrected=read('comparison-pass.json').results[0],disp=read('disposition.json');
 assert(before.verifiedSteps.length===2&&before.ready[0].id==='check'&&after.complete&&disp.alternateConversion.status==='unverified'&&disp.originalsUnchanged&&diff.status==='mismatch'&&corrected.status==='match','unexpected demo outcome');
 let a=start(1200,670,'ResearchForge actual synthetic interruption-recovery demo','Two recorded verified steps resume without repeating them; an incorrect value 29 is detected and corrected to 30 while the unverified conversion note stays unresolved.');
 a+=T(42,48,'RESEARCH MODE  /  SYNTHETIC DEMO',15,'#69e2ca',800,'letter-spacing="2"')+T(42,98,'Pick up where research stopped.',41,'#f3f8fb',750)+T(42,132,'Actual results from the local CLI case (not an AI performance benchmark).',21,'#b6cfdd');
 a+=T(42,175,'CHECKPOINT BEFORE RESUMING',15,'#92b5c8',800,'letter-spacing="2"');
 before.steps.forEach((st,i)=>{
    const x=42+i*281,status=st.status,accent=status==='verified'?'#67dcb9':status==='ready'?'#90daff':'#a6b9ca';
    a+=rect(x,191,266,108,status==='ready'?'#164052':'#14283e',status==='ready'?'#90daff':'#35536a',12)+T(x+14,219,st.id.toUpperCase(),14,accent,800,'letter-spacing="1"')+T(x+14,253,st.skill,19,'#f1f6fa',650)+T(x+14,279,status.toUpperCase(),15,accent,800);
 });
 const panel=(x,head,val,unit,detail,accent)=>rect(x,350,350,157,'#11283b','#33566c',13)+T(x+18,379,head,15,accent,800,'letter-spacing="1"')+T(x+18,435,val,54,accent,750)+T(x+112,435,unit,20,'#b4c9d9',500)+T(x+18,477,detail,18,'#d3e3ec',600);
 a+=T(42,331,'EVIDENCE-BASED CORRECTION',15,'#92b5c8',800,'letter-spacing="2"');
 a+=panel(42,'STALE REPORT',String(diff.actual),diff.unit,'Detected mismatch','#ffbd78');
 a+=panel(425,'CANONICAL EXPORT',String(diff.expected),diff.unit,'Latest source selected','#a1d5f4');
 a+=panel(808,'CORRECTED DRAFT',String(corrected.actual),corrected.unit,'Verified value match','#69e1bf');
 a+=rect(42,525,1116,91,'#123148','#355771',14);
 a+=T(62,555,'PRESERVED',14,'#67dcb9',800,'letter-spacing="1"')+T(62,587,'Originals unchanged · conversion still unverified',20,'#e9f5fa',650);
 a+=T(630,555,'RESUME RESULT',14,'#90daff',800,'letter-spacing="1"')+T(630,587,after.verifiedSteps.length+'/'+after.steps.length+' steps recorded · '+stale.stale.length+' invalidated if baseline changes',20,'#e9f5fa',650);
 a+=T(42,648,run.passed+' demo checks completed  ·  All values are fabricated  ·  No user research data',17,'#a5c0cf',500);
 return a+end;
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rf-visual-')),demo=path.join(tmp,'run');
try{
 const r=cp.spawnSync(process.execPath,[path.join(root,'examples','mode','demo.js'),demo],{encoding:'utf8',maxBuffer:8*1024*1024});
 assert.strictEqual(r.status,0,r.stderr);const run=JSON.parse(r.stdout);
 const files={'researchforge.svg':titleSvg(),'mode-demo.svg':demoSvg(demo,run)};
 for(const [name,data] of Object.entries(files)){const p=path.join(out,name);if(check)assert.strictEqual(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'),data,'stale documentation image '+name);else fs.writeFileSync(p,data);}
 console.log((check?'Verified':'Generated')+' 2 SVG diagrams from current metadata and '+run.passed+' synthetic demo steps.');
}finally{
 // Remove only the fresh directory created above, never user research files.
 function clean(p){for(const f of fs.readdirSync(p)){const q=path.join(p,f);if(fs.lstatSync(q).isDirectory())clean(q);else fs.unlinkSync(q);}fs.rmdirSync(p);}
 clean(tmp);
}
