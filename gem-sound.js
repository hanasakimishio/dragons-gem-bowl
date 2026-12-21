// SPDX-License-Identifier: GPL-3.0-only

// Real hand-rolled and falling pebbles. See sounds/pebbles.txt for the
// two recordings, their licences and the edits made to the samples.
export function gemSound(env=globalThis){
  const url=new URL('./sounds/pebbles.wav',import.meta.url);
  const last=[-1,-1,-1,-1];
  let ctx,level,file,buffer,decoding=false,previousType;
  let enabled=true,held=false,pending;
  let sx,sz,travel,previous,next,distance;

  // Fetch ahead of time, but leave the device's audio session alone until
  // a finger touches the stones or the user explicitly turns sound on.
  function preload(){
    if(!enabled||file||buffer)return;
    file=env.fetch(url).then(r=>{
      if(!r.ok)throw Error('Pebbles: '+r.status);
      return r.arrayBuffer();
    }).catch(()=>{file=null;return null;});
  }
  async function decode(){
    if(buffer||decoding)return;
    preload();
    decoding=true;
    try{
      const data=await file;
      if(!ctx||!data)return;
      buffer=await ctx.decodeAudioData(data);
    }catch{
      // Decoding consumes the ArrayBuffer. Fetch a fresh copy on retry.
      file=null;
      return;
    }finally{decoding=false;}
    file=null;
    flush();
  }

  // WebKit can route Web Audio differently from a directly played WAV.
  // Only change a default session and restore it when we leave the bowl.
  function usePlayback(){
    try{
      const session=env.navigator?.audioSession;
      const type=session?.type;
      if(type==='auto'||type==='ambient'){
        session.type='playback';
        previousType=type;
      }
    }catch{} // The Audio Session API is optional.
  }
  function pause(){
    held=false;
    pending=null;
    if(ctx){
      level?.disconnect();
      if(ctx.state!=='closed')ctx.close().catch(()=>{});
      ctx=level=null;
    }
    if(previousType){
      try{
        const session=env.navigator.audioSession;
        if(session.type==='playback')session.type=previousType;
      }catch{}
      previousType=null;
    }
  }
  function wake(){
    const Audio=env.AudioContext||env.webkitAudioContext;
    if(!Audio||!enabled||env.document.hidden)return false;
    usePlayback();
    try{
      if(!ctx||ctx.state==='closed'){
        ctx=new Audio();
        next=ctx.currentTime; // An old context's clock may be far ahead.
        level=ctx.createGain();
        level.connect(ctx.destination);
      }
      // Call resume synchronously, while the user gesture is still active.
      // Safari may grant activation on finger-up or report an interruption.
      if(ctx.state==='suspended'||ctx.state==='interrupted'){
        ctx.resume().then(flush,()=>{});
      }
    }catch{
      pause();
      return false;
    }
    decode();
    return true;
  }
  // A cold download or a blocked context mustn't queue a whole drag.
  function play(group,when){
    pending={group,when};
    flush();
  }
  // Four 200 ms slots per gesture. Keep the naturally irregular little
  // impacts within a take together, and don't repeat the last take.
  function flush(){
    if(!pending||!buffer||ctx?.state!=='running'||env.document.hidden)return;
    const {group,when}=pending;
    pending=null;
    let take=Math.floor(Math.random()*(last[group]<0?4:3));
    if(last[group]>=0&&take>=last[group])take++;
    last[group]=take;
    const source=ctx.createBufferSource();
    source.buffer=buffer;
    source.playbackRate.value=.91+.10*Math.random();
    source.connect(level);
    source.start(Math.max(when,ctx.currentTime),.2*(group*4+take),.2);
  }
  return {
    preload,pause,wake,
    cancel(){held=false;pending=null;},
    enable(on){
      if(enabled===on)return;
      enabled=on;
      if(!on)pause();
      else if(wake())play(0,ctx.currentTime);
    },
    sweep(x,z,begin){
      if(!enabled||env.document.hidden)return;
      if(begin){
        if(!wake())return;
        held=true;
        previous=ctx.currentTime;
        play(0,previous);
        next=previous+.122;
        distance=.035;
        travel=0;
      }else{
        if(!held)return;
        const step=Math.hypot(x-sx,z-sz);
        travel+=step;
        const now=ctx.currentTime;
        if(step>.0001&&travel>=distance&&now>=next){
          const fast=travel/(now-previous)>.42;
          play(fast?2:1,now);
          previous=now;
          next=now+(fast ? .091 : .071)+Math.random()*.049;
          distance=.023+Math.random()*.018;
          travel=0;
        }
      }
      sx=x;sz=z;
    },
    finish(){
      if(!held)return;
      held=false;
      if(wake())play(3,Math.max(ctx.currentTime+.028,next+.016));
    }
  };
}
