'use strict';
const $=s=>document.querySelector(s);
const {pads,colors,position,canvas}=Art;
const svg=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const names=['脉冲机枪','棱镜激光','冰霜力场','特斯拉电塔'],prices=[50,90,70,100];
const weapons=[
  {range:119,damage:9,delay:.23,info:'高速追踪'},
  {range:144,damage:47,delay:1.53,info:'直线穿透'},
  {range:111,damage:10,delay:1.46,info:'减速易伤'},
  {range:123,damage:24,delay:1.02,info:'连锁闪电'}
];
const cards=[
  ['爆破弹头','脉冲子弹爆炸，对周围造成 55% 伤害',2,2],
  ['棱镜折射','激光命中后额外弹射 +2 次',1,3],
  ['极寒侵蚀','受冰霜减速的敌人易伤 +35%',1,3],
  ['电弧传导','特斯拉闪电连锁目标 +2',1,3],
  ['超频驱动','所有炮塔攻击速度 +20%',0,5],
  ['能量回流','合成时返还两塔总价值的 35%',2,1],
  ['双倍赏金','击杀敌人有 30% 概率获得双倍能量',1,2],
  ['电容扩展','紧急超载的充能速度 +40%',0,3],
  ['引力坍缩','暴击引发冲击波，造成 70% 范围伤害',2,2],
  ['弱点锁定','所有炮塔的暴击率 +15%',1,4],
  ['核心修复','立即恢复 5 点生命，生命上限 +5',0,4],
  ['火力强化','所有炮塔伤害 +18%',0,6],
  ['广域扫描','所有炮塔的攻击范围 +15%',0,3],
  ['极限过载','所有炮塔伤害 +30%，攻速 +15%',2,2],
  ['战术补给','立即获得 150 点建造能量',0,4],
  ['湮灭风暴','紧急超载伤害 +90%，眩晕延长 1 秒',1,3],
  ['蓄能连射','脉冲机枪每次射击额外发射 1 枚子弹',2,2],
  ['绝对零度','冰霜脉冲额外冻结敌人 0.7 秒',2,1],
  ['悬赏猎手','每次击杀额外获得 2 点能量',0,3],
  ['聚能进化','所有 2 级以上炮塔伤害 +45%',2,2]
];
const tiers=['普通','稀有','史诗'],rare=['#6af2ca','#54bcff','#d48aff'],rareRGB=['106,242,202','84,188,255','212,138,255'];
const bossNames=['','赤焰守卫','裂变母体','终焉主宰'];
const audio=(()=>{
  let ctx,volume,noise,muted=false;
  const last={};
  function unlock(){
    try{
      if(!ctx){
        ctx=new AudioContext();volume=ctx.createGain();volume.gain.value=muted?0:.32;volume.connect(ctx.destination);
        noise=ctx.createBuffer(1,ctx.sampleRate*.55,ctx.sampleRate);
        const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{}
  }
  function note(a,b,d,v=.15,type='sine',offset=0){
    const t=ctx.currentTime+offset,o=type==='noise'?ctx.createBufferSource():ctx.createOscillator(),g=ctx.createGain();
    if(type==='noise'){
      o.buffer=noise;
      const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=a;f.frequency.exponentialRampToValueAtTime(b,t+d);
      o.connect(f).connect(g);
    }else{o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);o.connect(g)}
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    g.connect(volume);o.start(t);o.stop(t+d+.01);
  }
  function play(name){
    if(!ctx||muted||ctx.state!=='running')return;
    const t=ctx.currentTime;if(t-(last[name]??-1)<(name==='pulse'?.048:.085))return;
    last[name]=t;
    switch(name){
      case 'pulse':note(790,92,.095,.11,'triangle');note(4000,960,.044,.1,'noise');break;
      case 'laser':note(1200,70,.33,.08,'sawtooth');note(680,110,.39,.17);break;
      case 'ice':[1220,1640,2450].forEach((n,i)=>note(n,n*.96,.32,.065,'sine',i*.047));break;
      case 'chain':for(let i=0;i<4;i++)note(4700,340,.08,.31,'noise',i*.039);note(260,90,.18,.06,'square');break;
      case 'break':note(1800,160,.15,.24,'noise');note(220,55,.1,.11,'triangle');break;
      case 'merge':case 'win':case 'pick':case 'build':
        (name==='win'?[330,440,550,660,880,990,1320]:name==='build'?[480,760]:[440,554,659,880,1320]).forEach((n,i)=>note(n,n*1.015,.31,.17,'triangle',i*.065));break;
      case 'emp':note(270,30,.88,.85);note(2400,50,.54,.7,'noise');note(640,36,.85,.16,'sawtooth');break;
      case 'warn':note(180,410,.4,.13,'sawtooth');note(180,410,.4,.13,'sawtooth',.45);break;
      case 'lose':case 'hit':note(160,40,.32,.4,'triangle');note(1200,60,.3,.24,'noise');if(name==='lose')note(145,26,1,.28,'sawtooth',.2);break;
      default:note(680,970,.07,.13,'triangle');
    }
  }
  function mute(value){muted=value;if(volume)volume.gain.value=muted?0:.32}
  return {unlock,play,mute};
})();
const storage={
  get(){try{return JSON.parse(localStorage.getItem('neon-td-v1'))||{}}catch{return {}}},
  save(){try{localStorage.setItem('neon-td-v1',JSON.stringify(record))}catch{}}
};
const record=storage.get();
let g;
const sound=audio.play;
function turret(k,lv=1){return {k,lv,a:-Math.PI/2,cd:.08,flash:0}}
function reset(){
  for(const el of document.querySelectorAll('header,#arena,footer'))el.inert=false;
  g={time:0,wave:1,best:0,hp:20,maxHP:20,money:360,kills:0,level:1,emp:100,auto:false,speed:1,mode:'ready',modal:'',selected:-1,build:-1,range:0,drag:null,towers:pads.map(()=>null),enemies:[],bullets:[],bits:[],fx:[],queue:[],next:0,spawned:0,finished:0,timer:0,warning:0,flash:0,shake:0,jx:0,jy:0,perks:cards.map(()=>0),history:[],options:[],earn:0,merges:0,empUses:0,toast:0};
  g.towers[1]=turret(0);g.towers[6]=turret(1);
  $('#overlay').hidden=$('#alert').hidden=$('#boss').hidden=$('#toast').hidden=$('#detail').hidden=true;
  $('#start span').textContent='开始防线';$('#start').className='';$('#start').disabled=false;
  $('#auto').setAttribute('aria-pressed','false');$('#speed').textContent='1×';$('#speed').className='';
  updateHUD();choose();Art.paint(g);
}
function stats(t){
  const w=weapons[t.k],p=g.perks,l=t.lv-1;
  return {
    damage:w.damage*[1,2.15,4.75,10.65][l]*(1+.18*p[11]+.3*p[13]+(l?.45*p[19]:0)),
    delay:w.delay/(1+.2*p[4]+.15*p[13]+l*.15),
    range:w.range*(1+.15*p[12]+.075*l)
  };
}
function toast(str,t=1.65){
  const el=$('#toast');el.textContent=str;el.hidden=false;g.toast=t;
}
function setText(selector,value){
  const e=$(selector);if(e.textContent!==String(value))e.textContent=value;
}
function updateHUD(){
  setText('#wave',String(g.wave).padStart(2,'0'));setText('#record',record.wave||0);
  setText('#hp',g.hp);setText('.life span','/'+g.maxHP);setText('#money',g.money);setText('#count',g.history.length);
  $('.life').style.color=g.hp<7?'#ff5e7d':'';
  setText('#charge',Math.floor(g.emp)+'%');
  $('#emp i').style.width=g.emp+'%';$('#emp').classList.toggle('charging',g.emp<100);
  $('#progress i').style.width=100*(g.wave-1+(g.mode==='combat'?g.spawned/Math.max(1,g.queue.length):g.mode==='reward'||g.mode==='win'?1:0))/15+'%';
  document.querySelectorAll('.tower').forEach((b,i)=>{
    b.classList.toggle('poor',g.money<prices[i]);b.classList.toggle('chosen',i===g.build);b.setAttribute('aria-pressed',String(i===g.build));
  });
  if(g.mode==='combat'){
    setText('#start span','第 '+g.wave+' 波  ·  剩余 '+(g.queue.length-g.spawned+g.enemies.length));
  }
  const boss=g.enemies.find(e=>e.kind==='boss'&&e.hp>0);$('#boss').hidden=!boss;
  if(boss){
    setText('#boss strong',bossNames[g.wave/5]+(boss.shield>0?' · 护盾':boss.dash>0?' · 冲锋':''));
    setText('#boss b',Math.ceil(boss.hp)+' / '+Math.ceil(boss.max));
    $('#boss i').style.width=100*boss.hp/boss.max+'%';
  }
}
function same(i,j){
  const a=g.towers[i],b=g.towers[j];
  return i!==j&&a&&b&&a.lv<4&&a.lv===b.lv&&a.k===b.k;
}
function choose(i=-1,k=-1){
  g.selected=i;g.build=k;g.range=0;
  const current=g.towers[i],ui=$('#detail');
  ui.hidden=!current;
  let msg=g.towers.some(t=>!t)?'点选炮塔和空基座建造':'拖动同类同级炮塔合成';
  if(g.towers.filter(Boolean).length>2)msg='拖动同类同级炮塔合成';
  if(current){
    const {lv,k}=current,stat=stats(current);
    g.range=stat.range;
    const ok=g.towers.some((_,j)=>same(i,j));
    ui.style.setProperty('--c',colors[k]);
    ui.style.top=pads[i][1]>290?'6%':'auto';ui.style.bottom=pads[i][1]>290?'auto':'6%';
    setText('#detail strong',names[k]+' Lv.'+lv);
    setText('#detail small',weapons[k].info+' · DPS '+Math.round(stat.damage/stat.delay*(k===0?1+g.perks[16]:1)));
    setText('#sell b',Math.floor(prices[k]*2**(lv-1)*.7+1e-6));
    $('#merge').disabled=!ok;setText('#merge',lv===4?'已满级':ok?'同级合成':'暂无同级');
    msg=lv===4?'已达终极超载形态':ok?'点击高亮炮塔即可合成':'建造同类同级炮塔可合成';
  }else if(i>=0)msg='已选中基座，点击下方炮塔建造';
  else if(k>=0)msg=weapons[k].info+' · 点击空基座建造';
  setText('#tip span',msg);updateHUD();
}
function build(i,k){
  if(g.modal||g.towers[i]||i<0||k<0)return;
  if(g.money<prices[k]){toast('还需 '+(prices[k]-g.money)+' 点能量');return}
  g.money-=prices[k];g.towers[i]=turret(k);
  const [x,y]=pads[i];ring(x,y,colors[k],36,.42);burst(x,y,colors[k],13);
  sound('build');choose();
}
function merge(from,to){
  if(!same(from,to))return;
  const a=g.towers[from],b=g.towers[to];
  g.towers[from]=null;b.lv++;b.cd=0;
  g.merges++;g.level=Math.max(g.level,b.lv);
  const [x,y]=pads[to],col=colors[a.k];
  fx('trail',.35,col,{path:[...pads[from],x,y],w:2.4});
  fx('merge',1.1,col,{x,y});ring(x,y,col,67,.9);burst(x,y,col,32);
  float(x,y-28,'Lv.'+b.lv+' ↑',col,16,1.22);
  if(g.perks[5]){const refund=Math.floor(prices[b.k]*2**(b.lv-1)*.35);g.money+=refund;float(x,y+32,'+'+refund,'#ffe274',13)}
  shake(2.5);sound('merge');choose(to);
}
function sell(){
  const i=g.selected,t=g.towers[i];if(!t)return;
  const amount=Math.floor(prices[t.k]*2**(t.lv-1)*.7+1e-6);g.money+=amount;
  float(...pads[i],'+'+amount,'#ffdf60',14);burst(...pads[i],colors[t.k],12);
  g.towers[i]=null;choose();sound('tap');
}
function tapPad(i){
  sound('tap');
  if(i<0||i===g.selected){choose();return}
  if(same(g.selected,i))merge(g.selected,i);
  else if(g.towers[i])choose(i);
  else if(g.build>=0)build(i,g.build);
  else choose(i);
}
function near(x,y){
  let best=-1,d=34;
  pads.forEach(([px,py],i)=>{const l=Math.hypot(px-x,py-y);if(l<d){d=l;best=i}});
  return best;
}
let pointer;
canvas.addEventListener('pointerdown',e=>{
  if(g.modal||pointer||e.button!==0)return;
  const [x,y]=Art.coords(e.clientX,e.clientY);
  pointer={id:e.pointerId,i:near(x,y),x,y};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(g.modal||pointer?.id!==e.pointerId)return;
  const [x,y]=Art.coords(e.clientX,e.clientY),i=pointer.i;
  if(g.towers[i]&&Math.hypot(x-pointer.x,y-pointer.y)>7){
    if(!g.drag){choose();setText('#tip span','松手合成高亮的同级炮塔')}
    g.drag={from:i,x,y};
  }
});
canvas.addEventListener('pointerup',e=>{
  if(pointer?.id!==e.pointerId)return;
  const p=pointer;pointer=null;
  const [x,y]=Art.coords(e.clientX,e.clientY),i=near(x,y);
  if(g.modal){g.drag=null;return}
  if(g.drag||g.towers[p.i]&&i!==p.i&&i>=0){
    g.drag=null;
    if(same(p.i,i))merge(p.i,i);
    else{choose(p.i);if(i!==p.i&&i>=0)toast('只能合成同类同级炮塔')}
  }else if(i===p.i)tapPad(i);
});
canvas.addEventListener('pointercancel',()=>{pointer=null;g.drag=null;choose()});
function fx(type,life,col,data){
  g.fx.push({type,life,t:life,col,...data});
  if(g.fx.length>120)g.fx.shift();
}
function float(x,y,text,col,size=12,life=.76){
  x=Math.min(354,Math.max(36,x));y=Math.max(36,y);
  const live=g.fx.filter(f=>f.type==='text'&&f.t>.12);
  const bonus=text[0]==='+';
  if(bonus){
    const label=live.find(f=>f.text[0]==='+'&&Math.abs(f.x-x)<34&&Math.abs(f.y-y)<44&&f.t>.35);
    if(label){label.text='+'+(Number(label.text)+Number(text));label.t=label.life;return}
  }
  if(size<16){
    const collision=offset=>live.some(f=>Math.abs(x-f.x)<(bonus&&f.text[0]==='+'?29:54)&&Math.abs(y+offset-f.y)<16);
    const offset=[0,-17,-34,18,-51].find(v=>y+v>28&&!collision(v));
    if(offset===undefined)return;
    y+=offset;
  }
  fx('text',life,col,{x,y,text,size});
}
function ring(x,y,col,r=30,life=.35){fx('ring',life,col,{x,y,r})}
function burst(x,y,col,n=12){
  for(let i=0;i<n&&g.bits.length<280;i++){
    const a=Math.random()*Math.PI*2,v=28+Math.random()*92;
    g.bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:.8+Math.random()*2.1,a,t:.23+Math.random()*.48,col:i%4?col:'#fff4d5',kind:i%2});
  }
}
function shake(n){g.shake=Math.max(g.shake,n)}
function visuals(dt){
  g.time+=dt;
  if(g.shake>0){
    g.shake=Math.max(0,g.shake-dt*13);g.jx=(Math.random()-.5)*g.shake*2;g.jy=(Math.random()-.5)*g.shake*2;
  }
  if(g.flash>0)g.flash=Math.max(0,g.flash-dt*1.8);
  if(g.toast>0&&(g.toast-=dt)<=0)$('#toast').hidden=true;
  if(g.warning>0&&(g.warning-=dt)<=0)$('#alert').hidden=true;
  for(const f of g.fx)f.t-=dt;
  g.fx=g.fx.filter(f=>f.t>0);
  for(const p of g.bits){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=dt*6;p.vx*=1-dt*2.6;p.vy*=1-dt*2.6}
  g.bits=g.bits.filter(p=>p.t>0);
  for(const t of g.towers)if(t)t.flash-=dt;
}
const kinds={
  mob:  [1,76,10,'#ff5371',1],
  rush: [.72,118,11,'#ff9347',1],
  armor:[2,54,13,'#ff774d',2],
  split:[1.28,79,12,'#fe69df',1],
  shard:[.34,91,7,'#ff738a',1],
  boss: [12,39,29,'#ff3d64',20]
};
function wavePower(w=g.wave){
  const n=w-1;return 1+.32*n+.072*n*n+.009*n*n*n;
}
function spawn(kind,s=0){
  const [scale,speed,r,col,leak]=kinds[kind],w=g.wave;
  const max=Math.round(84*wavePower()*scale*(kind==='boss'?(1+w/32)/(1+.035*w):1));
  const e={kind,s,...position(s),speed:speed*(1+.024*(w-1)),col,r,max,hp:max,leak,
    shield:kind==='armor'?max*.36:kind==='boss'?max*(w===5?.4:.22):0,
    chill:0,stun:0,flash:0,age:0,dash:0,ability:0};
  g.enemies.push(e);
  if(kind==='boss'){
    $('#alert').hidden=false;$('#alert').textContent='⚠  '+bossNames[w/5]+' 来袭';
    g.warning=2.15;shake(5);sound('warn');
  }
  return e;
}
function start(){
  if(g.mode!=='ready'||g.modal)return;
  const w=g.wave;
  choose();g.mode='combat';g.best=w;
  if(w>(record.wave||0)){record.wave=w;storage.save()}
  g.spawned=0;g.queue=[];g.timer=0;g.next=0;g.finished=0;
  const n=14+Math.floor(w*1.75);
  for(let i=0;i<n;i++){
    let type='mob';
    if((i+1)%5===0||i%13===2)type='rush';
    if(i%8===6||w>6&&i%6===3)type='armor';
    if((w>=3&&i%7===4)||(w>9&&i%9===7))type='split';
    if(w%5===0&&i===Math.floor(n*.38))type='boss';
    g.queue.push(type);
  }
  $('#start').disabled=true;$('#start').className='running';
  sound('pick');updateHUD();
}
const dist=(x,y,e)=>Math.hypot(e.x-x,e.y-y);
function damage(e,v,crit=false){
  if(!e||e.hp<=0)return;
  if(e.chill>0)v*=1.12+g.perks[2]*.35;
  if(e.shield>0){
    const lost=Math.min(e.shield,v);e.shield-=lost;v-=lost;
    if(e.shield<=0){burst(e.x,e.y,'#ffbf53',10);ring(e.x,e.y,'#ffc650',25)}
  }
  e.hp-=v;e.flash=.077;
  if(crit&&v>0)float(e.x+Math.random()*16-8,e.y-13,'暴击 '+Math.ceil(v),'#ffdf71',12.5);
  if(e.hp<=0){
    const boss=e.kind==='boss',twice=Math.random()<.3*g.perks[6];
    const prize=((boss?75:e.kind==='armor'?8:e.kind==='shard'?2:5)+g.perks[18])*(twice?2:1);
    g.money+=prize;g.kills++;g.emp=Math.min(100,g.emp+.95*(1+.4*g.perks[7]));
    burst(e.x,e.y,e.col,boss?62:14);ring(e.x,e.y,e.col,boss?75:23,boss?.82:.3);
    float(e.x,e.y-5,'+'+prize,'#ffe375',twice||boss?15:11);
    if(boss){shake(6);g.flash=.25;sound('emp')}else sound('break');
    if(e.kind==='split'){
      for(const n of [-12,12])spawn('shard',Math.max(0,e.s+n));
    }
  }
}
function attack(e,v,splash=0){
  if(!e||e.hp<=0)return;
  const crit=Math.random()<.09+.15*g.perks[9];
  const val=v*(crit?2:1),areaDmg=val*(splash+(crit?.7*g.perks[8]:0));
  damage(e,val,crit);
  if(areaDmg>0){
    const r=splash>0?43:55;ring(e.x,e.y,splash?'#40f6ff':'#ffde54',r,.38);
    for(const u of g.enemies.slice())if(e!==u&&dist(e.x,e.y,u)<r)damage(u,areaDmg);
  }
}
function electric(x,y,e,col,laser=false,w=2){
  const path=[x,y],n=Math.max(3,Math.ceil(dist(x,y,e)/8));
  if(!laser)for(let i=1;i<n;i++)path.push(x+(e.x-x)*i/n+Math.random()*10-5,y+(e.y-y)*i/n+Math.random()*14-7);
  path.push(e.x,e.y);
  const h=2*Math.floor(n/2);
  const branch=laser?null:[path[h],path[h+1],path[h]+6,path[h+1]-9,path[h]+3,path[h+1]-11,path[h]+10,path[h+1]-20];
  fx(laser?'laser':'chain',laser?.31:.29,col,{path,branch,w});
}
function chain(e,count,v,seen,laser=false,lv=1){
  for(let i=0;i<count;i++){
    let best,d=laser?126:103;
    for(const u of g.enemies){
      if(u.hp<=0||seen.has(u))continue;
      const n=dist(e.x,e.y,u);
      if(n<d){best=u;d=n}
    }
    if(!best)break;
    electric(e.x,e.y,best,colors[laser?1:3],laser,1.55+lv*.44);
    seen.add(best);attack(best,v);e=best;
  }
}
function shoot(t,index){
  const {k,lv}=t,[x,y]=pads[index],p=g.perks,s=stats(t),v=s.damage;
  const targets=g.enemies.filter(e=>e.hp>0&&dist(x,y,e)<s.range+e.r*.4);
  if(!targets.length)return;
  const e=targets.reduce((a,b)=>a.s>b.s?a:b);
  const a=Math.atan2(e.y-y,e.x-x);t.a=a;t.cd=s.delay;t.flash=.16;
  if(k===0){
    for(let i=0;i<=p[16];i++)g.bullets.push({x:x+Math.cos(a)*13,y:y+Math.sin(a)*13,a,e,v,delay:i*.055,life:.65});
    sound('pulse');
  }else if(k===1){
    const d=Math.min(320,s.range*1.75),u=Math.cos(a),q=Math.sin(a),seen=new Set();
    electric(x,y,{x:x+d*u,y:y+d*q},colors[k],true,2.1+lv*1.05);
    for(const b of g.enemies.slice()){
      const dx=b.x-x,dy=b.y-y,len=dx*u+dy*q;
      if(len>=0&&len<=d&&Math.abs(dx*q-dy*u)<b.r+3+lv*1.25){
        seen.add(b);attack(b,v);burst(b.x,b.y,colors[k],4);
      }
    }
    chain(e,lv-1+2*p[1],v*.76,seen,true,lv);
    sound('laser');
  }else if(k===2){
    fx('ice',.88,colors[k],{x,y,r:s.range});
    for(const b of targets){
      b.chill=1.6+lv*.08;b.stun=Math.max(b.stun,.7*p[17]*(b.kind==='boss'?.45:1));
      attack(b,v);
    }
    sound('ice');
  }else{
    electric(x,y,e,colors[k],false,1.9+.68*lv);attack(e,v);
    chain(e,1+lv+p[3]*2,v*.84,new Set([e]),false,lv);sound('chain');
  }
}
function emp(){
  if(g.modal)return;
  if(g.mode!=='combat'||!g.enemies.some(e=>e.hp>0)){toast('敌人入场后可释放超载');return}
  if(g.emp<100){toast('正在充能 · '+Math.floor(g.emp)+'%');return}
  g.emp=0;g.empUses++;g.flash=.41;shake(6);sound('emp');
  for(const [x,y,r,t] of [[195,270,359,.87],[195,270,345,1.26],[48,480,605,1.02]]){
    fx('emp',t,'#c782ff',{x,y,r});
  }
  burst(195,270,'#c28aff',65);
  const v=167*wavePower()*(1+.9*g.perks[15]);
  for(const e of g.enemies.slice()){
    e.stun=(2+g.perks[15])*(e.kind==='boss'?.55:1);e.s=Math.max(0,e.s-(e.kind==='boss'?28:74));
    damage(e,v);
  }
  updateHUD();
}
function updateEnemy(e,dt){
  if(e.hp<=0)return;
  e.flash-=dt;e.chill-=dt;e.stun-=dt;e.dash-=dt;e.age+=dt;
  if(e.stun>0)return;
  if(e.kind==='boss'){
    if(g.wave===10&&e.ability<3&&e.age>3+e.ability*4){
      e.ability++;for(const offset of [-24,24])spawn('split',Math.max(0,e.s+offset));
      ring(e.x,e.y,e.col,58,.6);float(e.x,e.y-24,'裂变','#ff96bc');
    }
    if(g.wave===15&&e.ability<6&&e.age>2.5+e.ability*3){
      e.ability++;e.dash=1.21;ring(e.x,e.y,e.col,58,.6);float(e.x,e.y-24,'冲锋','#ff96bc');
    }
  }
  if(e.kind==='rush'&&e.age>1.25+e.ability*2.5){e.ability++;e.dash=.4}
  const cold=e.chill>0?(e.kind==='boss'?.78:.57):1;
  e.s+=dt*e.speed*cold*(e.dash>0?e.kind==='boss'?3.3:1.65:1);
  if(e.s>=Art.length){
    if(e.kind==='boss')e.leak=g.hp;
    g.hp=Math.max(0,g.hp-e.leak);e.hp=0;
    const [x,y]=Art.route.at(-1);float(x,y-24,'−'+e.leak,'#ff557b',17);
    shake(4);burst(x,y,'#ff445a',22);sound('hit');updateHUD();
  }else Object.assign(e,position(e.s));
}
function simulate(dt){
  if(g.mode==='ready'){
    if(g.auto&&(g.timer-=dt)<=0)start();
    return;
  }
  if(g.mode!=='combat')return;
  g.timer+=dt;g.emp=Math.min(100,g.emp+dt*2.52*(1+.4*g.perks[7]));
  if(g.spawned<g.queue.length&&g.timer>=g.next){
    const kind=g.queue[g.spawned++];spawn(kind);
    g.next=g.timer+(kind==='boss'?1.35:(g.spawned%6===0?.95:kind==='rush'?.33:.405)-.009*g.wave);
  }
  for(const e of g.enemies.slice())updateEnemy(e,dt);
  if(g.hp<=0){end(false);return}
  g.towers.forEach((t,i)=>{if(t&&(t.cd-=dt)<=0)shoot(t,i)});
  for(const b of g.bullets){
    b.life-=dt;if((b.delay-=dt)>0)continue;
    if(b.e.hp<=0){
      b.e=g.enemies.find(e=>e.hp>0&&dist(b.x,b.y,e)<70);
      if(!b.e){b.life=0;continue}
    }
    const e=b.e,d=dist(b.x,b.y,e),v=460*dt;
    if(d<=v+e.r*.67){
      attack(e,b.v,.55*g.perks[0]);b.life=0;burst(e.x,e.y,colors[0],3);
    }else{
      b.a=Math.atan2(e.y-b.y,e.x-b.x);b.x+=(e.x-b.x)*v/d;b.y+=(e.y-b.y)*v/d;
    }
  }
  g.bullets=g.bullets.filter(b=>b.life>0);
  g.enemies=g.enemies.filter(e=>e.hp>0);
  if(g.spawned===g.queue.length&&g.enemies.length===0){
    g.finished+=dt;
    if(g.finished>.57){
      g.bullets=[];g.earn=45+g.wave*3;g.money+=g.earn;
      if(g.wave===15)end(true);else reward();
    }
  }
}
function show(type,html){
  pointer=null;g.drag=null;g.modal=type;g.toast=0;$('#toast').hidden=true;
  const panel=$('#panel');panel.innerHTML=html;panel.className=type;
  $('#overlay').hidden=false;panel.scrollTop=0;
  for(const el of document.querySelectorAll('header,#arena,footer'))el.inert=true;
}
function closeModal(){for(const el of document.querySelectorAll('header,#arena,footer'))el.inert=false;g.modal='';$('#overlay').hidden=true;sound('tap')}
function chooseCards(){
  const roll=t=>{
    let pool=cards.map((_,i)=>i).filter(i=>cards[i][2]===t&&g.perks[i]<cards[i][3]);
    if(!pool.length)pool=cards.map((_,i)=>i).filter(i=>g.perks[i]<cards[i][3]);
    return pool[Math.floor(Math.random()*pool.length)];
  };
  const t=g.wave%5===0?[2,2,2]:[0,1,(g.wave===1||Math.random()<.48)?2:Math.random()<.65?1:0];
  const result=[];
  for(const tier of t){
    let id=roll(tier);
    for(let j=0;j<20&&result.includes(id);j++)id=roll(tier);
    if(result.includes(id))id=cards.findIndex((card,i)=>!result.includes(i)&&g.perks[i]<card[3]);
    result.push(id);
  }
  return result;
}
function reward(){
  g.mode='reward';choose();sound('pick');g.options=chooseCards();
  show('cards','<div class="crown">第 '+g.wave+' 波已击退</div><h2 id="modalTitle">选择强化</h2>'+
    '<p>本波奖励 <b>+'+g.earn+'</b> 能量 · 请选择一项强化</p>'+
    g.options.map(id=>{
      const [name,desc,t]=cards[id];
      return '<button class="card" data-id="'+id+'" style="--c:'+rare[t]+';--rgb:'+rareRGB[t]+'"><canvas></canvas><div><strong>'+name+'</strong><small>'+desc.replace(/(\+?\d+\.?\d*%?)/g,'<b>$1</b>')+'</small></div><em>'+tiers[t]+'</em></button>';
    }).join('')+'<div class="hint">三选一 · 相同强化可叠加</div>');
  document.querySelectorAll('.card').forEach(el=>{
    const i=Number(el.dataset.id);Art.cardIcon(el.querySelector('canvas'),i,rare[cards[i][2]]);
    el.onclick=()=>{
      if(g.mode!=='reward')return;
      g.history.push(i);g.perks[i]++;
      if(i===10){g.hp+=5;g.maxHP+=5}
      if(i===14)g.money+=150;
      g.wave++;g.mode='ready';g.timer=1.6;g.spawned=0;g.queue=[];
      $('#start').disabled=false;$('#start').className='';$('#start span').textContent='开始第 '+g.wave+' 波';
      closeModal();choose();sound('merge');toast('已强化 · '+cards[i][0],1.23);
    };
  });
}
function inventory(full=false){
  return '<div class="inventory'+(full?' full':'')+'">'+(g.history.length?
    cards.map(([name,desc,t],i)=>!g.perks[i]?'':'<span style="color:'+rare[t]+'">'+name+(g.perks[i]>1?' ×'+g.perks[i]:'')+(full?'<small>'+desc+'</small>':'')+'</span>').join(''):'通过波次后可选择强化')+'</div>';
}
function summary(){return '<div class="summary"><div><b>'+g.best+'</b>本局波次</div><div><b>'+g.kills+'</b>总击杀</div><div><b>Lv.'+g.level+'</b>最高塔级</div></div>'}
function end(win){
  g.mode=win?'win':'loss';sound(win?'win':'lose');choose();
  record.kills=Math.max(record.kills||0,g.kills);record.level=Math.max(record.level||1,g.level);
  if(win)record.wins=(record.wins||0)+1;
  storage.save();
  show('result','<div class="crown">'+(win?'核心守护成功':'核心能量耗尽')+'</div><h2 id="modalTitle">'+(win?'防线胜利':'防线失守')+'</h2>'+
    '<p>最高波次 <b>'+(record.wave||0)+'</b> · 最佳击杀 <b>'+record.kills+'</b> · 通关 <b>'+(record.wins||0)+'</b> 次</p>'+summary()+
    '<div class="subtitle">本局强化</div>'+inventory()+'<button class="primary" id="again">'+svg('play')+'再来一局</button>');
  $('#again').onclick=()=>{sound('pick');reset()};
}
function menu(buffs=false){
  if(g.modal)return;
  sound('tap');
  const close='<button class="close" aria-label="关闭">×</button>';
  if(buffs){
    show('list',close+'<h2 id="modalTitle">已获得强化</h2>'+inventory(true)+'<button class="primary" id="resume">返回战场</button>');
  }else{
    show('pause',close+'<h2 id="modalTitle">防线暂停</h2>'+summary()+
      '<div class="notes"><strong>建造</strong>　点选炮塔和空基座，先后顺序不限。<br><strong>合成</strong>　拖动或依次点选同类同级炮塔，最高 4 级。出售返还 70% 能量。<br><strong>超载</strong>　满能量时点击紧急超载，重创并击退全场敌人。<br><strong>守卫</strong>　击退 15 波敌人。第 5、10、15 波的首领若抵达核心，防线将直接失守。</div>'+
      '<div class="hint">最高波次 '+(record.wave||0)+'　最佳击杀 '+(record.kills||0)+'　通关 '+(record.wins||0)+' 次</div>'+
      '<button class="primary" id="resume">'+svg('play')+'继续游戏</button><button class="secondary" id="restart">重新开始</button>');
    $('#restart').onclick=()=>{
      show('restart','<h2 id="modalTitle">重新开始？</h2><p>本局炮塔和强化将被清空</p><button class="primary">确认重开</button><button class="secondary">继续游戏</button>');
      $('#panel .primary').onclick=reset;$('#panel .secondary').onclick=closeModal;
    };
  }
  $('#resume').onclick=$('#panel .close').onclick=closeModal;
}
function init(){
  names.forEach((name,k)=>{
    const el=document.createElement('button');el.className='tower';el.dataset.type=k;
    el.style.setProperty('--rgb',Art.rgb[k]);el.style.setProperty('--c',colors[k]);
    el.innerHTML='<canvas></canvas>'+name+'<span class="cost">'+svg('coin')+'<b>'+prices[k]+'</b></span>';
    Art.icon(el.querySelector('canvas'),k);$('#shop').appendChild(el);
    el.onclick=()=>{
      sound('tap');
      if(g.selected>=0&&!g.towers[g.selected])build(g.selected,k);
      else if(g.money<prices[k])toast('还需 '+(prices[k]-g.money)+' 点能量');
      else choose(-1,g.build===k?-1:k);
    };
  });
  $('#sell').onclick=sell;$('#detail .close').onclick=()=>choose();
  $('#merge').onclick=()=>{const j=g.towers.findIndex((_,i)=>same(g.selected,i));if(j>=0)merge(j,g.selected)};
  $('#speed').onclick=()=>{
    sound('tap');g.speed=3-g.speed;$('#speed').textContent=g.speed+'×';$('#speed').classList.toggle('fast',g.speed===2);
  };
  const setMute=()=>{
    audio.mute(record.mute);$('#sound').innerHTML=svg(record.mute?'muted':'audio');$('#sound').setAttribute('aria-label',record.mute?'开启声音':'静音');
  };
  setMute();$('#sound').onclick=()=>{record.mute=!record.mute;setMute();storage.save();sound('tap')};
  $('#pause').onclick=()=>menu();$('#buffs').onclick=()=>menu(true);
  $('#start').onclick=start;$('#emp').onclick=emp;
  $('#auto').onclick=()=>{
    g.auto=!g.auto;$('#auto').setAttribute('aria-pressed',g.auto);sound('tap');
    if(g.auto&&g.mode==='ready'){g.timer=1.6;toast('自动出波已开启',1.2)}
  };
  document.addEventListener('pointerdown',audio.unlock,{capture:true,passive:true});
  document.addEventListener('keydown',e=>{
    audio.unlock();
    if(e.key==='Escape'&&!e.repeat){
      if(['list','pause','restart'].includes(g.modal))closeModal();
      else if(!g.modal)menu();
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.mode==='combat'&&!g.modal)menu()});
  Art.resize();reset();
  new ResizeObserver(()=>{Art.resize();Art.paint(g)}).observe(canvas);
  document.fonts.ready.then(()=>Art.paint(g));
  let last=performance.now(),hud=0;
  function frame(now){
    const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
    if(!g.modal){
      visuals(dt);
      let left=dt*g.speed;
      while(left>0&&!g.modal){let step=Math.min(1/60,left);simulate(step);left-=step}
      if((hud-=dt)<=0){hud=.09;updateHUD()}
      Art.paint(g);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
init();
