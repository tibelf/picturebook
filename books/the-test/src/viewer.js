import { Scene, Group, PerspectiveCamera, Vector3, MathUtils } from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import horizon from '../art/horizon.svg';
import towerArt from '../art/lighthouse.svg';
import gateArt from '../art/gate.svg';
import foxArt from '../art/pip.svg';
import birdArt from '../art/wren.svg';
import {svg,ground,grove,flowers,cottage,wall,satchel,brass} from './scenery.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), viewport = $('viewport'), ringButton = $('ring');
const scene = new Scene(), camera = new PerspectiveCamera(21,1,1,5000);
const renderer = new CSS3DRenderer();
renderer.domElement.className='render';
stage.append(renderer.domElement);
const halfPi = Math.PI/2, clamp = MathUtils.clamp;
const smooth = v => {const u=clamp(v,0,1); return u*u*(3-2*u);};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function group(parent,x=0,y=0,z=0) {
  const g=new Group(); g.position.set(x,y,z); parent.add(g); return g;
}
function sheet(parent,art,width,height,x,y,z,cls='') {
  const el=document.createElement('div');
  el.className='paper '+cls;
  Object.assign(el.style,{width:width+'px',height:height+'px'});
  el.innerHTML=art;
  const obj=new CSS3DObject(el);
  obj.position.set(x,y,z); parent.add(obj); return obj;
}
function half(art,index,artHeight) {
  // Each page gets its own SVG paint servers as the hinge rotates.
  return art.replace(/viewBox="[^"]+"/,`viewBox="${index*500} 0 500 ${artHeight}"`)
    .replace(/id="([\w-]+)"/g,`id="p${index}-$1"`).replace(/#([\w-]+)(?=["\)])/g,(s,id)=>art.includes(`id="${id}"`)?'#p'+index+'-'+id:s);
}
const pages=[group(scene),group(scene)], folds=[];
function popup(parent,x,z,art,w,h,base=0,cls=''){
  const joint=group(parent,x,base,z);
  const face=sheet(joint,art,w,h,0,h/2,0,cls);
  folds.push(joint);
  return {joint,face};
}
const floorArt=ground();
pages.forEach((page,i)=>{
  const center=i?250:-250;
  const cover=sheet(page,'',510,314,center,-14,1,'leaf cover');cover.rotation.x=-halfPi;
  for(let n=0;n<4;n++){
    const layer=sheet(page,'',505,305,center,-10+n*2.5,0,'leaf');
    layer.rotation.x=-halfPi;
  }
  sheet(page,'',504,10,center,-5,152,'leaf edge');
  const land=sheet(page,half(floorArt,i,300),500,300,center,0,0,'sheet');
  land.rotation.x=-halfPi;
  popup(page,center,-127,half(horizon,i,275),500,275,0,'backdrop');
});
const shade=sheet(scene,'',1230,430,0,-23,0,'shadow');shade.rotation.x=-halfPi;
const left=pages[0], right=pages[1];
popup(left,-415,-78,grove(149,[46,72,83,53,64],false),149,95);
popup(left,-79,-73,grove(128,[38,50,69,44,33],false),128,81);
popup(right,78,-82,grove(173,[38,52,74,66,92,71,49],false),173,104);
popup(right,424,-90,grove(145,[66,98,104,85,69],false),145,116);
const tower=popup(left,-337,-50,towerArt,153,178);
const beam=sheet(tower.joint,svg(160,35,'<path d="M0 13L160 0v35L0 18Z" fill="#fff3b7" opacity=".68"/>'),160,35,80,149,-1);
popup(right,373,-34,cottage,107,92);
popup(right,465,-19,grove(69,[63,90,65],true),69,102);
popup(left,-440,51,grove(90,[49,82,59],true),90,94);
popup(left,-166,2,grove(52,[32,49],false),52,61);
popup(left,-422,110,flowers(106,41),106,41);
popup(left,-37,93,flowers(73,25),73,25);
popup(right,427,105,flowers(115,39),115,39);
const gate=popup(right,246,9,gateArt,220,190);
popup(right,338,41,wall,239,29);
popup(right,421,40,satchel,28,24,27);
function contactShadow(parent,x,z,w,d){
  const shadow=sheet(parent,'',w,d,x,.8,z,'contact');
  shadow.rotation.x=-halfPi;
  return shadow;
}
contactShadow(left,-336,-47,142,24);
contactShadow(right,246,12,243,25);
contactShadow(right,339,42,246,20);
const foxShadow=contactShadow(scene,0,0,68,16);
const signs=['Reminder','Notes'].map((label,i)=>{
  const hinge=group(gate.joint,i?42:-42,96,2);
  const face=sheet(hinge,`<div class="plate">${label}</div>`,76,24,0,0,.5);
  face.element.setAttribute('aria-hidden','true');
  const wood=sheet(hinge,svg(76,24,'<path d="M0 0h76v24H0z" fill="#956545" stroke="#76563e"/><path d="M9 0v24m17-24v24m17-24v24m17-24v24" stroke="#69503c" stroke-width="1.4"/><path d="M12 0v23m18-23q-2 12 0 21m16-21v24m18-23-1 18" fill="none" stroke="#ba895b"/>'),76,24,0,0,-.5);
  wood.rotation.y=Math.PI;
  face.element.classList.add('single-sided');wood.element.classList.add('single-sided');
  return hinge;
});
const bell=group(gate.joint,-49,83,4);
sheet(bell,svg(26,10,'<path d="M0 7h20v3H0z" fill="#574c36"/><circle cx="20" cy="6" r="3" fill="#d2b079"/>'),26,10,-8,3,0);
const swing=group(bell);
const bellFace=sheet(swing,brass,30,37,0,-17,1,'actor bell');
const cord=sheet(swing,svg(90,64,'<path fill="none" stroke="#795632" stroke-width="2.5" stroke-linecap="round"/>'),90,64,0,-46,1);
const cordLine=cord.element.querySelector('path');
const grip=new Vector3(), looseEnd=new Vector3(0,-52,1);
const bird=popup(right,391,43,birdArt,55,45,29,'actor');
const fox=popup(left,-306,-29,foxArt,103,75);
const birdEl=bird.face.element, bellEl=bellFace.element;
function accessible(el,name){
  el.setAttribute('role','button'); el.setAttribute('aria-label',name);el.tabIndex=0;
}
accessible(birdEl,'轻点鸟邮差 Wren');accessible(bellEl,'点按或轻拖黄铜铃');
const pathFrom = new Vector3(-306,0,-29), pathEnd = new Vector3(137,0,16);
const storyText=[
  ['岛上的灯塔','岛上的灯塔熄灭了。小狐狸 Pip 必须在黄昏之前，把信号传递到岛的另一端。'],
  ['灯笼谷','他来到灯笼谷，一座关闭的大门挡住去路。门边住着鸟邮差 Wren。'],
  ['门边的铜铃','门上没有能直接打开它的把手，只有一只黄铜铃。Pip 希望有人提醒他在黄昏点亮灯塔。'],
  ['门上的两块牌子','Pip 摇响铜铃，希望有人提醒他在黄昏点亮灯塔。门上出现两块牌子，分别写着 Reminder 和 Notes。']
];
let chapter=-1;
function showChapter(i){
  if(i===chapter)return;chapter=i;
  $('chapter').textContent=storyText[i][0];$('story').textContent=storyText[i][1];
  document.querySelectorAll('.marks i').forEach((el,j)=>el.classList.toggle('on',j<=Math.min(i,2)));
}
let time,ringAt,firstAt,hopAt,hopFrom,hopTo,drag,muted=false,audio;
let lean=0,leanTarget=0,autoFollow=true;
function reset(){
  time=0;ringAt=-Infinity;firstAt=Infinity;hopAt=-Infinity;hopFrom=0;hopTo=0;drag=null;
  autoFollow=true;viewport.scrollLeft=0;left.add(fox.joint);
  showChapter(0);ringButton.disabled=true;ringButton.querySelector('span').textContent='与 Pip 摇铃';
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  renderer.setSize(w,h);camera.aspect=w/h;
  const d=1220;
  camera.fov=2*Math.atan(1135/camera.aspect/(2*d))*180/Math.PI;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
viewport.addEventListener('pointerdown',()=>{autoFollow=false;});
viewport.addEventListener('wheel',()=>{autoFollow=false;},{passive:true});
stage.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||reduced.matches)return;
  const rect=stage.getBoundingClientRect();leanTarget=((e.clientX-rect.left)/rect.width-.5)*32;
});
stage.addEventListener('pointerleave',()=>{leanTarget=0;});
function soundContext(){
  if(muted)return null;
  try { audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});return audio; }
  catch{return null;}
}
function chime(){
  const ctx=soundContext();if(!ctx)return;
  // Inharmonic partials of a single struck brass bell.
  for(const [hz,level,decay] of [[830,.14,1.3],[1772,.056,.8],[2431,.028,.51],[3849,.016,.25]]){
    const s=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
    s.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+decay);s.connect(g).connect(ctx.destination);s.start(t);s.stop(t+decay+.02);
    s.onended=()=>{s.disconnect();g.disconnect();};
  }
}
function ring(){
  if(ringButton.disabled || time-ringAt<.25)return;
  ringAt=time;chime();
  if(!Number.isFinite(firstAt)){firstAt=time;ringButton.querySelector('span').textContent='再听一次';}
}
function hop(){
  if(Number.isFinite(firstAt)||time<.8||time-hopAt<.55)return;
  hopFrom=hopTo;hopTo=Math.min(40,hopTo+9);hopAt=time;
}
birdEl.addEventListener('click',hop);
for(const [el,act] of [[birdEl,hop],[bellEl,ring]]){
  el.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();act();}});
}
bellEl.addEventListener('pointerdown',e=>{
  if(ringButton.disabled||drag||e.button!==0)return;
  e.preventDefault();soundContext();bellEl.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,angle:0};
});
bellEl.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId)drag.angle=clamp((e.clientX-drag.x)*.022,-.75,.75);
});
bellEl.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){drag=null;ring();}});
function cancel(){drag=null;}
bellEl.addEventListener('pointercancel',cancel);bellEl.addEventListener('lostpointercapture',cancel);window.addEventListener('blur',cancel);
bellEl.addEventListener('click',e=>{if(e.detail===0)ring();});
ringButton.addEventListener('click',ring);
$('replay').addEventListener('click',reset);
$('soundButton').addEventListener('click',()=>{
  muted=!muted;if(muted&&audio)audio.suspend().catch(()=>{});else soundContext();
  const label=muted?'开启声音':'关闭声音';$('soundButton').title=label;$('soundButton').setAttribute('aria-label',label);$('soundButton').querySelector('use').setAttribute('href',muted?'#silent':'#sound');
});
function part(root,id,angle,cx,cy){root.querySelector('#'+id).setAttribute('transform',`rotate(${angle} ${cx} ${cy})`);}
const foxEl=fox.face.element;
function animate(dt){
  time+=dt;
  const quiet=reduced.matches, opened=smooth(time/(quiet?.16:1.7));
  left.rotation.z=-(1-opened)*1.06;right.rotation.z=(1-opened)*1.06;
  folds.forEach(f=>{f.rotation.x=-(1-opened)*1.32;});
  const walk=smooth((time-3.2)/4.6),walking=walk>0&&walk<1;
  if(walk>.6&&fox.joint.parent!==right)right.add(fox.joint);
  fox.joint.position.lerpVectors(pathFrom,pathEnd,walk);
  fox.joint.position.z+=Math.sin(walk*Math.PI)*22;
  foxShadow.position.x=fox.joint.position.x+15;foxShadow.position.z=fox.joint.position.z;foxShadow.visible=opened>.96;
  const stride=walking&&!quiet?Math.sin(walk*60):0;
  fox.joint.position.y+=Math.abs(stride)*2.6;
  const turn=smooth((time-1.6)/.3)*(1-smooth((time-2.8)/.4));
  fox.joint.rotation.y=turn*Math.PI;
  const faded=smooth((time-1.5)/.75);
  beam.element.style.opacity=1-faded;tower.face.element.querySelector('#lamp').style.fill=faded>.7?'#65746a':'#ffdd87';
  part(foxEl,'nearleg',stride*21,74,72);part(foxEl,'farleg',-stride*22,86,69);part(foxEl,'tail',stride*7,69,68);
  const ready=time>=9.2;
  const sinceRing=time-ringAt,reveal=time-firstAt;
  const swingAngle=drag?drag.angle:(sinceRing<1.6?Math.sin(sinceRing*14+.32)*.68*Math.exp(-sinceRing*2.8):0);
  swing.rotation.z=swingAngle;
  const reach=smooth((time-7.8)/1.3)*(1-smooth((reveal-.6)/.7));
  part(foxEl,'paw',-46*reach-20*reach*swingAngle,90,60);part(foxEl,'head',-7*reach-9*smooth(reveal),87,44);
  // Track the painted fingertip after the shoulder, fox and bell hinges have moved.
  const angle=(-46*reach-20*reach*swingAngle)*Math.PI/180;
  const tipX=90+30*Math.cos(angle)-3*Math.sin(angle),tipY=60+30*Math.sin(angle)+3*Math.cos(angle);
  grip.set((tipX-66)*103/132,(48-tipY)*75/96,0);
  fox.face.localToWorld(grip);swing.worldToLocal(grip);
  grip.lerp(looseEnd,1-reach);
  const endX=45+grip.x,endY=-14-grip.y;
  cordLine.setAttribute('d',`M45 20 Q46 35 ${endX} ${endY}q-4 6-7 2t5-6`);
  const hopProgress=clamp((time-hopAt)/.5,0,1),hopX=MathUtils.lerp(hopFrom,hopTo,smooth(hopProgress));
  const flight=clamp((reveal-.08)/1.3,0,1);
  bird.joint.position.x=MathUtils.lerp(391-hopX,228,smooth(flight));
  bird.joint.position.y=29+(quiet?0:Math.sin(hopProgress*Math.PI)*6+Math.sin(flight*Math.PI)*46);
  const inFlight=flight>0&&flight<1;
  part(birdEl,'birdhead',time<5.2&&!quiet?(-26+16*Math.sin(time*4)):(inFlight?8:flight===1?22:hopProgress<1?-16:4),33,36);
  const flap=inFlight&&!quiet?Math.sin(flight*Math.PI*8)*48-20:0;
  part(birdEl,'wing',flap,40,38);part(birdEl,'farwing',-flap*.7,46,36);
  part(birdEl,'feet',inFlight?Math.sin(flight*Math.PI)*-28:0,44,54);
  const flip=smooth((reveal-.16)/(quiet?.1:.84));
  signs.forEach(sign=>{sign.rotation.x=-(1-flip)*Math.PI;sign.position.z=2+12*Math.sin(flip*Math.PI);});
  showChapter(flip===1?3:time>=7.7?2:time>=4.7?1:0);
  ringButton.disabled=!ready;bellEl.tabIndex=ready?0:-1;bellEl.setAttribute('aria-disabled',String(!ready));
  if(autoFollow&&viewport.clientWidth<stage.clientWidth)viewport.scrollLeft=(stage.clientWidth-viewport.clientWidth)*walk;
  lean+=(leanTarget-lean)*(1-Math.exp(-4*dt));
  camera.position.set(lean,105+425,1144);camera.lookAt(0,105,0);
  renderer.render(scene,camera);
}
resize();reset();
let last=performance.now();
function frame(now){
  const dt=Math.min(.085,(now-last)/1000);last=now;
  if(!document.hidden)animate(dt);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
