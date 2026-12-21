// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bowlGestures,pinchView} from '../jeweller/gestures.js';

function setup(){
  const canvas=new EventTarget(),captured=new Set(),stirs=[],frames=[];
  canvas.setPointerCapture=id=>captured.add(id);
  canvas.hasPointerCapture=id=>captured.has(id);
  canvas.releasePointerCapture=id=>captured.delete(id);
  canvas.getBoundingClientRect=()=>({left:20,top:50,width:400,height:600});
  const bowl={
    prime:e=>e.clientX>=80,
    finger(e,begin){stirs.push(begin?'start':'drag');return true;},
    release(drop){stirs.push(drop?'drop':'cancel');}
  };
  const input=bowlGestures(canvas,bowl,e=>e,(w,h,zoom,x,y)=>frames.push({zoom,x,y}));
  input.frame(400,600,30,400);
  function send(type,id,x,y=320,pointerType='touch'){
    canvas.dispatchEvent(Object.assign(new Event('pointer'+type),{
      pointerId:id,clientX:x,clientY:y,pointerType,isPrimary:id===1,button:0
    }));
    if(type==='up'||type==='cancel')captured.delete(id);
  }
  return {canvas,send,stirs,input,captured,last:()=>frames.at(-1)};
}

test('the focal point follows both fingers and the view is bounded',()=>{
  const view={zoom:1.5,x:.1,y:-.06};
  const from={distance:80,x:.2,y:.12},to={distance:120,x:.1,y:.19};
  const next=pinchView(view,from,to);
  assert.equal(next.zoom,2.25);
  for(const axis of ['x','y']){
    const point=(from[axis]-view[axis])/view.zoom;
    assert.ok(Math.abs(point*next.zoom+next[axis]-to[axis])<1e-8);
  }
  assert.deepEqual(pinchView(view,from,{distance:20,x:2,y:2}),{zoom:1,x:0,y:0});
  const far=pinchView(view,from,{distance:800,x:9,y:-7});
  assert.equal(far.zoom,3);
  assert.ok(Math.abs(far.x)<1&&Math.abs(far.y)<1);
});

test('pinching and lifting one finger never stirs or drops a stone',()=>{
  const {send,stirs,last}=setup();
  send('down',1,180);
  send('down',2,260);
  send('move',1,150);
  send('move',2,310);
  assert.deepEqual(last(),{zoom:2,x:-10,y:30});
  send('up',2,310);
  send('move',1,230);
  send('up',1,230);
  assert.deepEqual(stirs,[]);
  send('down',1,190);
  send('up',1,190);
  assert.deepEqual(stirs,['start','drop']);
});

test('a second finger cancels a drag and a lost gesture cannot trap the next touch',()=>{
  const {send,stirs,input,captured}=setup();
  send('down',1,110);
  send('move',1,135);
  send('down',2,310);
  send('cancel',1,135);
  send('up',2,310);
  assert.deepEqual(stirs,['start','drag','cancel']);
  send('down',1,140);
  input.cancel();
  assert.equal(captured.size,0);
  send('down',1,110,320,'mouse');
  send('up',1,110,320,'mouse');
  assert.deepEqual(stirs,['start','drag','cancel','start','drop']);
});

test('pinches may start outside the rim and survive a layout change',()=>{
  const {send,stirs,input,last}=setup();
  send('down',1,60);
  send('down',2,260);
  send('move',2,360);
  send('up',2,360);
  send('up',1,60);
  const before=last();
  assert.equal(before.zoom,1.5);
  input.frame(200,300,10,200);
  assert.equal(last().x,before.x/2);
  assert.equal(last().zoom,before.zoom);
  input.reset();
  input.frame(200,300,10,200);
  assert.equal(last().zoom,1);
  assert.deepEqual(stirs,[]);
});

test('trackpad pinch events never double-count a touch zoom or consume plain scrolling',()=>{
  const {canvas,send,stirs,last}=setup();
  const emit=(type,props)=>canvas.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),
    {clientX:220,clientY:320},props));
  assert.equal(emit('wheel',{deltaMode:0,deltaY:-70}),true);
  assert.equal(last().zoom,1);
  assert.equal(emit('wheel',{ctrlKey:true,deltaMode:0,deltaY:-100*Math.log(2)}),false);
  assert.equal(last().zoom,2);
  emit('gesturestart',{scale:1});
  emit('gesturechange',{scale:.5});
  emit('gestureend');
  assert.equal(last().zoom,1);
  send('down',1,180);
  send('down',2,260);
  emit('gesturestart',{scale:1});
  emit('gesturechange',{scale:2});
  assert.equal(last().zoom,1);
  send('up',1,180);
  send('up',2,260);
  assert.deepEqual(stirs,[]);
});
