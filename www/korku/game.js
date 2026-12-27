import * as THREE from '../vendor/three.module.min.js';

const TOTAL_CHAPTERS=15;
let unlockedChapter=1;
try{unlockedChapter=Math.max(1,Math.min(TOTAL_CHAPTERS,Number(localStorage.getItem('nightshift-unlocked')||1)));}catch{}
const requestedChapter=Math.max(1,Math.min(TOTAL_CHAPTERS,Number(new URLSearchParams(location.search).get('level')||1)));
const chapter=Math.min(requestedChapter,unlockedChapter);
if(requestedChapter!==chapter)history.replaceState(null,'',`?level=${chapter}`);
const fuseCount=3+Math.min(2,Math.floor((chapter-1)/5));
let randomSeed=(chapter*7919+104729)>>>0;
function random(){randomSeed=(randomSeed*1664525+1013904223)>>>0;return randomSeed/4294967296;}

const canvas = document.querySelector('#view');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#050807');
scene.fog = new THREE.FogExp2('#111713', 0.027);
const camera = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.08, 150);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const N = 21+2*Math.min(3,Math.floor((chapter-1)/4)), CELL = 4, CENTER = Math.floor(N / 2), FLOOR = '#303733';
const grid = Array.from({ length: N }, () => Array(N).fill('#'));
const directions = [[0,2],[0,-2],[2,0],[-2,0]];
function shuffle(a) { for (let i=a.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function carve(r,c) {
  grid[r][c]='.'; const stack=[[r,c]];
  while(stack.length) {
    const [y,x]=stack[stack.length-1];
    const options=shuffle(directions.slice()).filter(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>0&&ny>0&&nx<N-1&&ny<N-1&&grid[ny][nx]==='#';});
    if(!options.length){stack.pop();continue;}
    const [dx,dy]=options[0],nx=x+dx,ny=y+dy;grid[y+dy/2][x+dx/2]='.';grid[ny][nx]='.';stack.push([ny,nx]);
  }
}
carve(1,1);
// Geniş başlangıç holü ve uzun koridor, oyuncuya dönebileceği alan bırakır.
for(let r=1;r<=5;r++)for(let c=1;c<=5;c++)grid[r][c]='.';
for(let c=5;c<=10;c++)grid[3][c]='.';
const startCell={r:3,c:3};
function key(p){return `${p.r},${p.c}`;}
function neighbors(p){return [[p.r-1,p.c],[p.r+1,p.c],[p.r,p.c-1],[p.r,p.c+1]].filter(([r,c])=>['.','F','E'].includes(grid[r]?.[c])).map(([r,c])=>({r,c}));}
function bfs(from) {
  const q=[from], dist=new Map([[key(from),0]]), prev=new Map();
  for(let i=0;i<q.length;i++){const p=q[i];for(const n of neighbors(p)){if(dist.has(key(n)))continue;dist.set(key(n),dist.get(key(p))+1);prev.set(key(n),p);q.push(n);}}
  return {q,dist,prev};
}
const paths=bfs(startCell), ordered=paths.q.slice().sort((a,b)=>paths.dist.get(key(a))-paths.dist.get(key(b)));
const exitCell=ordered[ordered.length-1]; grid[exitCell.r][exitCell.c]='E';
const fuseCells=[];
const fuseFractions=Array.from({length:fuseCount},(_,i)=>(i+1)/(fuseCount+1));
for(const fraction of fuseFractions){
  const target=Math.floor((ordered.length-1)*fraction);
  let choice=null;
  for(let delta=0;delta<ordered.length&&!choice;delta++) for(const idx of [target+delta,target-delta]) {
    const p=ordered[Math.max(0,Math.min(ordered.length-1,idx))];
    if(key(p)===key(startCell)||key(p)===key(exitCell)||fuseCells.some(f=>Math.abs(f.r-p.r)+Math.abs(f.c-p.c)<5))continue;
    choice=p;break;
  }
  if(choice){fuseCells.push(choice);grid[choice.r][choice.c]='F';}
}
const open=(r,c)=>grid[r]?.[c]!==undefined&&grid[r][c]!=='#';
const world=(p)=>new THREE.Vector3((p.c-CENTER)*CELL,0,(p.r-CENTER)*CELL);
function cellAt(x,z){return {c:Math.round(x/CELL+CENTER),r:Math.round(z/CELL+CENTER)};}

scene.add(new THREE.HemisphereLight('#a5b3a7','#171c18',0.46));
const ambient=new THREE.AmbientLight('#98a69b',0.28);scene.add(ambient);
const floorMat=new THREE.MeshStandardMaterial({color:FLOOR,roughness:.98});
const wallMat=new THREE.MeshStandardMaterial({color:'#59655e',roughness:.94});
const trimMat=new THREE.MeshStandardMaterial({color:'#46514b',roughness:.8});
const ceilingMat=new THREE.MeshStandardMaterial({color:'#303833',roughness:1});
const ceilingGeo=new THREE.BoxGeometry(CELL,.12,CELL);
const ceilingLightMat=new THREE.MeshBasicMaterial({color:'#b9c6a3'});
const floorGeo=new THREE.BoxGeometry(CELL,0.28,CELL),wallGeo=new THREE.BoxGeometry(CELL,4.4,CELL);
for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const p=world({r,c});
  if(open(r,c)){
    const tile=new THREE.Mesh(floorGeo,floorMat);tile.position.set(p.x,-.16,p.z);tile.receiveShadow=true;scene.add(tile);
    const ceiling=new THREE.Mesh(ceilingGeo,ceilingMat);ceiling.position.set(p.x,4.35,p.z);scene.add(ceiling);
    if((r*7+c*11)%23===0){const stain=new THREE.Mesh(new THREE.CircleGeometry(.42,10),new THREE.MeshBasicMaterial({color:'#34302c',transparent:true,opacity:.24}));stain.rotation.x=-Math.PI/2;stain.position.set(p.x,.001,p.z);scene.add(stain);}
  } else {
    const wall=new THREE.Mesh(wallGeo,wallMat);wall.position.set(p.x,2.05,p.z);wall.castShadow=true;wall.receiveShadow=true;scene.add(wall);
    if((r*5+c*3)%8===0){const stripe=new THREE.Mesh(new THREE.BoxGeometry(CELL*.76,.05,.03),trimMat);stripe.position.set(p.x,.75,p.z-CELL/2-.02);scene.add(stripe);}
  }
}
// Faint emergency lamps help orient the maze without washing out the flashlight.
for(let r=2;r<N-1;r+=5)for(let c=2;c<N-1;c+=6)if(open(r,c)){
  const p=world({r,c});const bulb=new THREE.PointLight('#c2a875',6,12,2);bulb.position.set(p.x,3.8,p.z);scene.add(bulb);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(1.25,.08,.42),ceilingLightMat);cap.position.set(p.x,4.23,p.z);scene.add(cap);
}

const player=world(startCell);camera.position.set(player.x,1.65,player.z);
const flashlight=new THREE.SpotLight('#e2ebdc',52,34,Math.PI/5,.44,1.1);
flashlight.position.set(0,0,0);flashlight.target.position.set(0,0,-1);camera.add(flashlight,flashlight.target);scene.add(camera);
const flashlightGlow=new THREE.PointLight('#d2dfcb',2.5,7,2);camera.add(flashlightGlow);

function makeFuse(p,index){
  const g=new THREE.Group();const pos=world(p);g.position.set(pos.x,.8,pos.z);
  const body=new THREE.Mesh(new THREE.BoxGeometry(.3,.8,.28),new THREE.MeshStandardMaterial({color:'#b9a64d',metalness:.65,roughness:.3,emissive:'#6d5812',emissiveIntensity:.65}));body.rotation.z=-.18;body.castShadow=true;g.add(body);
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.08,12),new THREE.MeshStandardMaterial({color:'#d1d4c6',metalness:.75,roughness:.25}));top.position.y=.42;g.add(top);
  const light=new THREE.PointLight('#c5b759',1.9,5,2);light.position.y=.15;g.add(light);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.5,.025,6,24),new THREE.MeshBasicMaterial({color:'#c7b954',transparent:true,opacity:.5}));ring.rotation.x=Math.PI/2;ring.position.y=-.65;g.add(ring);
  scene.add(g);return {group:g,cell:p,found:false,index};
}
const fuses=fuseCells.map(makeFuse);
const exitPos=world(exitCell);
const exitGroup=new THREE.Group();exitGroup.position.set(exitPos.x,0,exitPos.z);
const doorFrame=new THREE.Mesh(new THREE.BoxGeometry(2.2,3.8,.32),new THREE.MeshStandardMaterial({color:'#49534e',metalness:.25,roughness:.7}));doorFrame.position.y=1.85;exitGroup.add(doorFrame);
const door=new THREE.Mesh(new THREE.BoxGeometry(1.82,3.4,.24),new THREE.MeshStandardMaterial({color:'#293330',metalness:.3,roughness:.72,emissive:'#1a2b22',emissiveIntensity:.25}));door.position.set(0,1.7,.12);exitGroup.add(door);
const signCanvas=document.createElement('canvas');signCanvas.width=256;signCanvas.height=96;const signCtx=signCanvas.getContext('2d');signCtx.fillStyle='#302522';signCtx.fillRect(0,0,256,96);signCtx.fillStyle='#d65a45';signCtx.font='bold 44px monospace';signCtx.textAlign='center';signCtx.fillText('ÇIKIŞ',128,63);
const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.56),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(signCanvas)}));sign.position.set(0,3.15,.32);exitGroup.add(sign);
const exitLamp=new THREE.PointLight('#b33f32',3,8,2);exitLamp.position.set(0,3.2,0);exitGroup.add(exitLamp);scene.add(exitGroup);

const monster=new THREE.Group();
const skin=new THREE.MeshStandardMaterial({color:'#171c19',roughness:.86});
const head=new THREE.Mesh(new THREE.SphereGeometry(.38,12,10),skin);head.position.y=2.9;monster.add(head);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.95,5,9),skin);torso.position.y=1.8;torso.rotation.z=-.08;monster.add(torso);
for(const s of [-1,1]){
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.14,1.15,4,7),skin);arm.position.set(s*.55,1.9,.08);arm.rotation.z=s*.18;monster.add(arm);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.17,1,4,7),skin);leg.position.set(s*.22,.65,0);monster.add(leg);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),new THREE.MeshBasicMaterial({color:'#d25847'}));eye.position.set(s*.14,2.98,-.31);monster.add(eye);
}
const monsterStart=ordered[Math.max(4,Math.floor(ordered.length*.65))];
const monsterPosition=world(monsterStart);monster.position.set(monsterPosition.x,0,monsterPosition.z);monster.userData.target=monster.position.clone();scene.add(monster);

const ui={intro:document.querySelector('#intro'),ending:document.querySelector('#ending'),start:document.querySelector('#start'),startLabel:document.querySelector('#startLabel'),restart:document.querySelector('#restart'),endLabel:document.querySelector('#endButtonLabel'),endIcon:document.querySelector('#endButtonIcon'),count:document.querySelector('#fuseCount'),fuseTotal:document.querySelector('#fuseTotal'),fuseGoal:document.querySelector('#fuseGoal'),battery:document.querySelector('#batteryFill'),prompt:document.querySelector('#prompt'),toast:document.querySelector('#toast'),title:document.querySelector('#endingTitle'),text:document.querySelector('#endingText'),objective:document.querySelector('#objective'),chapterHud:document.querySelector('#chapterHud'),chapterLabel:document.querySelector('#chapterLabel'),chapterSelect:document.querySelector('#chapterSelect'),torchButton:document.querySelector('#torchButton'),useButton:document.querySelector('#useButton')};
for(let i=1;i<=TOTAL_CHAPTERS;i++){const option=document.createElement('option');option.value=i;option.textContent=`BÖLÜM ${String(i).padStart(3,'0')}${i>unlockedChapter?' · KİLİTLİ':''}`;option.disabled=i>unlockedChapter;ui.chapterSelect.append(option);}
ui.chapterSelect.value=chapter;ui.chapterSelect.addEventListener('change',()=>{const selected=Number(ui.chapterSelect.value);if(selected<=unlockedChapter)location.href=`?level=${selected}`;});
ui.chapterHud.textContent=`BÖLÜM ${chapter} / ${TOTAL_CHAPTERS}`;ui.chapterLabel.textContent=`BÖLÜM ${chapter} / ${TOTAL_CHAPTERS} · KAYIP VARDİYA KAYDI`;ui.objective.textContent=`${fuseCount} sigortayı bul · çıkışa ulaş`;ui.fuseGoal.textContent=`${fuseCount} SİGORTAYI BUL`;ui.count.textContent='0';ui.fuseTotal.textContent=`/ ${fuseCount}`;ui.startLabel.textContent=`BÖLÜM ${chapter}'E BAŞLA`;
const keys=new Set();let playing=false,finished=false,won=false,found=0,battery=100,torch=true,yaw=-Math.PI/2,pitch=0,monsterTimer=0,toastTimer=0,scare=0,elapsed=0,audioCtx=null,droneOsc=null;
function say(text){ui.toast.textContent=text;ui.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove('show'),2200);}
function setBattery(){ui.battery.style.width=`${battery}%`;ui.battery.style.background=battery<25?'#c7473d':battery<50?'#d1aa59':'#b9c38c';}
function setTorch(on){torch=on&&battery>0;flashlight.visible=torch;flashlightGlow.visible=torch;}
function startAudio(){try{audioCtx=new AudioContext();droneOsc=audioCtx.createOscillator();const gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();droneOsc.type='sawtooth';droneOsc.frequency.value=42;filter.type='lowpass';filter.frequency.value=95;gain.gain.value=.018;droneOsc.connect(filter).connect(gain).connect(audioCtx.destination);droneOsc.start();}catch{}}
function requestLock(){try{const result=canvas.requestPointerLock?.();if(result?.catch)result.catch(()=>{});}catch{}}
function begin(){ui.intro.classList.add('hidden');playing=true;setTorch(true);startAudio();say('Üç sigortayı bul. Bir ses duyarsan feneri çevir.');}
ui.start.addEventListener('click',begin);ui.restart.addEventListener('click',()=>{const next=won&&chapter<TOTAL_CHAPTERS?chapter+1:chapter;location.href=`?level=${next}`;});
ui.torchButton.addEventListener('click',()=>{if(playing)setTorch(!torch);});ui.useButton.addEventListener('click',()=>{if(playing)interact();});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==canvas&&playing&&!finished)say('Bakmak için fareyi sürükle.');});
canvas.addEventListener('click',()=>{if(playing&&!finished)requestLock();});
let mouseLook=false;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&playing){mouseLook=true;canvas.setPointerCapture?.(e.pointerId);}});canvas.addEventListener('pointerup',()=>mouseLook=false);canvas.addEventListener('pointercancel',()=>mouseLook=false);
document.addEventListener('mousemove',e=>{if((document.pointerLockElement===canvas||mouseLook)&&playing){yaw-=e.movementX*.0022;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.0018));}});
document.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='KeyF'&&playing)setTorch(!torch);if(e.code==='KeyE'&&playing)interact();if(e.code==='Escape'&&playing&&!finished)say('Duraklatmak için menüye dön.');});
document.addEventListener('keyup',e=>keys.delete(e.code));
function bindPad(){document.querySelectorAll('.mobile-pad button').forEach(btn=>{const k=btn.dataset.key;const down=e=>{e.preventDefault();keys.add(k);btn.classList.add('pressed');};const up=e=>{e.preventDefault();keys.delete(k);btn.classList.remove('pressed');};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointerleave',up);btn.addEventListener('pointercancel',up);});}
bindPad();
let touchLook=null;const lookZone=document.querySelector('#lookZone');lookZone.addEventListener('pointerdown',e=>{if(!playing)return;touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};lookZone.setPointerCapture(e.pointerId);});lookZone.addEventListener('pointermove',e=>{if(!touchLook||touchLook.id!==e.pointerId)return;const dx=e.clientX-touchLook.x,dy=e.clientY-touchLook.y;yaw-=dx*.015;pitch=Math.max(-1.15,Math.min(1.15,pitch-dy*.008));touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};});for(const ev of ['pointerup','pointercancel','lostpointercapture'])lookZone.addEventListener(ev,()=>touchLook=null);
function interact(){const d=camera.position.distanceTo(exitGroup.position);if(d<3.2){if(found<fuses.length){say(`Çıkış kilitli · ${fuses.length-found} sigorta daha gerekli.`);return;}finish(true);return;}say('Yakında etkileşime geçilecek bir şey yok.');}
function finish(didWin){if(finished)return;finished=true;playing=false;won=didWin;document.exitPointerLock?.();ui.ending.classList.remove('hidden');ui.title.textContent=didWin?'GÜN AĞARDI':'VARDİYA BİTTİ';if(didWin){unlockedChapter=Math.max(unlockedChapter,Math.min(TOTAL_CHAPTERS,chapter+1));try{localStorage.setItem('nightshift-unlocked',String(unlockedChapter));}catch{}ui.text.textContent=chapter===TOTAL_CHAPTERS?`${TOTAL_CHAPTERS} bölümü tamamladın. Hastaneden sağ kurtuldun.`:`Bölüm ${chapter} tamamlandı. Bölüm ${chapter+1} açıldı; hastane daha da karanlıklaşıyor.`;ui.endLabel.textContent=chapter===TOTAL_CHAPTERS?'BAŞTAN OYNA':'SONRAKİ BÖLÜM';ui.endIcon.textContent=chapter===TOTAL_CHAPTERS?'↻':'→';}else{ui.text.textContent=`Bölüm ${chapter}: Koridor sessizleşti. ${found} / ${fuses.length} sigorta bulabildin.`;ui.endLabel.textContent='TEKRAR DENE';ui.endIcon.textContent='↻';}}
function movePlayer(dt){const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0),strafe=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);if(!forward&&!strafe)return;
  const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight'),speed=sprint?6.2:3.5;let dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*strafe),dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*strafe);const l=Math.hypot(dx,dz)||1;dx=dx/l*speed*dt;dz=dz/l*speed*dt;
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.25));for(let i=0;i<steps;i++){const nx=camera.position.x+dx/steps,nz=camera.position.z+dz/steps,c=cellAt(nx,nz);if(open(c.r,c.c)){camera.position.x=nx;camera.position.z=nz;}}
}
function chase(dt){monsterTimer-=dt;if(monsterTimer<=0){monsterTimer=1.05;const from=cellAt(monster.position.x,monster.position.z),to=cellAt(camera.position.x,camera.position.z);const q=[from],prev=new Map([[key(from),null]]);for(let i=0;i<q.length&&!prev.has(key(to));i++){const p=q[i];for(const n of neighbors(p)){if(prev.has(key(n)))continue;prev.set(key(n),p);q.push(n);}}
    let step=to;if(!prev.has(key(to))){step=from;}else{let cur=to,parent=prev.get(key(cur));while(parent&&key(parent)!==key(from)){cur=parent;parent=prev.get(key(cur));}step=cur;}
    const wp=world(step);monster.userData.target.set(wp.x,0,wp.z);
  }
  const target=monster.userData.target||monster.position;if(!monster.userData.target)monster.userData.target=monster.position.clone();
  const vec=new THREE.Vector3().subVectors(camera.position,monster.position);const dist=vec.length();
  const look=new THREE.Vector3();camera.getWorldDirection(look);const toward=vec.normalize();const watched=torch&&look.dot(toward)>.93&&dist<18;
  const threatScale=Math.min(.5,(chapter-1)*.035);
  if(!watched)monster.position.lerp(monster.userData.target,Math.min(1,dt*((dist<10?1.05:.72)+threatScale)));
  const toPlayer=new THREE.Vector3().subVectors(camera.position,monster.position);monster.rotation.y=Math.atan2(toPlayer.x,toPlayer.z)+Math.PI;
  const nowDist=camera.position.distanceTo(monster.position);scare=Math.max(scare,Math.max(0,(8-nowDist)/8));if(nowDist<1.55)finish(false);
}
function updateFuses(dt,t){for(const f of fuses){if(f.found)continue;f.group.rotation.y+=dt*.7;f.group.position.y=.78+Math.sin(t*2.5+f.index)*.12;if(camera.position.distanceTo(f.group.position)<1.7){f.found=true;found++;scene.remove(f.group);ui.count.textContent=found; if(chapter>1){battery=Math.min(100,battery+16);setBattery();}say(`Sigorta ${found}/${fuses.length} bulundu${chapter>1?' · fener şarjı +16%':''}`);if(found===fuses.length){ui.objective.textContent='Çıkışa git · E ile kapıyı aç';exitLamp.color.set('#a5cb82');exitLamp.intensity=6;}}}}
function updatePrompt(){const d=camera.position.distanceTo(exitGroup.position);if(d<3.4){ui.prompt.textContent=found===fuses.length?'[ E ]  ACİL ÇIKIŞI AÇ':'ÇIKIŞ KİLİTLİ · '+(fuses.length-found)+' SİGORTA EKSİK';ui.prompt.classList.add('visible');}else ui.prompt.classList.remove('visible');}
function animate(now){requestAnimationFrame(animate);const t=now*.001,dt=Math.min(.05,(t-(animate.last||t)));animate.last=t;if(playing&&!finished){elapsed+=dt;movePlayer(dt);camera.rotation.set(pitch,yaw,0,'YXZ');if(torch&&chapter>1){const drain=2.25+Math.floor((chapter-1)/5)*.25;battery=Math.max(0,battery-dt*drain);setBattery();if(battery<=0){setTorch(false);say('Fenerin pili bitti. Sigorta bulunca şarj olur.');}}updateFuses(dt,t);chase(dt);updatePrompt();if(droneOsc){droneOsc.frequency.setTargetAtTime(40+scare*27,audioCtx.currentTime,.3);}}
  renderer.render(scene,camera);
}
animate(0);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
