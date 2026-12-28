'use strict';
const fs=require('fs');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0;
const finite=(x,msg)=>{assert(Number.isFinite(x),msg);return x;};
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const out=x=>console.log(JSON.stringify(x,null,2));
function rowsOf(d){const rows=Array.isArray(d)?d:d?.rows;assert(Array.isArray(rows)&&rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r)),'data requires an array of row objects');return rows;}
function summary(data,field,group){
  const rows=rowsOf(data),groups=new Map();
  for(const r of rows){
    assert(Object.prototype.hasOwnProperty.call(r,field),'missing field: '+field);
    const key=group===undefined?'all':Object.prototype.hasOwnProperty.call(r,group)?r[group]:undefined;
    assert(key!==undefined&&(key===null||['string','number','boolean'].includes(typeof key)),'missing/invalid group: '+group);
    if(!groups.has(key))groups.set(key,{group:key,count:0,missing:0,mean:0,m2:0,min:null,max:null});
    const g=groups.get(key),x=r[field];
    if(x===null){g.missing++;continue;}
    finite(x,'non-numeric data: '+field);g.count++;
    const delta=finite(x-g.mean,'numeric overflow');
    g.mean=finite(g.mean+delta/g.count,'numeric overflow');
    g.m2=finite(g.m2+delta*(x-g.mean),'numeric overflow');
    g.min=g.min===null?x:Math.min(g.min,x);g.max=g.max===null?x:Math.max(g.max,x);
  }
  if(!groups.size&&group===undefined)groups.set('all',{group:'all',count:0,missing:0,mean:0,m2:0,min:null,max:null});
  return {field,groupField:group??null,sourceRecords:rows.length,groups:[...groups.values()].map(({m2,...g})=>({...g,mean:g.count?g.mean:null,sampleSD:g.count>1?Math.sqrt(Math.max(0,m2/(g.count-1))):null}))};
}
function sensitivity(d){
  assert(d&&d.baseline&&Array.isArray(d.cases)&&d.cases.length,'baseline and cases required');
  const b=d.baseline,p=b.parameters,base=finite(b.response,'baseline response must be finite');
  assert(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length&&Object.values(p).every(Number.isFinite),'baseline parameters must be finite numbers');
  assert(str(d.responseUnit),'responseUnit is required');
  const names=new Set(Object.keys(p)),ids=new Set(),results=[];
  for(const c of d.cases){
    assert(c&&str(c.id)&&!ids.has(c.id),'missing or duplicate case ID');ids.add(c.id);
    assert(c.parameters&&typeof c.parameters==='object'&&!Array.isArray(c.parameters)&&Object.keys(c.parameters).length===names.size&&Object.keys(c.parameters).every(k=>names.has(k)),'parameter set differs: '+c.id);
    assert(Object.values(c.parameters).every(Number.isFinite),'non-finite parameter: '+c.id);
    const changed=[...names].filter(k=>c.parameters[k]!==p[k]);
    assert(changed.length===1,'not a one-at-a-time perturbation: '+c.id);
    const parameter=changed[0],deltaX=finite(c.parameters[parameter]-p[parameter],'parameter delta overflow'),deltaY=finite(finite(c.response,'response must be finite')-base,'response delta overflow');
    results.push({id:c.id,parameter,baselineValue:p[parameter],caseValue:c.parameters[parameter],deltaX,deltaY,localSlope:finite(deltaY/deltaX,'slope overflow'),responsePercent:base===0?null:finite(100*(deltaY/base),'relative response overflow'),parameterPercent:p[parameter]===0?null:finite(100*(deltaX/p[parameter]),'relative parameter overflow'),normalizedSensitivity:base===0||p[parameter]===0?null:finite((deltaY/base)/(deltaX/p[parameter]),'normalized sensitivity overflow')});
  }
  return {method:'one-at-a-time finite difference',responseUnit:d.responseUnit,baselineResponse:base,results};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function plot(data,xfield,yfield,xlabel,ylabel){
  const rows=rowsOf(data);
  assert(str(xlabel)&&str(ylabel),'axis labels (include units where applicable) required');
  const points=rows.map(r=>[finite(r[xfield],'invalid x: '+xfield),finite(r[yfield],'invalid y: '+yfield)]);
  assert(points.length>0&&points.length<=10000,'plot requires 1–10000 complete points');
  const domain=i=>{let lo=Infinity,hi=-Infinity;for(const p of points){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);}
    if(lo===hi){const pad=Math.max(1,Math.abs(lo)*0.05);lo-=pad;hi+=pad;}const range=finite(hi-lo,'axis range overflow');assert(range>0,'axis range is zero');return [lo,hi,range];};
  const [xmin,xmax,xrange]=domain(0),[ymin,ymax,yrange]=domain(1),left=92,top=28,w=580,h=360;
  const px=x=>left+w*((x-xmin)/xrange),py=y=>top+h*(1-(y-ymin)/yrange);
  const n=x=>Number(x.toPrecision(5)).toString();
  const marks=[];
  for(let i=0;i<=5;i++){
    const a=xmin+xrange*(i/5),b=ymin+yrange*(i/5),xx=px(a),yy=py(b);
    marks.push(`<path d="M ${xx} ${top} V ${top+h} M ${left} ${yy} H ${left+w}" stroke="#e4e7eb"/><text x="${xx}" y="${top+h+22}" text-anchor="middle">${n(a)}</text><text x="${left-9}" y="${yy+4}" text-anchor="end">${n(b)}</text>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="464" viewBox="0 0 720 464" role="img"><title>${esc(ylabel)} versus ${esc(xlabel)}</title><rect width="720" height="464" fill="white"/><g font-family="Arial,sans-serif" font-size="12" fill="#162a3b">${marks.join('')}<path d="M ${left} ${top} V ${top+h} H ${left+w}" fill="none" stroke="#162a3b"/>${points.map(([x,y])=>`<circle cx="${px(x)}" cy="${py(y)}" r="3.5" fill="#176a9c" fill-opacity="0.75"/>`).join('')}<text x="${left+w/2}" y="448" text-anchor="middle" font-size="14">${esc(xlabel)}</text><text transform="translate(22 ${top+h/2}) rotate(-90)" text-anchor="middle" font-size="14">${esc(ylabel)}</text></g></svg>`;
}
try{
  const [op,file,...args]=process.argv.slice(2);
  assert(file,'usage: analysis summary DATA FIELD [GROUP] | sensitivity SPEC | plot DATA X Y XLABEL YLABEL');
  const data=read(file);
  if(op==='summary'){assert(args.length===1||args.length===2,'summary takes FIELD [GROUP]');out(summary(data,...args));}
  else if(op==='sensitivity'){assert(args.length===0,'sensitivity takes one SPEC');out(sensitivity(data));}
  else if(op==='plot'){assert(args.length===4,'plot takes DATA X Y XLABEL YLABEL');console.log(plot(data,...args));}
  else throw Error('unknown operation');
}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
