// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from './vendor/three.module.js';

// Unroll the side of the bowl once. A Voronoi network forms the main
// fractures. A finer break can split each shard, especially near the foot.
export function crackleMap(){
  const pitch=14,cols=112,rows=12,w=cols*pitch,h=rows*pitch;
  const pixels=new Uint8Array(w*h*4);
  for(let i=0;i<pixels.length;i+=4)pixels[i]=255;
  let seed=17294;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const index=(x,y)=>4*(w*y+(x+w)%w);

  // A hairline can be thinner than a pixel. Use one plane per break
  // so filtering the two sides never cancels the slope at its centre.
  function segment(x,y,dx,dy,length,depth){
    const side=random()<.5?1:-1;
    const endX=x+dx*length,endY=y+dy*length;
    const x0=Math.floor(Math.min(x,endX)-3),x1=Math.ceil(Math.max(x,endX)+3);
    const y0=Math.max(0,Math.floor(Math.min(y,endY)-3)),y1=Math.min(h-1,Math.ceil(Math.max(y,endY)+3));
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const u=i-x,v=j-y,t=Math.min(length,Math.max(0,u*dx+v*dy));
      const a=u-t*dx,b=v-t*dy,r=Math.sqrt(a*a+b*b)*64;
      const k=index(i,j);
      if(r>=pixels[k])continue;
      pixels[k]=r;
      pixels[k+1]=128-127*dy*side;
      pixels[k+2]=128+127*dx*side;
      pixels[k+3]=255*depth;
    }
  }

  // A loose scatter of centres around the circumference. Wrap the
  // neighbours so the last cracks end precisely where the first begin.
  const seeds=Array.from({length:cols*(rows+2)},(_,i)=>({
    x:pitch*(i%cols+random()),y:pitch*(Math.floor(i/cols)-1+random())
  }));
  // Only the surrounding three pitches can clip a boundary. Keep
  // generation linear in the number of shards at this finer spacing.
  for(const [i,p] of seeds.entries()){
    const planes=[],row=Math.floor(i/cols),col=i%cols;
    const first=Math.max(0,row-3),last=Math.min(rows+1,row+3);
    for(let r=first;r<=last;r++)for(let c=col-3;c<=col+3;c++){
      const q=seeds[r*cols+(c+cols)%cols];
      if(q===p)continue;
      let x=q.x-p.x,y=q.y-p.y;
      if(Math.abs(x)>w/2)x-=Math.sign(x)*w;
      const d=x*x+y*y;
      if(d<9*pitch*pitch)planes.push({x,y,limit:d*.5});
    }
    // Clip a straight crack to the edges of this shard. Only one of
    // the two neighbours traces their shared boundary.
    function crack(x,y,dx,dy,depth){
      let from=-pitch*2,to=pitch*2;
      for(const plane of planes){
        const slope=dx*plane.x+dy*plane.y;
        const dist=plane.limit-x*plane.x-y*plane.y;
        if(slope>1e-5)to=Math.min(to,dist/slope);
        else if(slope< -1e-5)from=Math.max(from,dist/slope);
        else if(dist< -1e-5)return;
        if(from>=to)return;
      }
      segment(p.x+x+dx*from,p.y+y+dy*from,dx,dy,to-from,depth);
    }
    for(const {x,y} of planes){
      if(x<=0)continue;
      const length=Math.hypot(x,y);
      crack(x*.5,y*.5,-y/length,x/length,.47+.52*random());
    }
    if(random()>.93-.53*p.y/h)continue;
    const a=random()*Math.PI;
    crack(0,0,Math.cos(a),Math.sin(a),.26+.48*random());
  }
  const map=new THREE.DataTexture(pixels,w,h);
  map.wrapS=THREE.RepeatWrapping;
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}
