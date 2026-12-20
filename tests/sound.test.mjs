// SPDX-License-Identifier: GPL-3.0-only
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gemSound } from '../gem-sound.js';

const settle = () => new Promise(resolve => setImmediate(resolve));

function player(initial='suspended') {
  const session={type:'auto'}, contexts=[], resumes=[], plays=[];
  class AudioContext {
    state=initial;
    currentTime=0;
    constructor(){ contexts.push(this); }
    createGain(){ return {connect(){},disconnect(){}}; }
    async decodeAudioData(data){ return data; }
    async resume(){ resumes.push(this.state); this.state='running'; }
    async close(){ this.state='closed'; }
    createBufferSource(){
      return {
        playbackRate:{},connect(){},
        start:(time,offset,duration)=>plays.push({
          state:this.state, group:Math.floor(offset/.8), time, duration
        })
      };
    }
  }
  const env={
    AudioContext, navigator:{audioSession:session}, document:{hidden:false},
    fetch:async()=>({ok:true, arrayBuffer:async()=>new ArrayBuffer(16)})
  };
  const sound=gemSound(env);
  return {env,session,contexts,resumes,plays,sound,touch:()=>sound.sweep(0,0,true)};
}

test('preloading is silent and a touch resumes interrupted Web Audio before decoding', async () => {
  const {sound,touch,contexts,session,resumes,plays}=player('interrupted');
  sound.preload();
  await settle();
  assert.equal(contexts.length,0);
  assert.equal(session.type,'auto');
  touch();
  assert.deepEqual(resumes,['interrupted']);
  assert.equal(session.type,'playback');
  await settle();
  contexts[0].currentTime=.3;
  sound.sweep(.06,0,false);
  contexts[0].state='interrupted';
  sound.finish();
  await settle();
  assert.deepEqual(resumes,['interrupted','interrupted']);
  assert.deepEqual(plays.map(p=>p.group),[0,1,3]);
  assert.ok(plays.every(p=>p.state==='running'&&p.duration===.2));
});

test('finger-up retries a blocked touch without replaying a backlog', async () => {
  const {env,sound,touch,plays}=player();
  let attempts=0;
  env.AudioContext.prototype.resume=async function(){
    if(++attempts===1)throw Error('Activation required');
    this.state='running';
  };
  touch();
  await settle();
  assert.equal(plays.length,0);
  sound.finish();
  await settle();
  assert.equal(attempts,2);
  assert.deepEqual(plays.map(p=>p.group),[3]);
});

test('muting cancels pending sound and unmuting plays one sample from the button', async () => {
  const {sound,touch,contexts,session,resumes,plays}=player();
  touch();
  sound.enable(false);
  touch();
  sound.finish();
  await settle();
  assert.equal(plays.length,0);
  assert.equal(session.type,'auto');
  assert.equal(contexts[0].state,'closed');
  sound.enable(true);
  await settle();
  assert.deepEqual(resumes,['suspended','suspended']);
  assert.deepEqual(plays.map(p=>p.group),[0]);
});

test('leaving during decode discards the drag and keeps the recording for the next touch', async () => {
  const {env,sound,touch,session,contexts,plays}=player();
  const decode=Promise.withResolvers();
  let count=0;
  env.AudioContext.prototype.decodeAudioData=()=>{count++;return decode.promise;};
  session.type='ambient';
  touch();
  await settle();
  env.document.hidden=true;
  sound.pause();
  sound.pause();
  touch();
  assert.equal(session.type,'ambient');
  decode.resolve(new ArrayBuffer(16));
  await settle();
  env.document.hidden=false;
  sound.finish();
  assert.equal(contexts.length,1);
  assert.equal(plays.length,0);
  touch();
  await settle();
  assert.equal(contexts.length,2);
  assert.equal(count,1);
  assert.deepEqual(plays.map(p=>p.group),[0]);
});

test('the session API is optional and a replacement context uses its own clock', async () => {
  const {env,sound,touch,contexts,plays}=player();
  delete env.navigator.audioSession;
  touch();
  await settle();
  contexts[0].currentTime=60;
  sound.sweep(.06,0,false);
  await contexts[0].close();
  Object.defineProperty(env.navigator,'audioSession',{get(){throw Error('Unavailable');}});
  sound.finish();
  await settle();
  sound.pause();
  assert.equal(contexts.length,2);
  assert.deepEqual(plays.map(p=>p.group),[0,1,3]);
  assert.ok(plays.at(-1).time<.1);
});

test('a failed decode can be retried without replaying earlier touches', async () => {
  const {env,touch,plays}=player();
  let attempts=0;
  env.AudioContext.prototype.decodeAudioData=async data=>{
    if(++attempts===1)throw Error('Bad recording');
    return data;
  };
  touch();
  await settle();
  assert.equal(plays.length,0);
  touch();
  await settle();
  assert.equal(attempts,2);
  assert.deepEqual(plays.map(p=>p.group),[0]);
});
