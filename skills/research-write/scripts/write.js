'use strict';
const fs=require('fs');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
function index(xs,what){
  assert(Array.isArray(xs),what+' must be an array');const m=new Map();
  for(const x of xs){assert(obj(x)&&str(x.id)&&!m.has(x.id),'invalid/duplicate '+what+' id');m.set(x.id,x);}return m;
}
function packet(d){
  assert(obj(d)&&str(d.goal)&&str(d.audience),'goal and audience required');
  const sections=index(d.sections,'sections'),claims=index(d.claims,'claims');assert(sections.size&&claims.size,'sections and claims required');
  const findings=[],assigned=new Set(),result=[];
  for(const c of claims.values()){
    assert(str(c.statement)&&['observed','derived','literature','assumption','unknown','contradicted'].includes(c.type)&&['supported','conditional','unverified','contradicted'].includes(c.status),'invalid claim type/status '+c.id);
    assert(Array.isArray(c.sources)&&c.sources.every(s=>obj(s)&&str(s.locator)&&str(s.role)),'sources need locators and roles');
    assert(c.qualifier===undefined||str(c.qualifier),'invalid qualifier');
    if(['supported','conditional'].includes(c.status)&&!c.sources.length)findings.push({id:c.id,issue:'no-source'});
    if(c.status==='conditional'&&!str(c.qualifier))findings.push({id:c.id,issue:'missing-qualifier'});
    if(['assumption','unknown','contradicted'].includes(c.type)&&c.status==='supported')findings.push({id:c.id,issue:'assumption-or-unknown-treated-as-supported'});
    if(c.type==='contradicted'&&c.status!=='contradicted')findings.push({id:c.id,issue:'contradicted-claim-not-marked'});
  }
  for(const s of sections.values()){
    assert(str(s.heading)&&str(s.purpose)&&Array.isArray(s.claimIds)&&s.claimIds.every(str)&&new Set(s.claimIds).size===s.claimIds.length,'invalid section '+s.id);
    const items=[];
    for(const id of s.claimIds){
      if(!claims.has(id)){findings.push({section:s.id,id,issue:'unknown-claim'});continue;}
      assigned.add(id);const c=claims.get(id);
      const problem=findings.some(f=>f.id===id);
      const allowed=!problem&&['supported','conditional'].includes(c.status)&&!['assumption','unknown','contradicted'].includes(c.type);
      items.push({id,statement:c.statement,type:c.type,status:c.status,sources:c.sources,qualifier:c.qualifier??null,disposition:allowed?'draft-with-evidence':c.type==='assumption'&&c.status==='conditional'&&!problem?'state-as-assumption':'hold-for-verification'});
    }
    if(!items.length)findings.push({section:s.id,issue:'no-mapped-claims'});
    result.push({id:s.id,heading:s.heading,purpose:s.purpose,claims:items});
  }
  for(const id of claims.keys())if(!assigned.has(id))findings.push({id,issue:'unplaced-claim'});
  const held=result.flatMap(s=>s.claims.filter(c=>c.disposition==='hold-for-verification').map(c=>({section:s.id,id:c.id})));
  return {goal:d.goal,audience:d.audience,ready:findings.length===0&&held.length===0,sourceContentVerified:false,sections:result,findings,held};
}
try{
  const [op,file,...extra]=process.argv.slice(2);assert(op==='packet'&&file&&!extra.length,'usage: write packet CLAIM_PACKET');
  const r=packet(read(file));console.log(JSON.stringify(r,null,2));process.exitCode=r.ready?0:1;
}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
