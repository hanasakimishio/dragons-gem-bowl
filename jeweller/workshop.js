// SPDX-License-Identifier: GPL-3.0-only
import {adjust,defaults,gemCount,lights,palette,readMix,shades,sizeRange} from '../gem-mix.js?v=3';
import {cabinet,faces,icon,jewel} from './cabinet.js';
import {locale,words as t,say} from './language.js?v=3';

const key='dragons-gem-bowl.recipes.v1';
function recipe(ids,weights,light,angle,cut=1){
  return {...defaults(),...palette(ids,weights,cut),light,angle};
}
const presets=[
  {id:'white',mix:defaults()},
  {id:'hoard',mix:recipe([0,1,2,3],[28,29,24,19],2,36)},
  {id:'moon',mix:recipe([4,1,2,3],[23,34,33,10],0,36,0)},
  {id:'candy',mix:recipe([0,1,2,8],[35,28,22,15],2,36)}
];
function surprise(){
  const pick=n=>Math.floor(Math.random()*n);
  const pool=shades.map((_,i)=>i).slice(1);
  const ids=Array.from({length:3},()=>pool.splice(pick(pool.length),1)[0]);
  const mix=recipe([0,...ids],[35,28,22,15],pick(2)+1,pick(360));
  mix.stones[1+pick(3)].cut=pick(3);
  return mix;
}

export function createWorkshop(tray,onMix,{glintAt}){
  tray.innerHTML=cabinet;
  const get=id=>tray.querySelector('#'+id);
  const all=selector=>Array.from(tray.querySelectorAll(selector));
  const each=(attr,fn)=>all('[data-'+attr+']').forEach(el=>fn(el,el.dataset[attr]));
  const press=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
  const history=[];
  let mix=defaults(),book=[],removedPresets=[],editing=0,notice,tab='mix';
  try{
    const data=JSON.parse(localStorage.getItem(key));
    mix=readMix(data?.mix)??mix;
    // Keep preset IDs separate from personal recipes, even for matching names.
    if(Array.isArray(data?.removedPresets))
      removedPresets=presets.map(p=>p.id).filter(id=>data.removedPresets.includes(id));
    if(Array.isArray(data?.book))for(const item of data.book){
      const saved=readMix(item?.mix);
      if(saved&&typeof item.name==='string')book.push({name:item.name,mix:saved});
    }
  }catch{/* Private browsing can still play for the duration of this page. */}
  const current=()=>mix.stones[editing];
  const tone=color=>t.shades[shades.indexOf(color)]||t.custom;
  function clearNotice(){
    const node=get('message');
    delete node.dataset.text;
    node.textContent='';
  }
  function tell(key){
    const node=get('message');
    say(node,key);
    clearTimeout(notice);
    notice=setTimeout(clearNotice,2100);
  }
  function store(){
    try{
      localStorage.setItem(key,JSON.stringify({mix,book,removedPresets}));
      return true;
    }catch{tell('storageError');return false;}
  }
  function remember(snapshot=mix){
    history.push({mix:structuredClone(snapshot),book,removedPresets});
    if(history.length>40)history.shift();
  }
  function panel(name){
    if(tab!==name)stopSweep();
    tab=name;
    for(const section of all('section'))section.hidden=section.id!==name;
    each('panel',(b,id)=>press(b,id===(name==='choose'?'mix':name)));
    if(name==='journal')pages();
    if(name==='choose')picker();
  }
  function picker(){
    const s=current();
    get('paint').value=s.color;
    get('tint').style.setProperty('--jewel',s.color);
    get('choice').textContent=tone(s.color);
    each('id',(b,id)=>press(b,shades[id]===s.color));
    each('cut',(b,cut)=>press(b,+cut===s.cut));
  }
  function range(id,value,text,color,disabled=false){
    const el=get(id);
    el.value=value;
    el.disabled=disabled;
    const row=el.closest('.tune');
    row.style.setProperty('--amount',(100*(value-el.min)/(el.max-el.min))+'%');
    row.style.setProperty('--jewel',color||'#e7b559');
    el.nextElementSibling.textContent=text;
    el.setAttribute('aria-valuetext',text);
  }
  function updateColors(){
    get('stoneCount').textContent=t.count(gemCount(mix.size).toLocaleString(t.lang));
    get('resetSize').disabled=mix.size===sizeRange.max;
    each('edit',(el,key)=>{
      const s=mix.stones[+key],name=tone(s.color);
      const signature=[locale,s.color,s.cut].join();
      if(el.dataset.last!==signature){
        el.dataset.last=signature;
        el.innerHTML=jewel(s.color,s.cut)+'<span>'+name+'</span><i></i>';
        el.title=t.edit;
        el.setAttribute('aria-label',t.editSlot(+key+1,name));
        get('part'+key).setAttribute('aria-label',t.weight(+key+1,name));
      }
    });
  }
  function refresh(){
    onMix(mix);
    get('rewind').disabled=!history.length;
    range('size',mix.size,mix.size+'%','#99bea5');
    updateColors();
    each('edit',(_,key)=>{
      const s=mix.stones[+key];
      const value=mix.weights[key];
      range('part'+key,value,value+'%',s.color);
    });
    each('source',(b,i)=>press(b,+i===mix.light));
    for(const id of ['power','angle','elevation']){
      range(id,mix[id],mix.light?mix[id]+(id==='power'?'%':'°'):'—',null,!mix.light);
    }
    sweep.disabled=!mix.light||mix.power===0;
    find.hidden=sweep.disabled;
    get('lampInfo').hidden=!find.hidden;
    say(get('lampInfo'),mix.light?'moreLight':'windowOnly');
    if(tab==='choose')picker();
  }

  // Both light studies are previews. Commit only when the user explicitly
  // picks the displayed angle. Leaving the page restores the original light.
  const sweep=get('sweep'),find=get('findGlint');
  const sweepLabel=sweep.querySelector('span'),findLabel=find.querySelector('span');
  let run=0,preview=null;
  function showAngle(angle){
    if(angle===preview)return;
    preview=angle;
    onMix({...mix,angle});
    range('angle',angle,angle+'°');
  }
  function stopSweep(){
    if(!run&&preview===null)return;
    cancelAnimationFrame(run);
    run=0;
    preview=null;
    say(sweepLabel,'sweep');
    say(findLabel,'find');
    onMix(mix);
    range('angle',mix.angle,mix.angle+'°');
  }
  sweep.onclick=()=>{
    if(run||preview!==null){
      const angle=preview;
      if(angle===null||angle===mix.angle)stopSweep();
      else edit(()=>mix.angle=angle);
      return;
    }
    const from=mix.angle;
    let last=performance.now(),travel=0,speed=.043;
    say(sweepLabel,'stop');
    function step(now){
      const dt=Math.min(55,Math.max(0,now-last));
      last=now;
      travel+=dt*speed;
      if(travel>=360||document.hidden){stopSweep();return;}
      const angle=(from+Math.floor(travel))%360;
      if(angle!==preview){
        // Slow down as a real return enters the eye. Limit the step even
        // on slow phones so a skipped frame cannot skip a whole glint.
        const focus=Math.min(1,glintAt(angle)/.8);
        speed=.043/(1+2.4*focus*focus);
        showAngle(angle);
      }
      run=requestAnimationFrame(step);
    }
    run=requestAnimationFrame(step);
  };

  find.onclick=()=>{
    cancelAnimationFrame(run);
    const from=preview??mix.angle;
    say(sweepLabel,'stop');
    say(findLabel,'searching');
    // Search a few directions per frame on a separate copy of the light.
    // The camera, stones, cut and elevation are always the current ones.
    let offset=12,best=0,distance=0;
    const threshold=.69*mix.power/75;
    function sample(delta){
      const value=glintAt((from+delta)%360);
      if(value>best){best=value;distance=delta;}
    }
    function search(){
      if(document.hidden){stopSweep();return;}
      const until=performance.now()+3;
      do{
        sample(offset);
        offset+=3;
      }while(offset<=360&&best<threshold&&performance.now()<until);
      if(offset<=360&&best<threshold){run=requestAnimationFrame(search);return;}
      const coarse=distance;
      if(coarse)for(let i=coarse-2;i<=coarse+3;i++)sample(i);
      if(best<threshold*.3){
        stopSweep();
        tell('noGlint');
        return;
      }
      // Approach the chosen angle over the last few degrees so the eye
      // sees the facet light up, then hold it until a new action.
      const start=performance.now();
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:560;
      function settle(now){
        const t=duration?Math.min(1,(now-start)/duration):1;
        const remaining=Math.round(10*(1-t)*(1-t));
        showAngle((from+distance-remaining+360)%360);
        if(t<1){run=requestAnimationFrame(settle);return;}
        run=0;
        say(findLabel,'again');
        say(sweepLabel,'keep');
      }
      run=requestAnimationFrame(settle);
    }
    run=requestAnimationFrame(search);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSweep();});

  function edit(change){
    stopSweep();
    remember();
    change();
    refresh();
    store();
  }
  get('rewind').onclick=()=>{
    stopSweep();
    if(!history.length)return;
    ({mix,book,removedPresets}=history.pop());
    clearNotice();
    if(tab==='journal')pages();
    refresh();
    store();
  };
  get('dice').onclick=()=>{edit(()=>mix={...surprise(),size:mix.size});panel('mix');};
  get('resetSize').onclick=()=>edit(()=>mix.size=sizeRange.max);
  each('panel',(b,id)=>b.onclick=()=>panel(id));
  each('edit',(b,i)=>b.onclick=event=>{
    editing=+i;
    panel('choose');
    if(!event.detail)get('paletteBack').focus({preventScroll:true});
  });
  get('paletteBack').onclick=event=>{
    panel('mix');
    if(!event.detail)tray.querySelector('[data-edit="'+editing+'"]').focus({preventScroll:true});
  };
  each('id',(b,i)=>b.onclick=()=>edit(()=>current().color=shades[i]));
  each('cut',(b,i)=>b.onclick=()=>edit(()=>current().cut=+i));
  each('source',(b,i)=>b.onclick=()=>edit(()=>mix.light=+i));
  get('resetLight').onclick=()=>edit(()=>{
    const {light,power,angle,elevation}=defaults();
    Object.assign(mix,{light,power,angle,elevation});
  });

  // Preserve the other three ratios throughout a drag, even when crossing
  // 100%. One gesture is one undo operation, independent of input frequency.
  for(const el of all('input[type=range],input[type=color]')){
    let start;
    el.oninput=()=>{
      const value=el.value;
      if(!start){stopSweep();remember();start=mix.weights.slice();}
      if(el.id==='paint')current().color=value;
      else if(el.id.startsWith('part'))mix.weights=adjust(start,+el.id.slice(-1),+value);
      else mix[el.id]=+value;
      refresh();
    };
    el.onchange=el.onblur=el.onpointercancel=()=>{
      if(start){start=null;store();}
    };
  }
  function pages(){
    const list=get('pages');
    list.replaceChildren();
    const available=presets.filter(p=>!removedPresets.includes(p.id));
    if(!book.length&&!available.length){
      const blank=document.createElement('p');
      blank.textContent=t.empty;
      list.append(blank);
    }
    for(const entry of [...book,...available]){
      const row=document.createElement('div');
      const apply=document.createElement('button');
      apply.className='recipe';
      apply.innerHTML='<span class="samples">'+faces(entry.mix)+'</span><b></b><small>'+
        icon(lights[entry.mix.light])+t.sources[entry.mix.light]+'</small>';
      const name=entry.id?t.presets[entry.id]:entry.name;
      apply.querySelector('b').textContent=name;
      apply.onclick=()=>{
        // Saved recipes recall their size. Built-in palettes keep the ruler.
        edit(()=>{
          const size=entry.id?mix.size:entry.mix.size;
          mix={...structuredClone(entry.mix),size};
        });
        panel('mix');
      };
      const remove=document.createElement('button');
      remove.setAttribute('aria-label',t.remove+' '+name);
      remove.innerHTML=icon('cross');
      remove.onclick=()=>{
        remember();
        if(entry.id)removedPresets=[...removedPresets,entry.id];
        else book=book.filter(item=>item!==entry);
        pages();
        get('rewind').disabled=false;
        if(store())tell('removed');
      };
      row.append(apply,remove);
      list.append(row);
    }
  }
  get('saveRecipe').onsubmit=e=>{
    e.preventDefault();
    const field=get('recipeName'),name=field.value.trim()||t.favorite+' '+(book.length+1);
    remember();
    book=[{name,mix:structuredClone(mix)},...book];
    field.value='';
    get('rewind').disabled=false;
    pages();
    get('pages').scrollTop=0;
    if(store())tell('saved');
  };
  panel('mix');
  return {
    refresh,close:stopSweep,
    translate(){
      updateColors();
      if(tab==='choose')picker();
      if(tab==='journal')pages();
    },
    open(name='mix'){panel(name);refresh();},
    back(){
      if(tab==='mix')return false;
      if(tab==='choose')get('paletteBack').click();
      else{
        panel('mix');
        tray.querySelector('[data-panel="mix"]').focus({preventScroll:true});
      }
      return true;
    }
  };
}
