// 🤖 This file was created with AI. Harness: Claude Code. Session Id: session_01LCLeLmQDibPaP4R8wxnYgr. Supervising engineer: blacksheep-bot.
// Humans: add your notes here
//
// The renderer of the approved layout prototype ("Conversation graph layout, iteration 4",
// https://claude.ai/artifact/95A4zMCDMCwtieyPb9hRJ4, kept whole in project-md/canonical/layout/index.html),
// copied verbatim with its scenarios, minus the page controls. layout.test.ts checks that src/domain/layout/layout.ts draws
// every scenario exactly as this does. Do not edit it except to follow a new approved version.
const T5='A-B A-C C-D D-E', T3='A-B A-C C-D D-E D-F D-G';
const SC=[{id:'1'},{id:'2',s:[{id:'1'},{id:'2'}]},{id:'3'}];
const S=(id,title,edges,o={})=>Object.assign({id,title,edges},o);
const GROUPS=[
 ['1',[
  S('1a','Base case',T5,{focus:'E'}),
  S('1b','B taller than C',T5,{focus:'E',h:{B:6}}),
  S('1c','C taller than B',T5,{focus:'E',h:{C:6}}),
  S('1d','B taller than C, D and E combined',T5,{focus:'E',h:{B:16,C:2,D:2,E:2}}),
  S('1e','B is dead',T5,{focus:'E',st:{B:'d'}}),
  S('1f','B is collapsed but alive',T5,{focus:'E',st:{B:'c'}})]],
 ['2',[S('2a','C is collapsed',T5,{focus:'B',st:{C:'c'}})]],
 ['3',[
  S('3a','Base case',T3,{focus:'F'}),
  S('3b','D collapsed and focused',T3,{focus:'D',st:{D:'c'}}),
  S('3c','B and G are staged',T3,{focus:'F',stg:['B','G']}),
  S('3d','D has six children','A-B A-C C-D D-E D-F D-G D-H D-I D-J',{focus:'F'})]],
 ['4',[
  S('4a','A leaf is stayed',T5,{focus:'E',stay:'E'}),
  S('4b','A node with children is stayed',T5,{focus:'D',stay:'D'})]],
 ['5',[
  S('5a','A node with sections',T5,{focus:'E',secs:{C:SC}}),
  S('5b','A sibling with sections',T5,{focus:'E',secs:{C:SC,B:[{id:'1'},{id:'2'}]},h:{'B.1':6,'B.2':6}}),
  S('5c','Revising a section in place',T5,{focus:'C.2',secs:{C:SC}}),
  S('5d','Stayed on a sub-section',T5,{focus:'C.2.1',stay:'C.2.1',secs:{C:SC}}),
  S('5e','Deleting sections',T5,{focus:'E',secs:{C:SC},st:{'C.1':'x','C.2.2':'x'}}),
  S('5f','Deleting a section with sub-sections',T5,{focus:'E',secs:{C:SC},st:{'C.2':'x','C.2.1':'x','C.2.2':'x'}}),
  S('5g','Dead and collapsed sections',T5,{focus:'E',secs:{C:SC},st:{'C.1':'d','C.2':'c'}}),
  S('5i','Uneven section heights',T5,{focus:'E',secs:{C:SC},h:{'C.1':8}})]],
 ['6',[
  S('6a','Deleting a node mid-chain','A-B A-C C-E C~D',{focus:'E'}),
  S('6b','Deleting a range','A-B A-E A~C C~D',{focus:'E'})]],
 ['7',[
  S('7a','Two deep branches','A-B B-F F-G G-H A-C C-D D-E',{focus:'E'}),
  S('7b','A long chain','A-B A-C C-D D-E E-F F-G G-H H-I I-J J-K K-L L-M',{focus:'M'}),
  S('7c','A wide fan-out at the root','A-B A-C A-G A-H A-I A-J C-D D-E',{focus:'E'}),
  S('7c-2','Wide fan-out, three dead','A-B A-C A-G A-H A-I A-J C-D D-E',{focus:'E',st:{B:'d',H:'d',J:'d'}}),
  S('7d','Many dead siblings','A-B A-C C-D D-E D-F D-G D-H D-I D-J',{focus:'F',st:{E:'d',G:'d',H:'d',I:'d'}}),
  S('7e','Small branches at many levels','A-B A-C B-D B-E C-F C-G C-H D-I D-J F-K F-L G-M G-N K-O K-P M-Q M-R Q-S Q-T',{focus:'S'})]],
 ['8',[
  S('8a','The focus jumps to another branch','A-B A-C C-D D-E B-F',{focus:'F',prev:'E'}),
  S('8b','A revision makes an ancestor taller',T5,{focus:'C',h:{C:10}})]],
 ['9',[
  S('9a','A staged node hidden by a collapse',T3,{focus:'D',st:{D:'c'},stg:['G']}),
  S('9a-2','Focus on a staged node hidden by a fold',T3,{focus:'G',st:{D:'c'},stg:['G']}),
  S('9b','Collapsing a stayed node',T5,{stay:'D',prev:'D',st:{D:'c'}}),
  S('9c','A dead end above the focus',T5,{prev:'E',st:{D:'d'}})]]
];
export const ALL=GROUPS.flatMap(g=>g[1]);
export function load(sc){
  const par={},order=[],ghost=new Set();let root=null;
  for(const tok of sc.edges.split(' ')){
    const g=tok.includes('~'),[f,t]=tok.split(g?'~':'-');
    if(!root)root=f; if(!order.includes(f))order.push(f);
    par[t]=f;order.push(t);if(g)ghost.add(t);
  }
  return {sc,root,par,order,ghost,secs:JSON.parse(JSON.stringify(sc.secs||{})),st:Object.assign({},sc.st),h:Object.assign({},sc.h),
    stg:[...(sc.stg||[])],stay:sc.stay||null,focus:sc.focus||null,prev:sc.prev||null};
}
const isSec=id=>id.includes('.');
const up=(s,id)=>isSec(id)?id.slice(0,id.lastIndexOf('.')):s.par[id];
const kids=(s,id)=>s.order.filter(n=>s.par[n]===id);
const folded=(s,id)=>s.st[id]==='c'||s.st[id]==='d';
function pathSet(s){const p=new Set();for(let x=s.focus;x;x=up(s,x))p.add(x);return p}
function desc(s,id){const out=[];const walk=n=>kids(s,n).forEach(k=>{out.push(k);walk(k)});walk(id);return out}
function allSecIds(s){const out=[];for(const n in s.secs){const w=(full,arr)=>arr.forEach(c=>{const id=full+'.'+c.id;out.push(id);if(c.s)w(id,c.s)});w(n,s.secs[n])}return out}
const K={ink:'#14161a',mut:'#5b6168',line:'#9aa3a8',teal:'#0b5d63',tint:'#dcecec',stay:'#9ccfd1',amb:'#a15c00',ambbg:'#f8ecd9',dead:'#eceeef',red:'#b3261e',redbg:'#fdecea',bar:'#d6dadd',white:'#ffffff'};
const FONT='font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Inter,system-ui,sans-serif;';
const pill=(t,bg,fg)=>`<span style="display:inline-block;padding:0 6px;border-radius:9px;background:${bg};color:${fg};font-size:11px;font-weight:600;line-height:18px;white-space:nowrap">${t}</span>`;
const WID=[92,78,86,64,88,72,81,69];
const bars=(n,off=0)=>Array.from({length:n},(_,i)=>`<div style="height:6px;border-radius:3px;background:${K.bar};margin-top:6px;width:${WID[(i+off)%WID.length]}%"></div>`).join('');
function badges(s,id,P){
  let b='';
  if(s.focus===id)b+=pill('* focus',K.teal,K.white);
  if(s.stay===id)b+=pill('= stayed',K.teal,K.white);
  if(s.stg.includes(id))b+=pill('◆ staged',K.amb,K.white);
  if(s.prev===id&&s.focus!==id)b+=pill('was *',K.white,K.teal).replace('background:#ffffff','background:#ffffff;border:1px dashed '+K.teal);
  return b;
}
function hiddenNote(s,id){
  const d=desc(s,id);const n=d.length;let t=n?`${n} hidden`:'';
  const onStage=d.filter(x=>s.stg.includes(x));
  if(onStage.length)t+=(t?' · ':'')+onStage.join(', ')+' on stage';
  if(s.focus&&d.includes(s.focus))t+=' · focus on stage';
  if(!s.focus&&s.prev&&d.includes(s.prev))t+=` · focus was on ${s.prev}`;
  return t;
}
function secBox(s,full,o,P){
  const k=s.st[full]||'',f=s.focus===full,on=P.has(full),stg=s.stg.includes(full),stay=s.stay===full;
  const head=`<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600;font-size:12px">`;
  if(k==='x')return `<div style="margin-top:6px;border:1px dashed ${K.red};border-radius:4px;padding:3px 8px;color:${K.red};background:${K.redbg};font-size:12px">− ${full} · deleted</div>`;
  if(k==='d')return `<div style="margin-top:6px;border:1px dashed ${K.line};border-radius:4px;padding:3px 8px;color:${K.mut};background:${K.dead};font-size:12px">✕ ${full} · dead end</div>`;
  const border=f||stay?`3px solid ${K.teal}`:stg?`2px solid ${K.amb}`:on?`1.5px solid ${K.teal}`:`1px solid ${K.line}`;
  const bg=stay?K.stay:f?K.tint:stg?K.ambbg:K.white;
  if(k==='c'){const n=allSecIds(s).filter(x=>x.startsWith(full+'.')).length;
    return `<div style="margin-top:6px;border:${border};border-style:${f?'solid':'dashed'};border-radius:4px;padding:3px 8px;background:${bg};font-size:12px">${head}<span>▸ ${full}</span>${badges(s,full,P)}<span style="font-weight:400;color:${K.mut}">${n} hidden</span></div></div>`}
  const inner=(o.s||[]).map(c=>secBox(s,full+'.'+c.id,c,P)).join('');
  return `<div style="margin-top:6px;border:${border};border-radius:4px;padding:4px 8px 6px;background:${bg}">${head}<span>${full}</span>${badges(s,full,P)}</div>${inner||bars(s.h[full]||1,full.length)}</div>`;
}
function card(s,id,P){
  const k=s.st[id]||'',f=s.focus===id,on=P.has(id),stg=s.stg.includes(id),stay=s.stay===id,prev=s.prev===id&&!f;
  const base=`box-sizing:border-box;width:100%;margin:0 auto;border-radius:6px;color:${K.ink};${FONT}font-size:13px;line-height:1.35;`;
  const head=`<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600">`;
  if(s.ghost.has(id))return `<div style="${base}border:1.5px dashed ${K.red};background:${K.redbg};color:${K.red};padding:3px 8px">− ${id} · deleted</div>`;
  if(stg)return `<div style="${base}border:2px dashed ${K.amb};background:${K.ambbg};padding:3px 8px">${head}<span>⤓ ${id}</span>${f?pill('* focus',K.teal,K.white):''}<span style="font-weight:400;color:${K.mut}">on stage, below</span></div></div>`;
  if(k==='d')return `<div style="${base}border:1.5px dashed ${K.line};background:${K.dead};color:${K.mut};padding:3px 5px;white-space:nowrap;overflow:hidden;text-overflow:clip" title="${id} · dead end">${id}&nbsp;✕ <span style="font-size:11px">dead end</span>${(()=>{const t=hiddenNote(s,id);return t?`<div style="font-size:11px;white-space:normal">${t}</div>`:''})()}</div>`;
  if(k==='c'){const t=hiddenNote(s,id);
    const border=f||stay?`3px solid ${K.teal}`:prev?`2px dashed ${K.teal}`:on?`1.5px dashed ${K.teal}`:`1.5px dashed ${K.ink}`;
    return `<div style="${base}border:${border};background:${stay?K.stay:on?K.tint:K.white};padding:4px 8px">${head}<span>▸ ${id}</span>${badges(s,id,P)}</div>${t?`<div style="font-size:11px;color:${K.mut}">${t}</div>`:''}</div>`}
  const border=f||stay?`3px solid ${K.teal}`:prev?`2px dashed ${K.teal}`:on?`1.5px solid ${K.teal}`:`1.5px solid ${K.ink}`;
  const bg=stay?K.stay:on?K.tint:K.white;
  const secs=s.secs[id];
  const body=secs?secs.map(c=>secBox(s,id+'.'+c.id,c,P)).join(''):bars(s.h[id]||2,id.charCodeAt(0));
  return `<div style="${base}border:${border};background:${bg};padding:6px 8px 8px">${head}<span>${id}</span>${badges(s,id,P)}</div>${body}</div>`;
}
const BPS=[900,1200];
export const CFG={act:[8,6,5],sib:[1,1,1]};
const P3=f=>[0,1,2].map(f);
const same=v=>v.every(x=>x===v[0]);
const PROP={gc:'grid-column',gr:'grid-row',dp:'display',ml:'margin-left',w:'width',gt:'grid-template-columns',mw:'max-width',bl:'border-left',pl:'padding-left',pt:'padding-top',bt:'border-top',br:'border-right',pr:'padding-right',bg:'background'};
function R(o){const c=[];let sty='';for(const k in o){const v=o[k];if(same(v))sty+=`${PROP[k]}:${v[0]};`;else{c.push('cg-'+k);sty+=v.map((x,i)=>`--${k}${i}:${x};`).join('')}}return [c.length?` class="${c.join(' ')}"`:'',sty]}
const CSS=['',`@media (min-width:${BPS[0]}px){`,`@media (min-width:${BPS[1]}px){`].map((p,i)=>p+Object.entries(PROP).map(([k,css])=>`.cg-${k}{${css}:var(--${k}${i})}`).join('')+(p?'}':'')).join('');
const vkids=(s,id)=>folded(s,id)||s.ghost.has(id)?[]:kids(s,id);
function weight(s,id){if(s.ghost.has(id))return .6;if(s.st[id]==='d')return .6;const k=vkids(s,id);return k.length?k.reduce((a,c)=>a+weight(s,c),0):1}
function spansN(ws,n){
  const W=ws.reduce((a,b)=>a+b,0),raw=ws.map(w=>n*w/W);
  const sp=raw.map(r=>Math.max(1,Math.floor(r)));let left=n-sp.reduce((a,b)=>a+b,0);
  const ord=raw.map((r,i)=>[r-Math.floor(r),i]).sort((a,b)=>b[0]-a[0]);
  for(let j=0;left>0;j++,left--)sp[ord[j%ord.length][1]]++;
  while(left<0){const i=sp.indexOf(Math.max(...sp));sp[i]--;left++}
  return sp;
}
const starts=sp=>{let x=1;return sp.map(n=>{const v=x;x+=n;return v})};
const G12='display:grid;grid-template-columns:repeat(12,minmax(0,1fr));';
const SUB='display:grid;grid-template-columns:subgrid;';
const r3=x=>Math.round(x*1000)/1000;
const fr=f=>{f=r3(Math.min(.999,Math.max(.001,f)));return `${f}fr ${r3(1-f)}fr`};
const LINE=`1.5px solid ${K.line}`,TEAL=`3px solid ${K.teal}`;
const isDead=(s,k)=>s.st[k]==='d'||s.ghost.has(k);
function offBlock(s,id,P,W){
  const ks=vkids(s,id);
  const top=`<div style="grid-column:1/-1;grid-row:1;padding:0 3px">${card(s,id,P)}</div>`;
  if(!ks.length)return top;
  const tight=W.map(w=>w<2),nd=desc(s,id).length;
  const [nc,ns]=R({dp:P3(b=>tight[b]?'block':'none')});
  const note=`<div${nc} style="${ns}grid-column:1/-1;grid-row:2;padding:2px 6px 0;font-size:11px;line-height:1.25;color:${K.mut};${FONT}">· ${nd} below</div>`;
  const side=W.map(w=>ks.length<=w);
  const sp=W.map((w,b)=>side[b]?spansN(ks.map(k=>weight(s,k)),w):null);
  const st=sp.map(a=>a&&starts(a));
  const [sc,ss]=R({gt:P3(b=>side[b]?'1fr 1fr':'10px 1fr'),dp:P3(b=>tight[b]?'none':'grid')});
  const stub=`<div${sc} style="${ss}grid-column:1/-1;grid-row:2;height:10px"><div style="border-right:${LINE}"></div><div></div></div>`;
  const cells=ks.map((k,i)=>{
    const cw=P3(b=>side[b]?sp[b][i]:W[b]);
    const [gc,gs]=R({gc:P3(b=>side[b]?`${st[b][i]}/${st[b][i]+sp[b][i]}`:'1/-1'),gr:P3(b=>String(side[b]?3:3+i)),
      dp:P3(b=>tight[b]?'none':'grid'),ml:P3(b=>side[b]?'0':'10px'),bl:P3(b=>side[b]?'0':LINE),pl:P3(b=>side[b]?'0':'8px'),pt:P3(b=>side[b]||!i?'0':'8px'),bg:P3(b=>side[b]?'none':tick('l',i))});
    const [dc,ds]=R({dp:P3(b=>side[b]?'grid':'none')});
    const drop=s.ghost.has(k)?`1.5px dashed ${K.red}`:LINE;
    const conn=`<div${dc} style="${ds}grid-column:1/-1;grid-template-columns:1fr 1fr;height:12px"><div style="border-top:${i>0?LINE:'0'};border-right:${drop}"></div><div style="border-top:${i<ks.length-1?LINE:'0'}"></div></div>`;
    return `<div${gc} style="${gs}grid-template-columns:subgrid;align-self:start;align-content:start">${conn}<div style="grid-column:1/-1;${SUB}">${offBlock(s,k,P,cw)}</div></div>`;
  }).join('');
  return top+note+stub+cells;
}
const laneSide=(list,W)=>W.map((w,b)=>list.length*CFG.sib[b]<=w);
const tick=(edge,i)=>`linear-gradient(${K.line},${K.line}) no-repeat ${edge==='l'?'0':'100%'} ${i?30:22}px / 8px 1.5px`;
function laneBlock(s,list,P,W,edge,before,after){
  const side=laneSide(list,W);
  const sp=W.map((w,b)=>side[b]?spansN(list.map(k=>weight(s,k)),w):null);
  const st=sp.map(a=>a&&starts(a));
  const bd=edge==='l'?'bl':'br',pd=edge==='l'?'pl':'pr';
  return list.map((k,i)=>{
    const cw=P3(b=>side[b]?sp[b][i]:W[b]);
    const [gc,gs]=R({gc:P3(b=>side[b]?`${st[b][i]}/${st[b][i]+sp[b][i]}`:'1/-1'),gr:P3(b=>String(side[b]?1:1+i)),pt:P3(b=>side[b]||!i?'0':'8px'),
      [bd]:P3(b=>side[b]?'0':LINE),[pd]:P3(b=>side[b]?'0':'8px'),bg:P3(b=>side[b]?'none':tick(edge,i))});
    const [dc,ds]=R({dp:P3(b=>side[b]?'grid':'none')});
    const [lc,ls]=R({bt:P3(b=>i>0||before[b]?LINE:'0')}),[rc,rs]=R({bt:P3(b=>i<list.length-1||after[b]?LINE:'0')});
    const conn=`<div${dc} style="${ds}grid-column:1/-1;grid-template-columns:1fr 1fr;height:12px"><div${lc} style="${ls}border-right:${isDead(s,k)&&s.ghost.has(k)?`1.5px dashed ${K.red}`:LINE}"></div><div${rc} style="${rs}"></div></div>`;
    return `<div${gc} style="${gs}${SUB}align-self:start;align-content:start">${conn}<div style="grid-column:1/-1;${SUB}">${offBlock(s,k,P,cw)}</div></div>`;
  }).join('');
}
function chip(s,k){
  const d=isDead(s,k),n=desc(s,k).length;
  return `<span style="display:inline-block;border:1px ${d?'dashed':'solid'} ${K.line};border-radius:4px;padding:0 5px;background:${d?K.dead:K.white};color:${d?K.mut:K.ink};white-space:nowrap">${k}${d?' ✕':''}${n?` · ${n} below`:''}</span>`;
}
function tree(s,P){
  // the active chain: root down to the deepest visible node on the focus's branch
  const chain=[s.root];
  for(;;){const a=vkids(s,chain[chain.length-1]).find(k=>P.has(k));if(!a)break;chain.push(a)}
  const k=chain.length-1;
  const lv=chain.slice(0,k).map((n,i)=>{const ks=vkids(s,n),ai=ks.indexOf(chain[i+1]);
    // the spine always sits at the left: every living sibling goes in the right lane, in its original order
    return {lk:[],rk:ks.filter((x,j)=>j!==ai&&!isDead(s,x)),dk:ks.filter((x,j)=>j!==ai&&isDead(s,x))}});
  // how far down the chain a level's lanes reach: a lane's siblings stack, each as deep as its visible subtree
  const deep=id=>1+Math.max(0,...vkids(s,id).map(deep));
  const reach=i=>i+Math.max(...[lv[i].lk,lv[i].rk,lv[i].dk].map(l=>l.reduce((a,x)=>a+deep(x),0)));
  // the chain splits into segments: one ends at the deepest node with a lane beside it, and below that the spine takes the whole width again
  const segs=[];
  for(let a=0;;){let e=-1;
    for(let i=a;i<k&&(e<0||i<e);i++)if(lv[i].lk.length+lv[i].rk.length+lv[i].dk.length)e=Math.max(e,reach(i));
    if(e<0||e>=k){segs.push([a,k]);break}
    segs.push([a,e]);a=e}
  // where the spine's line sits, as a fraction of the whole width
  const mid=G=>P3(b=>(G[b].x-1+G[b].S/2)/12);
  // a stub that carries the line from one segment's spine to the next one's: down, across, down
  const jog=(p,n)=>{
    const lo=P3(b=>Math.min(p[b],n[b])),hi=P3(b=>Math.max(p[b],n[b]));
    const [gc,gs]=R({gt:P3(b=>`minmax(0,${r3(lo[b])}fr) minmax(0,${r3(hi[b]-lo[b])}fr) minmax(0,${r3(1-hi[b])}fr)`)});
    const c=(r,t)=>{const [cl,st]=R({br:P3(b=>r(b)?TEAL:'0'),bt:P3(b=>t(b)?TEAL:'0')});return `<div${cl} style="${st}"></div>`};
    const no=()=>false;
    return `<div${gc} style="${gs}grid-column:1/-1;grid-row:2;display:grid;grid-template-rows:6px 6px;height:12px">`
      +c(b=>p[b]<=n[b],no)+c(b=>p[b]>n[b],no)+c(no,no)
      +c(b=>p[b]>=n[b],no)+c(b=>p[b]<n[b],b=>p[b]!==n[b])+c(no,no)+`</div>`;
  };
  let prev=null;
  const seg=(a,e)=>{
    // cut: the chain goes on below this segment, so its spine cells stretch to carry the line down past the lanes
    const cut=e<k;
    const G=P3(b=>{
      const act=Math.min(12,CFG.act[b]),mn=CFG.sib[b];
      const g=lv.map((l,i)=>i<a||i>=e?{L:0,R:0,D:0,lane:false}:{L:l.lk.length?mn:0,R:l.rk.length?mn:0,D:l.dk.length?1:0,lane:true});
      let used=act+g.reduce((a,x)=>a+x.L+x.R+x.D,0);
      // not enough columns: the shallowest levels give up their lanes first, so the levels near the focus keep theirs
      for(let i=0;i<g.length&&used>12;i++){const x=g[i],n=x.L+x.R+x.D;if(n){x.lane=false;x.L=x.R=x.D=0;used-=n}}
      // spare columns widen the most crowded lane, up to one spine width per sibling; the rest go to the spine
      let slack=12-used;
      while(slack>0){let best=null,bv=-1;
        g.forEach((x,i)=>{if(!x.lane)return;[['L',lv[i].lk.length],['R',lv[i].rk.length]].forEach(([sd,c])=>{if(!c||x[sd]>=c*act)return;const v=c/x[sd];if(v>bv){bv=v;best=[x,sd]}})});
        if(!best)break;best[0][best[1]]++;slack--}
      const S=act+slack,x=1+g.reduce((a,v)=>a+v.L,0);
      const blk=[];let lb=0,rb=0;
      for(let i=e;i>=a;i--){if(i<e){lb+=g[i].L;rb+=g[i].R+g[i].D}blk[i]={st:x-lb,w:S+lb+rb}}
      return {g,S,x,blk};
    });
    const top=i=>`<div style="grid-column:1/-1;grid-row:1;padding:0 3px">${card(s,chain[i],P)}</div>`;
    const level=i=>{
      if(i===e)return cut
        // the last node beside the lanes: its line runs on down to the next segment
        ?top(i)+`<div style="grid-column:1/-1;grid-row:2;display:grid;grid-template-columns:1fr 1fr"><div style="border-right:${TEAL}"></div><div></div></div>`
        :offBlock(s,chain[k],P,G.map(z=>z.S));
      const l=lv[i],nb=i+1;
      const loc=(b,col)=>col-G[b].blk[i].st+1;
      const spine=P3(b=>`${loc(b,G[b].x)}/${loc(b,G[b].x)+G[b].S}`);
      const [cc,cs]=R({gc:spine});
      // the card takes its whole block: nothing else sits in row 1, so it spans the spine plus every lane below it.
      // A segment below the first starts under a card drawn in the segment above, so it has only the stub.
      const head=i===a&&prev?'':top(i);
      const stub=i===a&&prev?jog(prev,mid(G)):`<div${cc} style="${cs}grid-row:2;display:grid;grid-template-columns:1fr 1fr;height:12px"><div style="border-right:${TEAL}"></div><div></div></div>`;
      // cells in order: left lane, active child, right lane, dead lane
      const geo=P3(b=>{const z=G[b],g=z.g[i],a=loc(b,z.blk[nb].st);
        return [{st:1,w:g.L},{st:a,w:z.blk[nb].w},{st:a+z.blk[nb].w,w:g.R},{st:a+z.blk[nb].w+g.R,w:g.D}]});
      const vis=P3(b=>geo[b].map(c=>c.w>0));
      const first=P3(b=>vis[b].indexOf(true)),last=P3(b=>vis[b].lastIndexOf(true));
      const cell=(j,html,f,drop,own,fill)=>{
        const [c1,s1]=R({gc:P3(b=>vis[b][j]?`${geo[b][j].st}/${geo[b][j].st+geo[b][j].w}`:'1/2'),dp:P3(b=>vis[b][j]?'grid':'none')});
        const [c2,s2]=R({gt:f.map(fr),dp:P3(b=>own&&own[b]?'none':'grid')});
        const [c3,s3]=R({bt:P3(b=>j>first[b]?LINE:'0')}),[c4,s4]=R({bt:P3(b=>j<last[b]?LINE:'0')});
        return `<div${c1} style="${s1}grid-row:3;grid-template-columns:subgrid;${fill?'grid-template-rows:auto auto 1fr':'align-self:start;align-content:start'}"><div${c2} style="${s2}grid-column:1/-1;height:12px"><div${c3} style="${s3}border-right:${drop}"></div><div${c4} style="${s4}"></div></div>${html}</div>`;
      };
      const wrap=h=>`<div style="grid-column:1/-1;${SUB}">${h}</div>`;
      // in a cut segment the active child's block fills its cell, and its last row takes the spare height
      const fillWrap=h=>`<div style="grid-column:1/-1;grid-row:3;${SUB}grid-template-rows:${nb===e?'auto 1fr':'auto auto 1fr'}">${h}</div>`;
      // a lane's drop lands on its rail when its siblings are stacked, otherwise on its centre
      const laneF=(list,W,edge)=>laneSide(list,W).map(sd=>sd?.5:edge==='l'?.001:.999);
      const LW=j=>P3(b=>Math.max(1,j==='L'?G[b].g[i].L:G[b].g[i].R));
      let out=head+stub;
      if(l.lk.length)out+=cell(0,wrap(laneBlock(s,l.lk,P,LW('L'),'r',P3(b=>0>first[b]),P3(b=>0<last[b]))),laneF(l.lk,LW('L'),'r'),LINE,laneSide(l.lk,LW('L')));
      // the strip: shown only in bands where this level gave up its lanes
      const sib=[...l.lk,...l.rk,...l.dk];
      let strip='';
      if(sib.length){const sl=P3(b=>{const a=G[b].x-G[b].blk[nb].st+1;return `${a}/${a+G[b].S}`});
        const [c5,s5]=R({gc:sl,dp:P3(b=>G[b].g[i].lane?'none':'flex')});
        strip=`<div${c5} style="${s5}flex-wrap:wrap;gap:4px;align-items:center;margin:0 3px 8px;padding:4px 6px;border:1px dashed ${K.line};border-radius:6px;background:#f6f7f8;font-size:11px;color:${K.mut};${FONT}">Also here: ${sib.map(x=>chip(s,x)).join('')}</div>`}
      const f=P3(b=>(G[b].x+G[b].S/2-G[b].blk[nb].st)/G[b].blk[nb].w);
      out+=cell(1,strip+(cut?fillWrap:wrap)(level(nb)),f,TEAL,undefined,cut);
      if(l.rk.length)out+=cell(2,wrap(laneBlock(s,l.rk,P,LW('R'),'l',P3(b=>2>first[b]),P3(b=>2<last[b]))),laneF(l.rk,LW('R'),'l'),LINE,laneSide(l.rk,LW('R')));
      if(l.dk.length)out+=cell(3,wrap(laneBlock(s,l.dk,P,[1,1,1],'l',P3(b=>3>first[b]),P3(b=>3<last[b]))),laneF(l.dk,[1,1,1],'l'),LINE,laneSide(l.dk,[1,1,1]));
      return out;
    };
    const html=level(a);
    prev=mid(G);
    return html;
  };
  if(segs.length===1)return `<div class="cg-g12" style="${G12}">${seg(0,k)}</div>`;
  return `<div class="cg-g12" style="${G12}">${segs.map(([a,e])=>`<div style="grid-column:1/-1;${SUB}">${seg(a,e)}</div>`).join('')}</div>`;
}
export function refTree(s){return tree(s,pathSet(s))}
