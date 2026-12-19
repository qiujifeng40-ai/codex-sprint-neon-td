'use strict';
const Art = (() => {
  const tau = Math.PI * 2, pi = Math.PI, W = 390, H = 540;
  const colors = ['#32f6ff','#ff54d9','#70baff','#ffbf34'];
  const rgb = ['50,246,255','255,84,217','112,186,255','255,191,52'];
  const dark = ['#017aaa','#ac1fa1','#305bc9','#e96800'];
  const pads = [[49,132],[130,132],[211,132],[291,132],[100,270],[181,270],[262,270],[343,270],[49,408],[130,408],[211,408],[291,408]];
  const route = [[46,60],[295,60],[345,110],[345,153],[296,202],[96,202],[44,254],[44,286],[96,338],[294,338],[345,389],[345,430],[295,480],[48,480]];
  let length = 0;
  const rails = route.slice(1).map(([x,y],i)=>{
    const [px,py]=route[i],dx=x-px,dy=y-py,d=Math.hypot(dx,dy);
    length+=d;
    return {x:px,y:py,dx:dx/d,dy:dy/d,a:Math.atan2(dy,dx),start:length-d,end:length};
  });
  function position(s){
    const r=rails.find(r=>r.end>=s)||rails.at(-1);
    return {x:r.x+r.dx*(s-r.start),y:r.y+r.dy*(s-r.start),a:r.a};
  }
  const canvas = document.querySelector('#field'), main=canvas.getContext('2d',{alpha:false});
  const layer = document.createElement('canvas');
  let c=main, sx,sy,landscape=false,time=0, motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cache=new Map();
  function line(points,stroke,w=1,close=false,fill){
    c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(close)c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke&&w){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  function face(points,fill,stroke,w=1){line(points,stroke,w,true,fill)}
  function arc(x,y,r,color,w=1,a=0,b=tau,fill){
    c.beginPath();c.arc(x,y,r,a,b);
    if(fill){c.fillStyle=fill;c.fill()}
    if(color){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  }
  function disk(x,y,r,col){arc(x,y,r,null,0,0,tau,col)}
  function poly(n,r,rot,fill,stroke,w=1){
    const a=[];for(let i=0;i<n;i++){const t=rot+i*tau/n;a.push(Math.cos(t)*r,Math.sin(t)*r)}
    face(a,fill,stroke,w);
  }
  function gradient(x,y,u,v,...a){
    const g=c.createLinearGradient(x,y,u,v);a.forEach((color,i)=>g.addColorStop(i/(a.length-1),color));return g;
  }
  function glow(x,y,r,col,strength=1){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(.35,col+'88');g.addColorStop(1,col+'00');
    c.save();c.globalAlpha*=strength;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  function shine(x,y,size,col='#e8ffff'){
    face([x,y-size,x+size*.18,y-size*.15,x+size*.72,y,x+size*.18,y+size*.15,x,y+size,x-size*.18,y+size*.15,x-size*.72,y,x-size*.18,y-size*.15],col);
  }
  function repeat(n,fn,offset=0){
    c.save();c.rotate(offset);for(let i=0;i<n;i++){fn(i);c.rotate(tau/n)}c.restore();
  }
  function local(x,y,a,scale,fn){
    c.save();c.translate(x,y);if(a)c.rotate(a);if(scale!==1)c.scale(scale,scale);fn();c.restore();
  }
  // Compensate non-square canvas scaling on short and extra-tall screens.
  function station(x,y,a,scale,fn){
    const dx=landscape?sy:sx,dy=landscape?sx:sy,aspect=dx/dy;
    if(Math.abs(aspect-1)<.06)return local(x,y,a,scale,fn);
    c.save();c.translate(x,y);c.scale(scale/Math.sqrt(aspect),scale*Math.sqrt(aspect));
    if(a)c.rotate(a);fn();c.restore();
  }
  function sprite(name,size,fn){
    let m=cache.get(name);
    if(!m){
      m=document.createElement('canvas');m.width=m.height=size*3;
      const old=c;c=m.getContext('2d');c.setTransform(3,0,0,3,size*1.5,size*1.5);
      c.lineJoin='round';c.lineCap='round';fn();c=old;cache.set(name,m);
    }
    c.drawImage(m,-size/2,-size/2,size,size);
  }
  function label(str,x,y,size,color,weight=800){
    c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+size+'px Sector,Arial,"Noto Sans CJK SC",sans-serif';
    c.fillStyle=color;c.lineWidth=2.8;c.strokeStyle='#02071ee0';c.strokeText(str,x,y);c.fillText(str,x,y);
  }
  function background(){
    let seed=8554;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    c.fillStyle=gradient(0,0,210,H,'#060913','#0b1124','#070e1f');c.fillRect(0,0,W,H);
    // A faint star nursery and two shaded planetary limbs behind the circuit.
    glow(352,100,245,'#2b3085',.35);glow(18,410,240,'#1a427b',.34);
    for(let i=0;i<160;i++){
      const y=rand()*590-25,x=120+160*Math.cos(y*.012)+rand()*154-77;
      glow(x,y,rand()*47+18,rand()>.38?'#453483':'#1759a4',.055);
    }
    function planet(x,y,r,col,night,angle){
      local(x,y,angle,1,()=>{
        c.save();c.globalAlpha=.42;glow(0,0,r*1.55,col,.43);
        const g=c.createRadialGradient(-r*.4,r*.36,r*.2,-r*.22,r*.26,r*1.31);
        g.addColorStop(0,'#060a1c');g.addColorStop(.66,night);g.addColorStop(.91,col+'a0');g.addColorStop(.99,col);g.addColorStop(1,'#a0bfff');
        disk(0,0,r,g);c.save();c.clip();
        for(let i=0;i<55;i++){
          const y=rand()*r*2-r;
          c.beginPath();c.moveTo(-r,y);c.quadraticCurveTo(0,y+r*.32,r,y);c.strokeStyle=rand()>.4?col+'22':'#06071b44';c.lineWidth=rand()*3;c.stroke();
        }
        c.restore();c.scale(1,.21);
        for(let i=0;i<9;i++)arc(0,0,r*(1.46+.075*i),col+(i===1||i===7?'aa':'59'),i===2?5:2,-.88,pi+.92);
        c.restore();
      });
    }
    planet(373,248,57,'#837aff','#201c52',-.52);planet(-5,488,41,'#37b2ff','#0d2050',.32);
    for(let i=0;i<710;i++){
      const x=rand()*W,y=rand()*H,k=rand();
      c.globalAlpha=rand()*.68+.13;
      if(k>.97){glow(x,y,5,'#56c7ff',.73);shine(x,y,2.7,'#ddfaff')}
      else disk(x,y,k*.87+.12,rand()>.52?'#9daeff':'#5bd7ff');
    }
    c.globalAlpha=1;
    for(let i=-10;i<=10;i++){
      line([195+i*26,0,195+i*37,H],'#528dcb16',.65);
    }
    for(let y=-15;y<H;y+=26+y/54)line([0,y,W,y],'#528dcb16',.65);
    for(let i=0;i<58;i++){
      const x=rand()*W,y=rand()*H;
      local(x,y,pi/4,1,()=>{line([-2,0,2,0],'#679fed55',.7);line([0,-2,0,2],'#679fed55',.7)});
    }
    for(let j=0;j<4;j++){
      c.save();if(j%2){c.translate(W,0);c.scale(-1,1)}if(j>=2){c.translate(0,H);c.scale(1,-1)}
      for(let i=0;i<11;i++){
        const x=rand()*30,y=rand()*250,d=rand()*66,t=rand()*18+3;
        line([0,y,x,y,x+t,y+t,x+t+d,y+t],'#4f94ec33',.7);disk(x+t+d,y+t,1.35,'#539cff5a');
      }
      c.restore();
    }
    const track=route.flat(),stroke=(color,w)=>line(track,color,w);
    c.lineJoin='round';c.lineCap='butt';
    c.save();c.shadowBlur=20*sx;c.shadowColor='#266cff';
    stroke('#132653',33);c.restore();
    stroke('#304c86',34);stroke('#0b1738',32);
    c.setLineDash([14,3,4,45,26,70]);stroke('#6284eecc',32);c.setLineDash([]);
    stroke('#07142e',29);
    const neon=gradient(15,0,315,H,'#fe6183','#7885ff','#31ccff','#439aff','#9b78ff','#46f7ff');
    stroke(neon,26);
    stroke('#132852',23);
    c.save();c.globalAlpha=.35;stroke(neon,22);c.restore();
    stroke('#10204a',19);
    stroke(gradient(0,0,W,H,'#241f48','#112b56','#182950','#1b214b','#103552'),17);
    c.setLineDash([1,4]);stroke('#97bcff13',17);c.setLineDash([]);
    c.setLineDash([3,5]);stroke('#61aeef70',1);c.setLineDash([]);
    // Light strips ride the rails on the inside of each corner.
    for(let i=1;i<route.length-1;i++){
      const [x,y]=route[i],a=rails[i-1],b=rails[i];
      for(const v of [-1,1]){
        const p=[x-a.dx*10-a.dy*12.4*v,y-a.dy*10+a.dx*12.4*v,x-(a.dy+b.dy)*7.24*v,y+(a.dx+b.dx)*7.24*v,x+b.dx*10-b.dy*12.4*v,y+b.dy*10+b.dx*12.4*v];
        line(p,'#94d5ff',1.35);
      }
    }
    c.lineCap='round';
  }
  function pathEnergy(){
    const offset=(time*29)%76;
    for(let s=offset;s<length-22;s+=76){
      if(s<28)continue;const p=position(s);
      local(p.x,p.y,p.a,1,()=>{
        c.globalAlpha=.52+.27*Math.sin(time*2-s*.026);
        sprite('arrow',26,()=>{
          glow(0,0,12,'#23b7ff',.55);
          line([-6,-4,-2,0,-6,4],'#44baff',2.3);
          line([0,-4,4,0,0,4],'#a4faff',2.3);
        });
      });
    }
    for(let i=0;i<10;i++){
      const s=(time*75+i*length/10)%length,p=position(s);
      local(p.x,p.y,p.a,1,()=>{
        const y=i%2?-12.25:12.25;
        sprite('spark'+i%2,36,()=>{glow(0,y,5,'#56c9ff',.75);line([-8,y,0,y],gradient(-8,y,0,y,'#65e8ff00','#d8ffff'),1.8)});
      });
    }
  }
  function gate(){
    station(...route[0],0,1,()=>{
      sprite('rift',106,()=>{
        glow(0,0,53,'#ff093e',.47);
        arc(0,0,27,'#80223f',2,0,tau,'#160f28');
        repeat(8,i=>{
          face([-8,-23,-11,-29,-7,-32,7,-32,11,-29,8,-23],'#541531','#ff4067',1.1);
          line([-5,-29,5,-29],'#ffc2c7',1.2);
          if(i%2===0)face([-4,-33,0,-38,4,-33],'#ff3f63');
        },pi/8);
        disk(0,0,23,'#ff1646');disk(0,0,21,'#460e2d');
        glow(0,0,24,'#ff2368',.88);disk(0,0,12,'#18051b');
      });
      c.rotate(time*1.14);
      sprite('riftSwirl',76,()=>{
        repeat(4,()=>{
          c.beginPath();c.moveTo(-8,-20);c.bezierCurveTo(8,-25,28,-10,13,9);c.bezierCurveTo(18,-8,8,-18,-8,-20);c.fillStyle='#ff768a';c.fill();
          arc(0,0,15,'#ff3965',1.8,-.75,.44);arc(0,0,9,'#ff4b75',1,-.55,.11);
          arc(0,0,24,'#ffe2d6',2,-.4,.02);disk(29,-15,1.4,'#ff9d91');
        });
      });
      c.rotate(-time*2);poly(4,6,0,'#ff446633','#ff828e');poly(4,3,0,'#ff416d');
    });
  }
  function core(){
    station(...route.at(-1),0,1,()=>{
      sprite('citadel',114,()=>{
        glow(0,0,57,'#00eeff',.46);poly(6,34,pi/6,'#0c2351','#42c4ed',2);
        poly(6,30,pi/6,'#164672','#071635',3);arc(0,0,23,'#67faff',1,0,tau,'#113056');
        repeat(6,()=>{
          face([-13,-27,-7,-31,7,-31,13,-27,9,-24,-9,-24],'#196b9e','#36e2fa');
          line([-6,-28,6,-28],'#bcffff',1.8);
          face([-7,-32,0,-38,7,-32],'#5cfff3');
        });
        glow(0,0,28,'#21eeff',.72);
      });
      local(0,0,time*.52,1,()=>{repeat(3,()=>arc(0,0,21,'#baffff',1.5,0,1.35))});
      local(0,Math.sin(time*2.4)*1.4,0,1,()=>{
        sprite('gem',55,()=>{
          poly(6,16,pi/6,'#22f8ff','#e2ffff',1.8);
          face([-13.6,-8,0,0,0,15,-13.6,7],'#0cb4ec');
          face([0,0,13.6,-8,13.6,7,0,15],'#1176d1');
          face([-13.6,-8,0,0,13.6,-8,0,-15],'#adffff');
          line([-13.6,-8,0,0,13.6,-8],'white',1.4);line([0,0,0,15],'#a0ffff',1.3);
          shine(-7,-9,7);
        });
      });
      for(let i=0;i<7;i++){let t=i*2.4+time*.7;disk(Math.cos(t)*39,Math.sin(t)*39,1,'#72fff7')}
    });
  }
  function pad(on,kind){
    sprite('pad'+on+kind,64,()=>{
      const col=on?(colors[kind]||'#67ffff'):'#5a91cf';
      glow(0,0,32,col,on?.3:.08);
      poly(6,23.5,0,'#08132a','#1c3658',1.6);
      poly(6,21,0,'#10203fec',col+'a6',1.15);
      poly(6,17.7,0,'#142947','#38527a',.8);
      repeat(6,()=>{line([-4,-18.3,4,-18.3],on?'#ddffff':'#83bafa',1.7)},0);
      line([0,-6.2,0,6.2],on?'#fff':'#86b2df',2.25);line([-6.2,0,6.2,0],on?'#fff':'#86b2df',2.25);
    });
  }
  // Each weapon has a different silhouette and light direction, shared with the build bar.
  function glyph(k){
    const col=colors[k],d=dark[k];
    glow(0,0,28,col,.46);
    if(k===0){
      face([-17,14,-10,-6,-6,-8,-10,8,0,15,10,8,6,-8,10,-6,17,14,8,12,0,17,-8,12],'#078cc1','#6dffff',1);
      face([0,-20,14,10,0,5,-14,10],gradient(-10,8,5,-7,'#11c5ff','#49fff1','#86ffff'),'#cdffff',1.3);
      face([0,-14,0,4,-10,7],'#00b6e1');
      face([0,-9,6,4,0,2,-6,4],'#003567');
      face([0,-3,2,1,-2,1],'#deffff');
      face([-6,9,0,7,6,9,0,13],'#69ffff');
    }else if(k===1){
      repeat(2,()=>{face([-13,-10,-18,0,-13,10,-20,2,-20,-2],'#fe54dc','#ffc9ff',.8)});
      face([0,-20,15.5,0,0,20,-15.5,0],gradient(0,-20,0,20,'#ffefff','#ff52e7','#cb21b7'),'#fff1ff',1.3);
      face([0,-16,-12,0,0,-5,12,0],'#c622ab');face([0,16,-12,0,0,5,12,0],'#8c138b');
      face([0,-13,9,0,0,13,-9,0],d,'#ffaff9',1.1);
      face([0,-9,5,0,0,9,-5,0],'#fff1ff');shine(0,0,7);shine(6,-11,4);
    }else if(k===2){
      poly(6,19,pi/6,'#4e8eff','#ccfaff',1.6);poly(6,15.5,pi/6,'#1d4eae','#173f98',1.4);
      repeat(6,()=>{
        face([0,-19,4,-13,0,-10,-4,-13],'#a9e9ff');
        face([0,-13,1.55,-5,0,0,-1.55,-5],'#e8ffff');
        line([-4,-10,0,-7,4,-10],'#83d6ff',1.45);
      });
      poly(6,4,0,'#d6ffff');shine(-9,-10,3.5);
    }else{
      repeat(2,()=>{
        face([-6,-16,-14,-12,-19,-2,-14,11,-10,11,-14,-1,-10,-10],'#ff9814','#ffe775',1);
        line([-11,-7,-13,0,-10,5],'#fff289',1.1);
      });
      face([2,-19,12,-19,3,-4,13,-4,-8,20,-3,4,-13,4],gradient(0,-15,4,15,'#fffec4','#ffe43c','#ff8410'),'#fff5b1',1.15);
      face([1,-4,-6,1,8,-2,-4,13,-2,4,-10,3],'#ff9f06');
      shine(3,-11,3.5);
    }
  }
  function turret(k,lv,angle,flash=0,ghost=false){
    const col=colors[k],d=dark[k];
    if(ghost)c.globalAlpha*=.58;
    sprite('base'+k+lv,84,()=>{
      glow(0,0,40,col,.27);disk(0,2,24,'#02081a');
      poly(8,24,pi/8,'#0c172a',col,1.15);
      poly(8,21,pi/8,gradient(-14,-20,10,18,'#597297','#122845','#293c5b'),'#070f25',1.7);
      repeat(8,i=>{
        face([-6,-21,-4,-23,4,-23,6,-21,4,-17,-4,-17],i%2?d:'#253652','#0a1631');
        if(i%2||lv>1)line([-3,-21,3,-21],col,2);
      });
      arc(0,0,17.7,col+'b8',1.45,0,tau,'#070d24');
      if(lv>=2){
        arc(0,0,26,col,1.6);arc(0,0,28,col+'71',.8);
        repeat(lv===2?4:lv===3?6:8,()=>{
          face([-5,-24,0,lv===2?-30:-34,5,-24],d,col,1.4);face([-2,-26,0,-30,2,-26],'#fff')
        },pi/4);
      }
      if(lv===4)repeat(4,()=>{shine(0,-33,7);line([-6,-29,0,-37,6,-29],col,1.7)});
    });
    if(lv>1){
      local(0,0,time*(lv*.44),1,()=>{
        repeat(3,()=>{arc(0,0,25.5,'#f0ffff',1.55,0,.6);if(lv>=3)shine(0,29,lv===3?4:6)});
      });
    }
    local(0,0,k===0?angle+pi/2:0,.84+(lv-1)*.092,()=>sprite('weapon'+k,62,()=>glyph(k)));
    if(flash>0){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,flash*6);
      local(Math.cos(angle)*15,Math.sin(angle)*15,angle,1,()=>sprite('bang'+k,33,()=>{glow(0,0,16,col,.78);shine(0,0,8)}));c.restore();
    }
    local(14+(lv-1)*1.3,16,landscape?pi/2:0,1,()=>{
      sprite('level'+k+lv,25,()=>{
        c.beginPath();c.roundRect(-9,-8,18,16,5);c.fillStyle='#050c1d';c.fill();c.strokeStyle=col;c.lineWidth=1.15;c.stroke();
        label(String(lv),0,.8,10.5,'#fff',900);
      });
    });
  }
  function enemy(e){
    const k=e.kind,col=e.col,r=e.r;
    station(e.x,e.y,k==='rush'?e.a:k==='boss'?time*.38:0,1,()=>{
      sprite('bad'+k,Math.ceil(r*4),()=>{
        glow(0,0,r*2,col,.5);
        if(k==='boss'){
          poly(8,27,0,'#440e2b','#ff3b63',2);
          repeat(8,()=>{
            face([-10,-17,-6,-28,0,-32,6,-28,10,-17,0,-21],'#a11439','#ff7493',1.4);
            face([-4,-24,0,-29,4,-24,0,-21],'#ffdcbd');
          });
          poly(8,19,pi/8,'#300927','#ffb054',1.6);
          repeat(3,()=>{local(0,-10,0,1,()=>{poly(4,6,0,'#ff395e','#ffd8b0',1.5);disk(0,0,2,'#fff')})});
          shine(0,0,7);
        }else if(k==='rush'){
          face([-r,-r*.76,r,0,-r,r*.76,-r*.4,0],'#f35716','#ffcf5e',1.5);
          face([-r*.48,-r*.36,r*.56,0,-r*.48,r*.36,0,0],'#fff6bd');
        }else if(k==='armor'){
          poly(6,r,0,'#661a40',col,1.75);poly(6,r*.72,0,'#de4058','#ffb590',1);
          face([-6,-4,0,-2,6,-4,4,3,0,7,-4,3],'#62203e','#ffd2a2',1);
        }else if(k==='split'){
          poly(4,r,0,'#541377',col,1.6);
          face([-r*.72,0,-1,-6,-1,6],'#ff89ed');face([r*.72,0,1,-6,1,6],'#ff67c3');
        }else{
          poly(4,r,0,'#ab163d',col,1.5);face([-r*.75,0,0,-r*.75,r*.75,0,0,-2],'#ff9e8d');
          poly(4,r*.47,0,'#ff4260','#ff8e89',.8);poly(4,r*.21,0,'#ffefcc');
        }
      });
      if(e.shield>0)poly(k==='boss'?12:6,r+3,time*.7,'#ff963326','#ffbc51',1.5);
      if(e.flash>0){c.globalAlpha=Math.min(1,e.flash*9);poly(k==='rush'?3:k==='armor'?6:k==='boss'?8:4,r,0,'white');c.globalAlpha=1}
      if(e.chill>0||e.stun>0){
        const ice=e.chill>0?'#96ebff':'#dfaeff';
        poly(6,r+2,pi/6,ice+'35',ice,1);
        repeat(3,()=>face([0,r+6,-2,r-1,2,r-1],ice),time);
      }
    });
    if(k!=='boss'&&(e.hp<e.max||e.shield>0)){
      station(e.x,e.y,landscape?pi/2:0,1,()=>{
        const w=r*1.6+3;
        c.fillStyle='#180d26';c.fillRect(-w/2-1,-r-7,w+2,4);
        c.fillStyle=e.shield>0?'#ffca62':e.chill>0?'#7ffbff':'#ff6675';c.fillRect(-w/2,-r-6,w*(e.hp/e.max),2);
      });
    }
  }
  function effect(f){
    const p=1-f.t/f.life,col=f.col;
    c.save();c.globalAlpha=Math.min(1,(1-p)*(f.type==='ice'?2.6:2));
    if(f.type==='laser'||f.type==='chain'||f.type==='trail'){
      const a=f.path,w=f.w||2;
      c.globalCompositeOperation='lighter';
      line(a,col+'2d',w*4.6);line(a,col+'99',w*2);line(a,col,w*1.14);line(a,'#fffbff',w*.5);
      if(f.type==='chain'&&f.branch)line(f.branch,col+'aa',1);
      for(let i=2;i<a.length;i+=2){
        if(f.type==='chain'&&i<a.length-2&&i%10!==0)continue;
        local(a[i],a[i+1],p,1,()=>sprite('hit'+col,34,()=>{glow(0,0,16,col,.75);shine(0,0,8)}));
      }
    }else if(f.type==='ring'||f.type==='ice'||f.type==='emp'){
      const r=3+f.r*(1-Math.pow(1-p,f.type==='ice'?1.7:2.2));
      c.translate(f.x,f.y);
      const g=c.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,col+'04');g.addColorStop(.7,col+'15');g.addColorStop(1,col+'59');
      arc(0,0,r,col,f.type==='emp'?4:1.45,0,tau,g);
      arc(0,0,r*.87,col+'80',1.1);
      if(f.type==='ice'){
        repeat(12,i=>{
          const k=i%2?.81:1;
          face([-2.7,r*k-6,0,r*k+7,2.7,r*k-6,0,r*k-13],'#42adff','#e1fbff',.85);
          face([0,r*k+6,2.6,r*k-6,0,r*k-12],'#adf7ff');
          line([0,r*k-11,0,r*k-20],col,.9);
        },p*.4);
      }else if(f.type==='emp'){
        arc(0,0,r*.65,'#fff',2);
        repeat(24,()=>{line([0,r,0,r*.79],'#edddff',1.7);shine(0,r,7)},p);
      }
    }else if(f.type==='merge'){
      c.translate(f.x,f.y);
      const r=80*Math.pow(1-p,2)+21;
      c.globalCompositeOperation='lighter';
      glow(0,0,62,col,.32);arc(0,0,r,col,1.6);
      repeat(12,i=>{
        arc(0,0,r+6,'#fff',1,0,.24);
        shine(0,r,i%2?4:7,col);
        line([0,r+7,0,r+13+i%3*6],col,1.55);
      },p*1.9);
    }else if(f.type==='text'){
      station(f.x,f.y-p*32,landscape?pi/2:0,1,()=>{label(f.text,0,0,f.size||12,col,900)});
    }
    c.restore();
  }
  function area(x,y,r,col){
    c.save();c.translate(x,y);arc(0,0,r,col+'c3',1.25,0,tau,col+'12');
    c.setLineDash([3,6]);arc(0,0,r-4,col+'7f',1,time,tau+time);c.restore();
  }
  function paint(g){
    time=motion?g.time:0;c=main;
    c.setTransform(1,0,0,1,0,0);c.drawImage(layer,0,0);transform();
    if(g.shake>0&&motion)c.translate(g.jx,g.jy);
    c.lineCap='round';c.lineJoin='round';
    pathEnergy();gate();core();
    const pick=g.towers[g.selected],src=g.drag?.from??g.selected,from=g.towers[src];
    if(g.selected>=0&&g.range)area(...pads[g.selected],g.range,colors[pick?.k??g.build]||'#5cdcff');
    pads.forEach(([x,y],i)=>station(x,y,0,1,()=>{
      const t=g.towers[i];
      if(!t)pad(g.build>=0||g.selected===i,g.build);
      if((g.selected===i&&!g.drag)||(from&&src!==i&&from.lv<4&&from.k===t?.k&&from.lv===t.lv)){
        const col=src===i?colors[t?.k??g.build]||'#7affff':'#76ffab';
        const r=28+(t?.lv||0)*2+Math.sin(time*5)*1.4;
        arc(0,0,r,col,.85,0,tau,col+'10');
        repeat(4,()=>arc(0,0,r,col,2.8,0,.56),time*1.5);
      }
    }));
    for(const f of g.fx)if(['ice','emp','ring'].includes(f.type))effect(f);
    for(const e of g.enemies)enemy(e);
    g.towers.forEach((t,i)=>{if(t)station(...pads[i],0,1,()=>turret(t.k,t.lv,t.a,t.flash,g.drag?.from===i))});
    for(const f of g.fx)if(['laser','chain','trail','merge'].includes(f.type))effect(f);
    for(const b of g.bullets)local(b.x,b.y,b.a,1,()=>sprite('bullet',32,()=>{
      glow(0,0,8,'#0fffff',.72);face([-15,0,0,-2.2,2,0,0,2.2],'#33faff');line([-5,0,1,0],'white',1.5);
    }));
    for(const p of g.bits){
      c.save();c.translate(p.x,p.y);c.rotate(p.a);c.globalAlpha=Math.min(1,p.t*4);
      if(p.kind)face([p.r*1.5,0,-p.r,p.r*.72,-p.r*.6,-p.r*.85],p.col);
      else{c.fillStyle=p.col;c.fillRect(-p.r,-p.r*.55,p.r*2,p.r*1.1)}c.restore();
    }
    for(const f of g.fx)if(f.type==='text')effect(f);
    if(g.drag&&from)station(g.drag.x,g.drag.y,0,1.2,()=>turret(from.k,from.lv,from.a));
    if(g.flash>0&&motion){c.fillStyle='rgba(189,163,255,'+g.flash+')';c.fillRect(0,0,W,H)}
  }
  function transform(){
    if(landscape)c.setTransform(0,-sy,sx,0,0,canvas.height);
    else c.setTransform(sx,0,0,sy,0,0);
  }
  function resize(){
    const box=canvas.getBoundingClientRect(),ratio=Math.min(3,Math.max(devicePixelRatio||1,1.5));
    landscape=box.width>box.height*.99&&matchMedia('(orientation:landscape) and (max-height:700px)').matches;
    canvas.width=layer.width=Math.round(box.width*ratio);canvas.height=layer.height=Math.round(box.height*ratio);
    sx=canvas.width/(landscape?H:W);sy=canvas.height/(landscape?W:H);
    c=layer.getContext('2d');transform();background();c=main;
  }
  function coords(x,y){
    const r=canvas.getBoundingClientRect(),u=(x-r.x)/r.width,v=(y-r.y)/r.height;return landscape?[W*(1-v),H*u]:[W*u,H*v];
  }
  function icon(el,k){
    const old=c;el.width=250;el.height=160;c=el.getContext('2d');
    c.setTransform(3.12,0,0,3.12,125,82);c.lineJoin='round';c.lineCap='round';
    repeat(2,()=>{line([-24,-5,-27,0,-24,5],colors[k]+'83',1.2);line([-29,-3,-31,0,-29,3],colors[k]+'4a',1)});
    glyph(k);c=old;
  }
  function cardIcon(el,id,col){
    const old=c;el.width=el.height=220;c=el.getContext('2d');c.setTransform(3,0,0,3,110,110);
    c.lineCap=c.lineJoin='round';
    glow(0,0,36,col,.35);poly(6,30,pi/6,col+'11',col+'84',1.5);poly(6,26,pi/6,'#0a1431',col+'b8');
    repeat(6,()=>{line([0,27,0,31],col,2);shine(0,30,2.7)});
    if(id<4)glyph(id);
    else{
      glow(0,0,23,col,.4);
      const ln=(arr,w=2.7)=>line(arr,col,w),f=(arr)=>face(arr,col,'#efffff',1);
      switch(id){
        case 4:case 13:case 16:
          for(let y=-15;y<10;y+=10)f([-12,y+8,0,y,12,y+8,12,y+13,0,y+5,-12,y+13]);break;
        case 5:case 19:
          face([-12,15,-12,4,0,-4,12,4,12,15],null,col,2.6);ln([0,0,0,-15]);ln([-8,-9,0,-17,8,-9]);break;
        case 6:case 14:case 18:
          poly(6,15,pi/6,col+'33',col,2);f([-8,2,4,-13,1,-2,8,-2,-4,13,-1,2]);shine(11,-11,6);break;
        case 7:case 15:
          arc(0,0,16,col,2,0,pi*1.44);arc(0,0,12,col,1,pi,pi*2.4);f([4,-17,-11,3,-2,3,-5,17,11,-4,2,-4]);break;
        case 8:case 11:
          repeat(8,i=>face([-2,7,0,i%2?16:21,2,7],col));poly(4,8,0,'#fff',col);break;
        case 9:case 12:
          arc(0,0,13,col,2);repeat(4,()=>ln([0,8,0,18]));poly(4,5,0,'white',col);break;
        case 10:case 17:
          face([-14,-12,0,-16,14,-12,12,6,0,17,-12,6],col+'44',col,2);ln([-7,0,7,0],4);ln([0,-7,0,7],4);break;
        default:shine(0,0,18,col);
      }
    }
    c=old;
  }
  return {resize,paint,icon,cardIcon,pads,route,length,colors,rgb,position,coords,canvas};
})();
