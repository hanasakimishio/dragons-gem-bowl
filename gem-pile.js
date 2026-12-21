// SPDX-License-Identifier: GPL-3.0-only
import {gemCount,sizeRange,total,validSize} from "./gem-mix.js?v=3";

// Metres in the bowl's local frame. The cut bowl widens from its heavy foot
// to the lip. Each side of the profile gives a plane in (radius, height).
export const inside = [[.111,.116],[.163,.139],[.207,.183],[.236,.234],[.248,.277],[.25,.306]];
export const sides = 48;
const inset = Math.cos(Math.PI/sides);
const walls = inside.slice(1).map(([r,y],i)=>{
  const [r0,y0] = inside[i];
  const slope = (r-r0)*inset/(y-y0);
  const nx = 1/Math.hypot(1,slope);
  return {nx,ny:-slope*nx,b:(r*inset-y*slope)*nx};
});
// Keep the entire stone inside the lip even when the pile is disturbed.
walls.push({nx:1,ny:0,b:.25*inset});
function confine(p) {
  const reach=p.size;
  p.y=Math.max(inside[0][1]+reach,p.y);
  const d=Math.sqrt(p.x*p.x+p.z*p.z);
  let r=d;
  for (const w of walls) {
    const out=r*w.nx+p.y*w.ny+reach-w.b;
    if(out>0){r-=w.nx*out;p.y-=w.ny*out;}
  }
  if(r<d){p.x*=r/d;p.z*=r/d;}
}

// Fixed-step granular contacts. Only search the adjacent cells, and put the
// pile to sleep after the last loose gems have fallen back into the hollow.
const step=1/60;
export function gemPile(percent=sizeRange.initial,settled) {
  if(!validSize(percent))throw new RangeError('Invalid diamond size');
  const scale=percent/100, count=gemCount(percent);
  const cells=2*Math.ceil(8/scale),cell=.045*scale,offsets=[];
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)
    offsets.push((y*cells+x)*cells+z);
  let seed=1724;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const stones=settled??[];
  function pour(batch,limit,amount,fine){
    for(let i=batch.length;i<limit;i++){
      const t=i/amount, a=(fine?count-amount+i:i)*2.39996;
      const d=(fine ? .235 : .116+.105*Math.sqrt(t))*Math.sqrt(random());
      const r=scale*(fine ? .005+.0045*random() : .0144+.0076*random());
      const y=fine ? .354+.031*t-.90*d*d : .145+t*.201;
      const p={x:d*Math.sin(a),z:d*Math.cos(a),y,
        r,mass:r**3,size:r*1.177,vx:0,vy:0,vz:0,rollX:0,rollZ:0,spin:0,
        kind:random()<.26?1:0,tint:random(),yaw:random()*Math.PI*2,
        tilt:(random()-.5)*2.15,lean:(random()-.5)*1.7};
      confine(p);
      batch.push(p);
    }
  }
  const heads=new Int16Array(cells**3), next=new Int16Array(count);
  // Cache nearby pairs for the pressure iterations. Include a small
  // skin around each contact so the two corrective passes also find
  // neighbours displaced by the fingertip. Keep the packing unchanged.
  const starts=new Uint32Array(count+1);
  let neighbours=new Uint16Array(count*14);
  function contacts(packing,repeat,initial){
    if(repeat){
      for(let i=0;i<stones.length;i++){
        const p=stones[i];
        for(let a=starts[i];a<starts[i+1];a++)resolve(p,stones[neighbours[a]],false);
      }
      return;
    }
    let pairs=0;

    heads.fill(-1);
    for(let i=0;i<stones.length;i++){
      const p=stones[i];
      const key=(Math.floor(p.y/cell)*cells+Math.floor(p.x/cell)+cells/2)*cells+Math.floor(p.z/cell)+cells/2;
      for(let k=0;k<offsets.length;k++){
        for(let j=heads[key+offsets[k]];j>=0;j=next[j]){
          const b=stones[j];
          if(!initial){
            const x=p.x-b.x,y=p.y-b.y,z=p.z-b.z;
            const r=p.r+b.r+.15*Math.abs(p.r-b.r)+.008*scale;
            if(x*x+y*y+z*z>r*r)continue;
            if(pairs===neighbours.length){
              const more=new Uint16Array(pairs*2);
              more.set(neighbours);neighbours=more;
            }
            neighbours[pairs++]=j;
          }
          resolve(p,b,packing);
        }
      }
      starts[i+1]=pairs;
      next[i]=heads[key];heads[key]=i;
    }
  }

  function resolve(p,b,packing){
    const x=p.x-b.x,y=p.y-b.y,z=p.z-b.z,d=x*x+y*y+z*z;
    const r=p.r+b.r+.15*Math.abs(p.r-b.r);
    if(d>=r*r||d<1e-12)return;
    const share=b.mass/(p.mass+b.mass);
    const s=r/Math.sqrt(d)-1, h=s*share, l=s-h;
    p.x+=x*h;p.y+=y*h;p.z+=z*h;
    b.x-=x*l;b.y-=y*l;b.z-=z*l;
    if(!packing){
      // Damp relative sliding along the contact plane. This lets the
      // small diamonds ride along when a heavier stone rolls under them.
      const u=x-(p.ox-b.ox),v=y-(p.oy-b.oy),w=z-(p.oz-b.oz);
      const normal=(x*u+y*v+z*w)/d;
      const tx=u-normal*x,ty=v-normal*y,tz=w-normal*z;
      const friction=.275,fp=friction*share,fb=friction-fp;
      p.x-=tx*fp;p.y-=ty*fp;p.z-=tz*fp;
      b.x+=tx*fb;b.y+=ty*fb;b.z+=tz*fb;
    }
  }

  let down=false, x=0,z=0, targetX=0,targetZ=0, depth=0,tap=0,sleep=0,lag=0;
  function advance(initial,packing=false){
    const dx=targetX-x,dz=targetZ-z;
    const drag=Math.min(.42,.023/Math.max(1e-5,Math.hypot(dx,dz)));
    x+=dx*drag;z+=dz*drag;
    depth=Math.max(0,Math.min(1,depth+(down || tap>0 ? .078 : -.077)));
    tap=Math.max(0,tap-step);
    const tip=.409-depth*(.151-.8*(x*x+z*z)),reach=.046+.03*depth;
    for(const p of stones){
      p.ox=p.x;p.oy=p.y;p.oz=p.z;
      // Compact the base quickly, then use smaller displacements so the
      // loose grains can settle into the spaces between the crowns.
      const slope=Math.max(0,p.y-.282)*(packing ? .165 : .038);
      p.x+=p.vx-p.x*slope;
      p.z+=p.vz-p.z*slope;
      p.y+=p.vy-(packing ? .00128 : .00039);
    }
    for(let pass=0;pass<3;pass++){
      contacts(packing,!initial && pass>0,initial);
      for(const p of stones){
        if(depth>0 && p.y>tip-reach-p.r){
          // Rounded fingertip and vertical shaft. The stones slide sideways
          // along the finger, never through the bottom or out of the bowl.
          const u=p.x-x,w=p.z-z,v=Math.min(0,p.y-tip);
          const d2=u*u+w*w+v*v, r=reach+p.r;
          if(d2<r*r && d2>1e-10){
            const k=(r/Math.sqrt(d2)-1)*.62;
            p.x+=u*k;p.z+=w*k;p.y+=v*k*.61;
          }
        }
        // Overburden can spread out over the rest of the heap. Limit the
        // amount of lift transferred through the column during a fast sweep.
        p.y=Math.min(p.y,.404-p.r-.9*(p.x*p.x+p.z*p.z));
        confine(p);
      }
    }
    for(const p of stones){
      const a=p.x-p.ox,b=p.y-p.oy,c=p.z-p.oz;
      const damping=Math.min(.84,.011/Math.max(1e-5,Math.sqrt(a*a+b*b+c*c)));
      p.vx=a*damping;p.vy=b*damping;p.vz=c*damping;
      if(!initial){
        p.rollX+=c*.71/p.r;p.rollZ-=a*.71/p.r;
        p.spin+=(a*p.z-c*p.x)*1.2/p.r;
      }
    }
  }
  if(!settled){
    // Draw the original set first so all 912 keep their relative sizes,
    // cut and tilt. Add the same proportion of small and large stones.
    const fine=[],fineCount=Math.round(count/3),largeCount=count-fineCount;
    const small=Math.round(total/3),large=total-small;
    pour(stones,large,largeCount,false);
    pour(fine,small,fineCount,true);
    pour(stones,largeCount,largeCount,false);
    pour(fine,fineCount,fineCount,true);
    for(let i=0;i<48;i++)advance(true,true);
    stones.push(...fine);
    for(let i=0;i<44;i++)advance(true);
  }
  return {
    stones,percent,
    // Preview directly from each original radius, never from the last drag.
    previewSize(value){
      const ratio=value/percent;
      for(const p of stones)p.size=p.r*1.177*ratio;
    },
    get active(){return sleep>0;},
    press(u,v){
      if(!down){x=u;z=v;tap=.102;}
      targetX=u;targetZ=v;down=true;sleep=1.05;
    },
    release(){down=false;sleep=1.05;},
    update(dt){
      if(!this.active)return false;
      lag+=Math.min(dt,.067);
      if(lag<step)return false;
      while(lag>=step){advance(false);lag-=step;sleep-=step;}
      return true;
    }
  };
}
