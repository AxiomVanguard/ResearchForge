'use strict';
// The visual is derived from actual local synthetic checks, never marketing estimates.
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
const {demo}=require('../examples/doctor/demo');
const base=fs.mkdtempSync(path.join(os.tmpdir(),'rf-doctor-svg-')),out=path.join(base,'demo');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const text=(x,y,s,size=22,color='#edf5fa',weight=500)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'">'+esc(s)+'</text>';
const box=(x,y,w,h,color,stroke)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="16" fill="'+color+'" stroke="'+stroke+'"/>';
try{
 const d=demo(out);assert(d.clean.passed===10&&d.faulty.findings===4);
 const clean=JSON.parse(fs.readFileSync(path.join(out,'clean-report.json'),'utf8')),faulty=JSON.parse(fs.readFileSync(path.join(out,'faulty-report.json'),'utf8'));
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="Research Doctor synthetic results"><rect width="1200" height="630" rx="22" fill="#0b1729"/><g font-family="Arial,Helvetica,sans-serif">';
 svg+=text(46,52,'RESEARCHFORGE  /  RESEARCH DOCTOR',16,'#5de6c8',800)+text(46,110,'One report. Ten research gates.',43,'#f1f7fa',750)+text(46,147,'Actual synthetic run · no model performance claim',20,'#9db9cf');
 const columns=[{x:45,r:clean,label:'CLEAN BASELINE',stroke:'#4baf97'},{x:615,r:faulty,label:'FOUR PLANTED FAULTS',stroke:'#cba44c'}];
 for(const col of columns){const x=col.x,r=col.r;svg+=box(x,181,540,386,'#132b3d',col.stroke)+text(x+22,214,col.label,16,col.stroke,800)+text(x+22,258,r.summary.passed+' passed  /  '+r.summary.findings+' findings',28,'#eef7fb',750);
 r.checks.forEach((item,i)=>{const xx=x+22+(i%2)*253,yy=281+Math.floor(i/2)*47;const good=item.status==='passed';svg+=box(xx,yy,244,38,good?'#173c42':'#483b29',good?'#337e72':'#b78d43')+text(xx+12,yy+25,item.id+'  •  '+item.status,15,good?'#9befd7':'#f8d28a',650);});
 }
 svg+=text(45,602,'Read-only approved inputs · exact gates · blocked prerequisites · no automatic publication',17,'#9db9cf')+'</g></svg>\n';
 const target=path.join(__dirname,'assets','doctor.svg');
 if(process.argv[2]==='--check'){assert.strictEqual(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n'),svg,'doctor SVG stale');console.log('Verified doctor diagram from real synthetic run.');}
 else {assert(!process.argv[2],'usage: generate-doctor.js [--check]');fs.writeFileSync(target,svg);console.log('Generated doctor diagram.');}
}finally{
 // Only the synthetic directories and files created in this fresh temporary root.
 if(fs.existsSync(out)){for(const name of fs.readdirSync(out)){const p=path.join(out,name);if(fs.statSync(p).isDirectory()){for(const f of fs.readdirSync(p))fs.unlinkSync(path.join(p,f));fs.rmdirSync(p);}else fs.unlinkSync(p);}fs.rmdirSync(out);}fs.rmdirSync(base);
}
