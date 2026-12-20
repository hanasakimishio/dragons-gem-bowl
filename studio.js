// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from './vendor/three.module.js';
import {makeGemBowl} from './gem-bowl.js?v=audio2';
import {skylight} from './lighting.js';
import {velour} from './jeweller/velour.js';
import {createWorkshop} from './jeweller/workshop.js';

import {words,translate as localize,say} from './jeweller/language.js';

export let translate=()=>{};

// The palette and the facet shader both work in display RGB.
THREE.ColorManagement.enabled=false;

const get=id=>document.getElementById(id);
const canvas=get('gl'), stage=get('stage'), bar=get('benchbar');
const tray=get('atelier'), blend=get('blend'), help=get('help'), guide=get('guide');
const light=get('bowlLight'), sound=get('clink');
const crest=bar.querySelector('.bowl-crest');
const angle=get('viewAngle'), degrees=get('degrees');
const side=+angle.min, normal=+angle.defaultValue, top=+angle.max;
const looks=[...bar.querySelectorAll('[data-look]')];
const press=(button,on)=>button.setAttribute('aria-pressed',String(on));

function start() {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const camera=new THREE.PerspectiveCamera(44,1,.03,24);
  const {scene,U}=skylight();
  const compact=matchMedia('(pointer:coarse)').matches;
  const bowl=makeGemBowl(scene,U,new THREE.Matrix4(),0,compact);
  const studio=new THREE.Scene(), cloth=velour();
  studio.add(cloth);
  bowl.mount(studio);
  const workshop=createWorkshop(tray,bowl.setMix,{glintAt:a=>bowl.glintAt(camera,a)});
  localize(tray);
  const closeTray=get('closeTray');
  const bowls=[...tray.querySelectorAll('[data-bowl]')], swap=get('swapBowl');
  let selected=0, night=false, audible=true, dirty=true;

  const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
  let finger=null;
  function point(event){
    const box=canvas.getBoundingClientRect();
    ndc.set((event.clientX-box.left)*2/box.width-1,1-(event.clientY-box.top)*2/box.height);
    ray.setFromCamera(ndc,camera);
    return ray;
  }
  function liftFinger(event){
    if(finger===null || (event?.pointerId!=null && event.pointerId!==finger))return;
    const released=finger;
    finger=null;
    if(canvas.hasPointerCapture(released))canvas.releasePointerCapture(released);
    bowl.release(event?.type==='pointerup');
  }
  canvas.addEventListener('pointerdown',event=>{
    if(finger!==null||!event.isPrimary||event.button!==0||!bowl.finger(point(event),true))return;
    finger=event.pointerId;
    canvas.setPointerCapture(finger);
  });
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerId===finger)bowl.finger(point(event),false);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(name,liftFinger);
  window.addEventListener('blur',liftFinger);

  function labelBowl(i) {
    const current=bowls[i], next=bowls[(i+1)%bowls.length];
    swap.querySelector('span').textContent=current.title;
    swap.title=words.next(next.title);
    swap.setAttribute('aria-label',words.current(current.title,swap.title));
  }
  function choose(i,save=true) {
    selected=i;
    const current=bowls[i];
    for(const b of bowls)press(b,b===current);
    labelBowl(i);
    bowl.setBowl(current.dataset.bowl);
    reframe();
    if(save)try{localStorage.setItem('dragons-gem-bowl.vessel',current.dataset.bowl);}catch{}
  }
  bowls.forEach((b,i)=>b.onclick=()=>choose(i));
  swap.onclick=()=>choose((selected+1)%bowls.length);
  try{
    const saved=localStorage.getItem('dragons-gem-bowl.vessel');
    selected=Math.max(0,bowls.findIndex(b=>b.dataset.bowl===saved));
  }catch{}
  choose(selected,false);
  workshop.refresh();

  function relight() {
    document.body.classList.toggle('night',night);
    light.setAttribute('aria-label',night?words.day:words.night);
    cloth.material.uniforms.night.value=+night;
    U.uNight.value=+night;
    U.uLamp.value[0].w=night ? 1 : 0;
    dirty=true;
  }
  light.onclick=()=>{night=!night;relight();};
  sound.onclick=()=>{audible=!audible;press(sound,audible);bowl.sound(audible);};

  function reframe() {
    const tilt=angle.valueAsNumber;
    degrees.textContent=tilt+'°';
    angle.setAttribute('aria-valuetext',words.degrees(tilt));
    angle.parentElement.style.setProperty('--tilt',(tilt-side)/(top-side)*100+'%');
    for(const b of looks)press(b,tilt===(b.dataset.look==='top'?normal:side));
    const shot=bowl.shot(tilt);
    const {t,turn}=shot, w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w||!h)return;
    liftFinger();
    const ratio=renderer.getPixelRatio();
    const resized=canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio);
    if(resized)renderer.setSize(w,h,false);
    U.uRes.value.set(w,h);
    // Respect the horizontal span of the cuts, and leave room above and
    // below for the controls at both ends of the inclination scale.
    const wings=bowls[selected].dataset.bowl==='wings';
    const span=wings ? .49+.035*t+.046*Math.sin(turn*Math.PI)+.016*turn : .442;
    const upper=tray.hidden?crest.offsetTop+crest.offsetHeight:bar.offsetTop+bar.offsetHeight;
    const lower=tray.hidden?get('looks').offsetTop:h-23;
    const usable=lower-upper-20;
    const fit=Math.min(1,Math.max(82,usable)/(w*(.64+.23*t)));
    camera.aspect=w/h;
    camera.position.fromArray(shot.eye);
    camera.lookAt(...shot.at);
    // Shift the film gate, not the eye. Even at 10° the camera stays
    // above the fingertip plane and switching panels keeps the same facets.
    const halfWidth=Math.tan(shot.fov*Math.PI/360)*span/fit;
    const mid=(upper+lower-h)/(2*w);
    const offsetY=w*((.078-.056*t)*fit-mid);
    camera.fov=360/Math.PI*Math.atan(halfWidth/camera.aspect);
    camera.setViewOffset(w,h,0,offsetY,w,h);
    camera.updateMatrixWorld(true);
    dirty=true;
    if(resized)draw();
  }
  function draw() {
    if(!dirty&&!bowl.needsDraw())return false;
    renderer.info.reset();
    bowl.prepare(renderer,scene,camera,true,false);
    renderer.render(studio,camera);
    dirty=false;
    return true;
  }
  function mix(on) {
    document.body.classList.toggle('mixing',on);
    tray.hidden=!on;
    blend.hidden=help.hidden=on;
    blend.setAttribute('aria-expanded',String(on));
    if(on)workshop.open();else workshop.close();
    reframe();
  }

  translate=()=>{
    labelBowl(selected);
    angle.setAttribute('aria-valuetext',words.degrees(angle.valueAsNumber));
    light.setAttribute('aria-label',night?words.day:words.night);
    workshop.translate();
  };
  angle.oninput=reframe;
  for(const b of looks)b.onclick=()=>{angle.value=b.dataset.look==='top'?normal:side;reframe();};
  blend.onclick=event=>{mix(true);if(!event.detail)swap.focus({preventScroll:true});};
  closeTray.onclick=event=>{mix(false);if(!event.detail)blend.focus({preventScroll:true});};
  help.onclick=()=>guide.showModal();
  guide.addEventListener('click',event=>{
    const r=guide.getBoundingClientRect();
    if(event.target===guide && (event.clientX<r.left||event.clientX>r.right||
        event.clientY<r.top||event.clientY>r.bottom))guide.close();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!guide.open&&!tray.hidden&&!workshop.back())closeTray.click();
  });
  const observer=new ResizeObserver(reframe);
  observer.observe(stage);
  observer.observe(bar);
  addEventListener('resize',reframe);

  let previous=performance.now(), handle;
  function frame(now){
    bowl.update(Math.max(0,(now-previous)*.001));
    previous=now;
    draw();
    handle=requestAnimationFrame(frame);
  }
  function leaveBowl(){
    liftFinger();
    bowl.pauseSound();
  }
  window.addEventListener('pagehide',leaveBowl);
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(handle);
    if(document.hidden)leaveBowl();
    else {previous=performance.now();handle=requestAnimationFrame(frame);}
  });
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    say(get('notice'),'restoring');
    get('notice').hidden=false;
  });
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  reframe();
  draw();
  get('notice').hidden=true;
  handle=requestAnimationFrame(frame);
}
try {start();}
catch(error) {
  console.error(error);
  say(get('notice'),'webglError');
}
