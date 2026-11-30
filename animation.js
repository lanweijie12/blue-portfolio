(() => {
  'use strict';
  const canvas = document.getElementById('scene');
  const stage = document.getElementById('animation-stage');
  const pageRoot = stage.closest('[data-page]');
  const ctx = canvas.getContext('2d');
  const W = 1600, H = 900;
  let dpr = 1, started = performance.now(), previousT = 0;
  let sockPosition = null, heldItem = null, draggingSock = false;
  let sockFrame = {x:800,y:700,r:130};
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const mix = (a,b,p) => a+(b-a)*p;
  const easeOutCubic = x => 1-Math.pow(1-x,3);
  const easeInOutCubic = x => x<.5 ? 4*x*x*x : 1-Math.pow(-2*x+2,3)/2;
  const easeOutBack = x => { const c=1.35; return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2); };
  const palette = ['#ff9fbd','#ffca55','#8fddc1','#91d9f7','#b8a6ff','#ff8a84','#a8c7ff'];
  const resize = () => {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(r.width*dpr); canvas.height=Math.round(r.height*dpr);
  };
  new ResizeObserver(resize).observe(canvas); resize();

  function shaded(color,x,y,w,h){
    if(typeof color!=='string'||!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(color))return color;
    let hex=color.slice(1);if(hex.length===3)hex=hex.split('').map(v=>v+v).join('');
    const base=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
    const tint=(amount)=>'rgb('+base.map(v=>Math.round(v+(amount>=0?(255-v)*amount:v*amount))).join(',')+')';
    const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,tint(.20));g.addColorStop(.48,color);g.addColorStop(1,tint(-.10));return g;
  }
  function path(points, fill, stroke='#ffffff', sw=2) {
    ctx.beginPath(); points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath();
    if(fill){const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);ctx.fillStyle=shaded(fill,Math.min(...xs),Math.min(...ys),Math.max(1,Math.max(...xs)-Math.min(...xs)),Math.max(1,Math.max(...ys)-Math.min(...ys)));ctx.fill();}
    if(stroke&&stroke.toLowerCase()!=='#ffffff'&&stroke.toLowerCase()!=='#fff'&&stroke.toLowerCase()!=='white'){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function rr(x,y,w,h,r,fill,stroke=null,sw=2) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=shaded(fill,x,y,w,h);ctx.fill();
    if(stroke&&stroke.toLowerCase()!=='#ffffff'&&stroke.toLowerCase()!=='#fff'&&stroke.toLowerCase()!=='white'){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function circle(x,y,r,fill,stroke=null,sw=2) {
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=shaded(fill,x-r*.55,y-r*.7,r*1.45,r*1.5);ctx.fill();
    if(stroke&&stroke.toLowerCase()!=='#ffffff'&&stroke.toLowerCase()!=='#fff'&&stroke.toLowerCase()!=='white'){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function star(x,y,r1,r2,n=5,fill='#ffd660',stroke='#fff',sw=2) {
    const pts=[];for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,r=i%2?r2:r1;pts.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}path(pts,fill,stroke,sw);
  }
  function withSoftShadow() { ctx.shadowColor='rgba(108,118,149,.14)';ctx.shadowBlur=13;ctx.shadowOffsetY=7; }
  function face(pts,color) { path(pts,color,'rgba(255,255,255,.65)',1.4); }

  function drawSock(x,y,s,rot,open=1,crumple=0,resting=false) {
    ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(s,s);
    // Soft oval shadow keeps the white sock readable on the white stage.
    if(!resting){ctx.save();ctx.translate(3,137);ctx.scale(1.35,.22);ctx.globalAlpha=.13;ctx.fillStyle='#9aaac2';ctx.beginPath();ctx.arc(0,0,65,0,Math.PI*2);ctx.fill();ctx.restore();}
    ctx.shadowColor='rgba(118,139,166,.15)';ctx.shadowBlur=17;ctx.shadowOffsetY=8;
    ctx.beginPath();
    ctx.moveTo(-36,-123);ctx.quadraticCurveTo(-53,-122,-53,-99);ctx.lineTo(-51,30);
    ctx.quadraticCurveTo(-49,61,-72,80);ctx.quadraticCurveTo(-95,99,-79,119);
    ctx.quadraticCurveTo(-62,139,-31,132);ctx.quadraticCurveTo(20,121,91,94);
    ctx.quadraticCurveTo(121,83,111,59);ctx.quadraticCurveTo(102,35,78,41);
    ctx.lineTo(25,57);ctx.quadraticCurveTo(8,61,8,35);ctx.lineTo(5,-99);
    ctx.quadraticCurveTo(5,-122,-17,-124);ctx.closePath();
    const body=ctx.createLinearGradient(-60,-120,80,120);body.addColorStop(0,'#ffffff');body.addColorStop(.58,'#ffffff');body.addColorStop(1,'#f5f8fc');ctx.fillStyle=body;ctx.fill();ctx.shadowColor='transparent';
    ctx.lineWidth=3;ctx.strokeStyle='#e8edf4';ctx.stroke();
    // Gentle planar folds, with a barely-there cool tint.
    ctx.globalAlpha=.55;
    face([[-48,-50],[-16,-67],[2,-44],[-5,7],[-39,1]],'#f3eff9');
    face([[13,44],[37,48],[70,40],[47,65],[12,68]],'#f1edf8');
    ctx.globalAlpha=.8;ctx.strokeStyle='#e1e8f1';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-44,-36);ctx.quadraticCurveTo(-22,-26,-13,-8);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-41,13);ctx.quadraticCurveTo(-26,25,-10,26);ctx.stroke();
    ctx.beginPath();ctx.moveTo(29,84);ctx.quadraticCurveTo(53,69,77,68);ctx.stroke();
    // Cuff and open top.
    ctx.fillStyle='#fbfcff';ctx.beginPath();ctx.roundRect(-54,-131,62,25,11);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#e7edf4';ctx.stroke();
    ctx.beginPath();ctx.ellipse(-23,-130,29,8,0,0,Math.PI*2);ctx.fillStyle='#f4f7fb';ctx.fill();ctx.strokeStyle='#e1e8f1';ctx.stroke();
    if(open>.15){ctx.beginPath();ctx.ellipse(-23,-130,22*open,5.6*open,0,0,Math.PI*2);ctx.fillStyle='#e7edf5';ctx.fill();ctx.beginPath();ctx.ellipse(-23,-131,15*open,3.6*open,0,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();}
    if(crumple>.05){ctx.globalAlpha=crumple*.65;ctx.strokeStyle='#d9cfe8';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-45,-93);ctx.quadraticCurveTo(-10,-75,0,-56);ctx.stroke();ctx.beginPath();ctx.moveTo(-45,-3);ctx.quadraticCurveTo(-5,-20,4,-3);ctx.stroke();}
    ctx.restore();
  }

  function drawBunny(){
    withSoftShadow();
    path([[-28,-20],[-48,-98],[-24,-110],[4,-35]],'#77d6a9','#fff',3);
    face([[-25,-39],[-40,-92],[-28,-98],[-12,-42]],'#a4ebc7');
    path([[9,-30],[18,-108],[43,-104],[35,-25]],'#69cc9d','#fff',3);
    face([[27,-39],[31,-94],[41,-93],[37,-40]],'#a8edc8');
    circle(0,13,43,'#82dbaf','#fff',3);face([[3,3],[37,9],[29,35],[3,48]],'#6bcb9c');
    ctx.strokeStyle='#557b68';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.arc(-15,7,6,Math.PI*1.12,Math.PI*1.88);ctx.stroke();ctx.beginPath();ctx.arc(15,7,6,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
    circle(-25,23,7,'#ffadbd');circle(25,23,7,'#ffadbd');path([[-4,20],[4,20],[0,25]],'#f58da7',null);circle(0,31,7,'#ec7294');circle(0,28,3,'#ffb2c5');
  }
  function drawMonster(){
    withSoftShadow();rr(-43,-43,86,86,21,'#ff9eb9','#fff',3);face([[-38,9],[-4,-1],[3,43],[-27,36]],'#ff84a7');
    circle(-17,-10,9,'#fff');circle(17,-10,9,'#fff');circle(-15,-9,3,'#57677a');circle(19,-9,3,'#57677a');
    rr(-20,10,40,25,10,'#8b3f63');rr(-14,10,9,9,3,'#fff');rr(5,10,9,9,3,'#fff');rr(-7,25,15,6,3,'#ff8daa');circle(-23,3,4,'#ffcbda');circle(25,3,4,'#ffcbda');
    rr(-30,40,16,13,6,'#f67f9f');rr(14,40,16,13,6,'#f67f9f');
  }
  function drawCat(){
    withSoftShadow();path([[-39,-7],[-43,-48],[-8,-29],[4,-29],[40,-50],[38,-7]],'#a9c8ff','#fff',3);
    face([[-37,-14],[-39,-39],[-18,-27]],'#d5e2ff');face([[17,-28],[36,-42],[34,-14]],'#d5e2ff');
    circle(0,11,43,'#cad8ff','#fff',3);face([[2,4],[38,11],[19,43],[-3,42]],'#b6c9f9');
    ctx.strokeStyle='#687c9e';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.arc(-15,8,6,Math.PI*1.1,Math.PI*1.9);ctx.stroke();ctx.beginPath();ctx.arc(15,8,6,Math.PI*1.1,Math.PI*1.9);ctx.stroke();
    circle(-24,23,7,'#f5aabe');circle(24,23,7,'#f5aabe');path([[-5,19],[5,19],[0,25]],'#f38fac',null);circle(0,31,8,'#ed7f9d');circle(0,28,3,'#fff1f2');
    ctx.beginPath();ctx.moveTo(-26,19);ctx.lineTo(-48,14);ctx.moveTo(-25,26);ctx.lineTo(-45,31);ctx.moveTo(26,19);ctx.lineTo(48,14);ctx.moveTo(25,26);ctx.lineTo(45,31);ctx.stroke();
  }
  function drawDino(){
    withSoftShadow();path([[-42,29],[-48,4],[-25,-19],[-15,-40],[23,-39],[37,-20],[47,-5],[38,28],[17,39],[-20,39]],'#81d9bd','#fff',3);
    path([[-41,7],[-61,19],[-43,25]],'#67c9a8','#fff',3);path([[-25,-17],[-27,-39],[-11,-25],[-3,-45],[11,-26],[21,-41],[30,-15]],'#ffcd6b','#fff',2);
    face([[0,2],[33,2],[27,26],[7,33]],'#a2e6cb');circle(25,-14,4,'#4d6579');circle(26,-15,1.4,'#fff');
    path([[-23,31],[-19,47],[-4,47],[-2,35]],'#69caa8','#fff',2);path([[17,32],[22,47],[37,45],[35,27]],'#69caa8','#fff',2);
  }
  function drawBear(){
    withSoftShadow();circle(-27,-30,18,'#d9b18b','#fff',3);circle(28,-30,18,'#d9b18b','#fff',3);circle(-27,-30,8,'#f3d7b9');circle(28,-30,8,'#f3d7b9');
    circle(0,8,47,'#e9c49d','#fff',3);face([[1,1],[37,10],[26,40],[0,45],[-14,23]],'#d9ad85');
    circle(-16,4,4,'#665b5b');circle(16,4,4,'#665b5b');circle(0,19,10,'#f6dfc6');circle(0,15,4,'#73616a');
    ctx.strokeStyle='#7f6b67';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,19);ctx.lineTo(0,25);ctx.quadraticCurveTo(-7,30,-11,25);ctx.moveTo(0,25);ctx.quadraticCurveTo(7,30,11,25);ctx.stroke();
  }
  function drawSlot(){
    withSoftShadow();rr(-40,-47,80,88,15,'#a99aff','#fff',3);face([[-36,-22],[-3,-40],[36,-25],[36,8],[-2,1]],'#bcb1ff');
    rr(-29,-23,58,36,8,'#fff4fc','#eeeaff',2);circle(-15,-5,7,'#ff9dbb');circle(0,-5,7,'#ffca58');circle(15,-5,7,'#77d9b0');
    rr(-25,20,50,10,4,'#8879e8');circle(0,25,3,'#fff');rr(-30,41,60,14,7,'#ffbbca');
  }
  function drawCar(){
    withSoftShadow();path([[-49,20],[-43,0],[-24,-2],[-7,-24],[24,-24],[39,-2],[48,5],[46,25],[-45,29]],'#ff8b9f','#fff',3);
    face([[-19,-5],[-4,-20],[17,-20],[28,-5]],'#bcecff');face([[0,-5],[17,-20],[28,-5]],'#91d9f3');
    rr(-40,5,80,12,5,'#ffb4c1');circle(-28,29,12,'#596a81','#fff',3);circle(29,29,12,'#596a81','#fff',3);circle(-28,29,5,'#dce7f5');circle(29,29,5,'#dce7f5');
    circle(43,10,4,'#fff1a8');
  }
  function drawCoin(){
    withSoftShadow();circle(0,0,43,'#ffc948','#fff',3);circle(0,0,33,'#ffdf75','#f4ad31',3);star(0,1,22,10,5,'#ffb52e','#ffe797',2);face([[-22,-27],[-8,-39],[6,-37],[-6,-29]],'#fff0ad');
  }
  function drawJoystick(){
    withSoftShadow();rr(-44,14,88,29,13,'#8ea1bd','#fff',3);face([[-37,21],[-6,17],[37,26],[26,38],[-26,37]],'#aab9d0');
    ctx.strokeStyle='#667d9b';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,15);ctx.lineTo(0,-17);ctx.stroke();circle(0,-24,18,'#ff91ac','#fff',3);face([[-10,-31],[0,-39],[11,-32],[3,-28]],'#ffc0d0');circle(-23,28,4,'#ffdb70');
  }
  function drawButton(){
    withSoftShadow();circle(0,0,39,'#ff9eb6','#fff',3);circle(0,2,29,'#ff789b','#f06789',2);face([[-24,-12],[-10,-29],[13,-29],[-5,-17]],'#ffc5d2');circle(-12,-13,4,'#fff');
  }
  function drawDice(){
    withSoftShadow();ctx.save();ctx.rotate(-.08);rr(-39,-39,78,78,15,'#fff','#e3e9f1',2);face([[-34,-31],[-2,-39],[35,-29],[1,-19]],'#fff9e9');
    [[-19,-18],[19,-18],[0,0],[-19,18],[19,18]].forEach(p=>circle(p[0],p[1],5,'#8ca4c4'));ctx.restore();
  }
  function drawTriangle(){
    withSoftShadow();path([[-42,34],[0,-39],[42,34]],'#ffd36b','#fff',3);face([[-1,-32],[37,29],[1,24]],'#ffbd55');face([[-34,28],[-2,-28],[-1,24]],'#ffe393');
  }
  function drawBall(){
    withSoftShadow();circle(0,0,38,'#8fd8f3','#fff',3);face([[-25,-26],[0,-38],[26,-24],[5,-5]],'#b9effa');face([[5,-5],[26,-24],[35,12],[10,34]],'#75c8e7');circle(-17,-19,6,'rgba(255,255,255,.7)');
  }
  function drawStar(){withSoftShadow();star(0,0,43,22,5,'#ffd45e','#fff',3);face([[-8,-33],[3,-18],[-5,-6],[-27,-15]],'#ffe698');}
  function drawCandy(){
    withSoftShadow();path([[-48,0],[-31,-17],[-31,-31],[-17,-31],[0,-43],[17,-31],[31,-31],[31,-17],[48,0],[31,17],[31,31],[17,31],[0,43],[-17,31],[-31,31],[-31,17]],'#ff9ab6','#fff',3);
    circle(0,0,27,'#fff1f5','#ffdce6',2);path([[-18,13],[-10,-15],[-1,-15],[-9,14]],'#91d9f1',null);path([[2,14],[10,-14],[19,-14],[10,14]],'#ffc84e',null);
  }
  function drawMarble(){withSoftShadow();circle(0,0,36,'#b7a3f6','#fff',3);face([[-22,-20],[0,-34],[25,-20],[5,-8]],'#ddd1ff');face([[5,-8],[25,-20],[30,11],[5,28]],'#9c86e9');circle(-14,-17,7,'rgba(255,255,255,.8)');}
  const painters={bunny:drawBunny,monster:drawMonster,cat:drawCat,dino:drawDino,bear:drawBear,slot:drawSlot,car:drawCar,coin:drawCoin,joystick:drawJoystick,button:drawButton,dice:drawDice,triangle:drawTriangle,ball:drawBall,star:drawStar,candy:drawCandy,marble:drawMarble};

  const kinds=['bunny','monster','cat','dino','bear','slot','car','coin','coin','coin','joystick','button','button','dice','dice','triangle','triangle','triangle','ball','ball','ball','star','star','star','candy','candy','marble','marble'];
  // Positions follow the supplied storyboard: a loose toy frame around a clean center.
  const stagePoint=(x,y)=>({x:x/326*W,y:y/178*H});
  const targetPoints=[
    [68,68],[261,43],[168,41],[298,73],[49,121],[66,144],[259,130],
    [111,111],[122,64],[221,92],[216,143],[246,154],[307,139],
    [299,112],[313,148],[86,150],[117,148],[239,35],
    [34,81],[231,137],[288,123],[136,42],[285,40],[174,72],
    [108,154],[130,127],[15,132],[178,25]
  ];
  const clusterPoints=[
    [145,94],[192,93],[164,99],[215,104],[163,142],[163,142],[163,142],
    ...Array.from({length:21},()=>[163,142])
  ];
  clusterPoints[21]=[137,54];
  const sizeByKind={bunny:225,monster:225,cat:205,dino:215,bear:215,slot:185,car:195,coin:112,joystick:180,button:130,dice:122,triangle:86,ball:112,star:155,candy:150,marble:110};
  const items=kinds.map((kind,i)=>({
    kind,target:stagePoint(...targetPoints[i]),cluster:stagePoint(...clusterPoints[i]),
    size:sizeByKind[kind]+(i%3)*5,seed:i*1.71+0.8,
    spin:(i%2?1:-1)*(3.2+(i%4)*.55),startRot:(i%5-2)*.16,
    delay:i<4||i===21?5.18:6.25+(i%6)*.18
  }));

  function drawBurst(t,cx,cy){
    const age=t-3.08;if(age<0||age>1.65)return;
    const p=clamp(age/1.65,0,1),alpha=(1-p)*.65,r=70+330*easeOutCubic(p);
    ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle='#f6ca75';ctx.lineWidth=4;ctx.setLineDash([9,13]);ctx.beginPath();ctx.ellipse(cx,cy,r,r*.52,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    for(let i=0;i<12;i++){const a=i*Math.PI/6+age*.12,rrr=120+210*p;star(cx+Math.cos(a)*rrr,cy+Math.sin(a)*rrr*.63,9*(1-p)+2,4*(1-p)+1,4,palette[i%palette.length],'rgba(255,255,255,.8)',1.5);}
    ctx.restore();
  }
  function drawSpecks(t){
    const age=t-6;if(age<0)return;
    ctx.save();for(let i=0;i<36;i++){
      const a=i*2.399,dist=(60+((i*47)%330))*Math.min(age/1.2,1),fade=age<5?Math.min(1,age/.5)*(1-age/5):0;
      if(fade<=0)continue;ctx.globalAlpha=fade*.6;star(800+Math.cos(a)*dist,500+Math.sin(a)*dist*.62,4+(i%3),2,4,palette[i%palette.length],null);
    }ctx.restore();
  }
  function drawRestingSock(x,y,s,open=1,crumple=0){
    ctx.save();ctx.globalAlpha=.14;ctx.fillStyle='#a7a1b4';ctx.beginPath();ctx.ellipse(x,y+52,220*s,20*s,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(x,y);ctx.scale(1,.56);ctx.rotate(-Math.PI/2);
    drawSock(0,0,s,0,open,crumple,true);ctx.restore();
  }
  function drawItem(item,t){
    const main=item.delay<6;
    let x,y,progress;
    if(main){
      const rise=easeInOutCubic(clamp((t-5.18)/.82,0,1));
      const scatter=easeInOutCubic(clamp((t-6.25)/3.05,0,1));
      x=mix(800,item.cluster.x,rise);y=mix(700,item.cluster.y,rise);
      x=mix(x,item.target.x,scatter);y=mix(y,item.target.y,scatter);progress=scatter;
    }else{
      const p=clamp((t-item.delay)/3.15,0,1);progress=p;
      const out=easeInOutCubic(p);x=mix(800,item.target.x,out);y=mix(705,item.target.y,out);
    }
    const float=clamp((t-10)/2,0,1);
    if(item.dragged){x=item.dragX;y=item.dragY;}
    else{x+=Math.sin(t*1.75+item.seed)*(2+5*(1-float));y+=Math.cos(t*1.95+item.seed)*(3+6*(1-float));}
    const rot=item.dragged?0:(item.startRot+item.spin)*Math.pow(1-progress,1.55)+Math.sin(t*1.15+item.seed)*.035*float;
    const a=clamp((t-item.delay)/.38,0,1),appear=a*a*(3-2*a), scale=(item.size/100)*appear*(.98+.025*Math.sin(t*2.1+item.seed));
    item.frame={x,y,r:Math.max(27,item.size*.53*appear),visible:appear>.35};
    ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(scale,scale);painters[item.kind]();ctx.restore();
  }

  function canvasPoint(event){
    const rect=canvas.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*W/rect.width,y:(event.clientY-rect.top)*H/rect.height};
  }
  function clampPoint(x,y,r=30){return {x:clamp(x,r,W-r),y:clamp(y,r,H-r)};}
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==undefined&&event.button!==0)return;
    const point=canvasPoint(event);
    const item=[...items].reverse().find(candidate=>candidate.frame&&candidate.frame.visible&&Math.hypot(point.x-candidate.frame.x,point.y-candidate.frame.y)<candidate.frame.r);
    if(item){
      heldItem=item;item.dragged=true;item.dragging=true;item.dragOffsetX=item.frame.x-point.x;item.dragOffsetY=item.frame.y-point.y;
      canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';event.preventDefault();return;
    }
    if(sockFrame&&Math.hypot(point.x-sockFrame.x,point.y-sockFrame.y)<sockFrame.r){
      draggingSock=true;sockPosition=sockPosition||{x:sockFrame.x,y:sockFrame.y};sockPosition.offsetX=sockFrame.x-point.x;sockPosition.offsetY=sockFrame.y-point.y;
      canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';event.preventDefault();
    }
  });
  canvas.addEventListener('pointermove',event=>{
    const point=canvasPoint(event);
    if(heldItem){const next=clampPoint(point.x+heldItem.dragOffsetX,point.y+heldItem.dragOffsetY,heldItem.frame?.r||30);heldItem.dragX=next.x;heldItem.dragY=next.y;return;}
    if(draggingSock&&sockPosition){const next=clampPoint(point.x+sockPosition.offsetX,point.y+sockPosition.offsetY,90);sockPosition.x=next.x;sockPosition.y=next.y;return;}
    const overItem=[...items].reverse().some(candidate=>candidate.frame&&candidate.frame.visible&&Math.hypot(point.x-candidate.frame.x,point.y-candidate.frame.y)<candidate.frame.r);
    const overSock=sockFrame&&Math.hypot(point.x-sockFrame.x,point.y-sockFrame.y)<sockFrame.r;
    canvas.style.cursor=overItem||overSock?'grab':'default';
  });
  const endDrag=event=>{
    if(heldItem)heldItem.dragging=false;heldItem=null;draggingSock=false;
    if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    canvas.style.cursor='grab';
  };
  canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);

  function draw(now){
    const t=Math.max(0,(now-started)/1000);
    if(pageRoot.hidden){previousT=t;requestAnimationFrame(draw);return;}
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
    if(t<3){
      const fall=clamp(t/2.85,0,1),impact=clamp((t-2.72)/.28,0,1);
      const bounce=t>2.72?Math.sin((t-2.72)*Math.PI*3)*Math.exp(-(t-2.72)*8):0;
      const y=mix(-220,700,easeOutCubic(fall))+bounce*28;
      const rot=Math.sin(t*2.7)*.23+t*.19;
      ctx.save();ctx.globalAlpha=.08+.12*fall;ctx.fillStyle='#8999b0';ctx.beginPath();ctx.ellipse(800,824,60+100*fall,9+10*fall,0,0,Math.PI*2);ctx.fill();ctx.restore();
      const sx=sockPosition?sockPosition.x:800+Math.sin(t*2.6)*22,sy=sockPosition?sockPosition.y:y;
      sockFrame={x:sx,y:sy,r:132};drawSock(sx,sy,1.02,rot,0.12,.75);
    } else if(t<6){
      const p=clamp((t-3)/3,0,1),pop=clamp((t-3.05)/.55,0,1);
      drawBurst(t,800,720);
      ctx.save();ctx.globalAlpha=.16*(1-p);ctx.fillStyle='#cdb9e8';ctx.shadowColor='rgba(169,144,206,.18)';ctx.shadowBlur=35;
      ctx.beginPath();ctx.ellipse(800,724,92+210*easeOutCubic(pop),28+38*easeOutCubic(pop),0,0,Math.PI*2);ctx.fill();ctx.restore();
      const y=755+Math.sin((t-3)*8)*20*Math.exp(-(t-3)*.85);
      const sx=sockPosition?sockPosition.x:800,sy=sockPosition?sockPosition.y:y;
      sockFrame={x:sx,y:sy,r:190};drawRestingSock(sx,sy,1.48+.12*Math.sin(p*Math.PI),.25+.75*easeOutCubic(p),1-p*.82);
    } else {
      drawSpecks(t);
      items.forEach(item=>drawItem(item,t));
      const settle=clamp((t-9.2)/1.8,0,1),sockY=mix(756,780,easeOutCubic(settle));
      const sx=sockPosition?sockPosition.x:800+Math.sin(t*1.1)*2,sy=sockPosition?sockPosition.y:sockY;
      sockFrame={x:sx,y:sy,r:190};drawRestingSock(sx,sy,1.5,1,0);
      // End-state pinprick glints, kept outside the central title area.
      if(t>11.7){ctx.save();for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.17,x=800+Math.cos(a)*590,y=450+Math.sin(a)*300;ctx.globalAlpha=.25+.2*Math.sin(t*2+i);star(x,y,6,2.8,4,'#ffe28a',null);}ctx.restore();}
    }
    if(t>=3&&t<6)drawSpecks(t);
    if(t>=15){} // The final arrangement holds for the landing screen.
    if(previousT<t){
      if(previousT<3&&t>=3) soundEffect('pop');
      if(previousT<6&&t>=6) soundEffect('burst');
      if(previousT<6.4&&t>=6.4) soundEffect('coins');
    }
    previousT=t;requestAnimationFrame(draw);
  }

  // Tiny original chime score and soft cartoon cues, generated locally with Web Audio.
  let audio=null, master=null, musicTimer=null, musicStep=0, soundOn=false;
  function getAudio(){if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);}return audio;}
  function tone(freq,when,duration,wave='sine',volume=.1,slide=null){
    if(!audio||!master)return;const o=audio.createOscillator(),g=audio.createGain();o.type=wave;o.frequency.setValueAtTime(freq,when);if(slide)o.frequency.exponentialRampToValueAtTime(slide,when+duration);
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(volume,when+.018);g.gain.exponentialRampToValueAtTime(.0001,when+duration);
    o.connect(g);g.connect(master);o.start(when);o.stop(when+duration+.03);
  }
  const melody=[523.25,659.25,783.99,659.25,587.33,698.46,880,698.46,523.25,587.33,659.25,783.99,698.46,659.25,587.33,523.25];
  function startMusic(){
    const ac=getAudio();if(ac.state==='suspended')ac.resume();master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(.56,ac.currentTime,.12);
    if(musicTimer)return;musicStep=0;let next=ac.currentTime+.04;
    musicTimer=setInterval(()=>{
      const now=ac.currentTime;while(next<now+.16){const i=musicStep%melody.length,beat=.31;tone(melody[i],next,.2,'triangle',.045);if(musicStep%4===0)tone([261.63,196,220,174.61][Math.floor(musicStep/4)%4],next,.34,'sine',.035);musicStep++;next+=beat;}
    },90);
  }
  function stopMusic(){if(!audio||!master)return;master.gain.setTargetAtTime(0,audio.currentTime,.08);clearInterval(musicTimer);musicTimer=null;}
  function soundEffect(type){if(!soundOn||!audio)return;const n=audio.currentTime;
    if(type==='pop'){tone(440,n,.11,'sine',.17,180);tone(720,n+.045,.16,'triangle',.13,1040);}
    if(type==='burst'){tone(260,n,.22,'triangle',.19,900);tone(460,n+.06,.28,'sine',.16,1250);tone(980,n+.13,.22,'sine',.12,660);}
    if(type==='coins'){[1175,1568,1318,1760,1480].forEach((f,i)=>tone(f,n+i*.105,.24,'sine',.085));}
  }
  const soundButton=document.getElementById('sound'),soundIcon=document.getElementById('soundIcon');
  soundButton.addEventListener('click',()=>{
    soundOn=!soundOn;
    if(soundOn){startMusic();soundButton.setAttribute('aria-label','关闭音效');soundIcon.innerHTML='<path d="M4 10v4h3l4 3V7l-4 3H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6m2.5-8a7 7 0 0 1 0 10"/>';}
    else{stopMusic();soundButton.setAttribute('aria-label','开启音效');soundIcon.innerHTML='<path d="M4 10v4h3l4 3V7l-4 3H4Z"/><path d="m16 9 5 6m0-6-5 6"/>';}
  });
  document.getElementById('replay').addEventListener('click',()=>{started=performance.now();previousT=0;});
  requestAnimationFrame(draw);
})();
