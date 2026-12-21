// SPDX-License-Identifier: GPL-3.0-only

// Pan in units of the fitted bowl so a change of layout keeps the same detail
// in view. The point under the original midpoint follows both fingertips.
export function pinchView(view,from,to){
  const zoom=Math.max(1,Math.min(3,view.zoom*to.distance/from.distance));
  const pan=(axis,limit)=>{
    const extent=limit*(zoom-1);
    const delta=to[axis]-(from[axis]-view[axis])*zoom/view.zoom;
    return Math.min(extent,Math.max(-extent,delta));
  };
  return {zoom,x:pan('x',.46),y:pan('y',.33)};
}

export function bowlGestures(canvas,bowl,ray,project){
  const touches=new Map();
  let view={zoom:1,x:0,y:0},frame,pinch,trackpad;
  let finger=null,waiting,timer;

  function apply(){
    const {width,height,offset,span}=frame;
    project(width,height,view.zoom,-view.x*span,offset-view.y*span);
  }
  function focus(x,y,distance){
    const box=canvas.getBoundingClientRect();
    const scale=frame.width/box.width;
    return {
      x:(x-box.left-box.width/2)*scale/frame.span,
      y:((y-box.top-box.height/2)*scale+frame.offset)/frame.span,
      distance
    };
  }
  function pair(){
    const [a,b]=touches.values();
    return focus((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,
      Math.max(8,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)));
  }
  function beginStir(){
    clearTimeout(timer);
    if(waiting&&bowl.finger(ray(waiting),true))finger=waiting.pointerId;
    waiting=null;
  }
  function endStir(drop){
    clearTimeout(timer);
    waiting=null;
    if(finger!==null)bowl.release(drop);
    finger=null;
  }
  canvas.addEventListener('pointerdown',event=>{
    const id=event.pointerId;
    if(event.button!==0)return;
    if(event.pointerType!=='touch'){
      if(!event.isPrimary||touches.size||finger!==null||!bowl.finger(ray(event),true))return;
      finger=id;
      canvas.setPointerCapture(id);
      return;
    }
    // Track even a first finger outside the rim. Only the canvas owns a pinch.
    trackpad=null;
    touches.set(id,event);
    canvas.setPointerCapture(id);
    if(touches.size>1){
      endStir(false);
      pinch=touches.size===2 ? {view,from:pair()} : null;
    }else if(event.isPrimary&&finger===null&&bowl.prime(ray(event))){
      // Unlock audio within the trusted touch, but wait briefly for a second
      // finger before disturbing the pile. A drag or tap needn't wait.
      waiting=event;
      timer=setTimeout(beginStir,90);
    }
  });
  canvas.addEventListener('pointermove',event=>{
    const id=event.pointerId;
    if(touches.has(id)){
      touches.set(id,event);
      if(pinch){
        view=pinchView(pinch.view,pinch.from,pair());
        apply();
        return;
      }
      if(waiting&&Math.hypot(event.clientX-waiting.clientX,event.clientY-waiting.clientY)>4)
        beginStir();
    }
    if(id===finger)bowl.finger(ray(event),false);
  });
  function lift(event){
    const drop=event.type==='pointerup',id=event.pointerId;
    if(id===waiting?.pointerId&&drop)beginStir();
    if(id===finger||id===waiting?.pointerId)endStir(drop);
    // Never turn the last finger of a pinch into a new stirring gesture.
    if(touches.delete(id))pinch=touches.size===2 ? {view,from:pair()} : null;
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(name,lift);

  // A trackpad can send a modified wheel event or WebKit's gesture events.
  // Leave ordinary scrolling and zoom outside the canvas to the browser.
  canvas.addEventListener('wheel',event=>{
    if(!event.ctrlKey||event.deltaMode!==0||!event.cancelable||touches.size||trackpad||finger!==null)return;
    event.preventDefault();
    const at=focus(event.clientX,event.clientY,1);
    view=pinchView(view,at,{...at,distance:Math.exp(-event.deltaY*.01)});
    apply();
  },{passive:false});
  canvas.addEventListener('gesturestart',event=>{
    event.preventDefault();
    if(!touches.size&&finger===null)
      trackpad={view,from:focus(event.clientX,event.clientY,event.scale||1)};
  });
  canvas.addEventListener('gesturechange',event=>{
    event.preventDefault();
    if(!trackpad||touches.size)return;
    view=pinchView(trackpad.view,trackpad.from,focus(event.clientX,event.clientY,event.scale));
    apply();
  });
  canvas.addEventListener('gestureend',()=>{trackpad=null;});

  function cancel(){
    const captured=finger;
    endStir(false);
    pinch=trackpad=null;
    if(captured!==null&&canvas.hasPointerCapture(captured))canvas.releasePointerCapture(captured);
    for(const id of touches.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    touches.clear();
  }
  return {
    cancel,
    reset(){view={zoom:1,x:0,y:0};},
    frame(width,height,offset,span){
      cancel();
      frame={width,height,offset,span};
      apply();
    }
  };
}
