// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from './vendor/three.module.js';
import {inside,sides} from './gem-pile.js';
import {crackleMap} from './gem-crackle.js';

const V=THREE.Vector3;
const pedestal=-1, foot=0, flank=1, crown=2, hollow=3;

// A flush seat and a single polished rim frame a field of slender facets.
// Stagger both the azimuth and the height of the cuts around the belly.
function iceBowl({vertex,face,band,reeds,mouth}){
  const ring=(r,y)=>mouth.map((_,i)=>vertex(i/reeds,r,y));
  const center=new V(0,.069,0);
  let row=ring(.12,.069);
  row.forEach((p,i)=>face(center,row[(i+1)%row.length],p,foot));
  // Radius, height and offsets along the changing profile at each station.
  const courses=[
    [.139,.073, [0,0,0,0,0,0,0,0]],
    [.175,.104, [3,9,-3,5,-7,1,11,-5]],
    [.208,.144, [10,-6,2,-11,12,-9,4,0]],
    [.237,.184, [-5,-11,8,-2,14,4,-6,10]],
    [.258,.229, [12,-5,2,-14,4,-3,11,-6]],
    [.269,.268, [-10,9,14,-4,8,-13,3,-6]]
  ];
  const azimuth=[.06,-.13,.14,-.06,-.08,.13,-.09,.08];
  const relief=[.008,-.003,0,.009,-.006,.003,.007,-.005];
  const lip=[.264,.3055];
  courses.forEach(([r,y,dy],i)=>{
    const prev=row;
    row=prev.map((_,j)=>{
      const k=j%reeds;
      const offset=i?azimuth[(k+5*i)%reeds]:0;
      const rise=dy[k]*.001;
      const dr=i?relief[(k+3*i)%reeds]:0;
      const [r1,y1]=courses[i+(rise<0?-1:1)]??lip;
      const radius=r+(r1-r)*rise/(y1-y)+dr;
      return vertex((j+offset+.5*(i+1))/reeds,radius,y+rise);
    });
    band(prev,row,i===0?foot:flank);
  });
  const shoulder=ring(...lip);
  const order=row.map((_,j)=>shoulder[(j+courses.length/2)%mouth.length]);
  band(row,order,flank);
  const rim=[shoulder,ring(.2634,.3085),ring(.2603,.311),ring(.253,.311),ring(.2505,.309)];
  for(let j=1;j<rim.length;j++)band(rim[j-1],rim[j],crown);
  band(rim[rim.length-1],mouth,hollow);
}

// The low bowls share the same short spreading foot, curved heel and
// polished straight lip. The lining and seat never move during a swap.
function lowBowl(tools,pattern,strength=1){
  const {vertex,face,band,mouth,reeds}=tools;
  const ring=(r,y)=>mouth.map((_,i)=>vertex(i/reeds,r,y));
  const center=new V(0,.069,0);
  let row=ring(.113,.069);
  row.forEach((p,i)=>face(center,row[(i+1)%row.length],p,pedestal));
  for(const [r,y] of [[.122,.071],[.125,.075],[.124,.079],[.122,.081],[.117,.087],
    [.107,.095],[.106,.10],[.112,.106],[.128,.112],[.145,.118]]){
    const next=ring(r,y);
    band(row,next,pedestal);
    row=next;
  }
  const shoulder=ring(.278,.315);
  function point(u,t,relief=0){
    // A quick turn out of the foot followed by almost straight sides.
    const curve=.7*Math.expm1(-4.25*t)/Math.expm1(-4.25)+.3*t;
    return vertex(u,.145+.133*curve+relief,.118+.197*t);
  }
  pattern(tools,point,row,shoulder,strength);
  const rim=[shoulder,ring(.278,.318),ring(.2765,.321),ring(.273,.3225),
    ring(.262,.3225),ring(.258,.32),ring(.254,.315)];
  for(let j=1;j<rim.length;j++)band(rim[j-1],rim[j],crown);
  band(rim[rim.length-1],mouth,hollow);
}

// The same long undulations bend several smaller folds. Vary their width
// and pitch up the bowl so the waviness flows across rows of vertices.
function glacier({band,reeds,smooth},point,base,rim,strength){
  const rows=[base],steps=26,count=base.length;
  const {sin,cos,PI}=Math;
  for(let j=1;j<steps;j++){
    const t=j/steps,h=PI*t;
    rows.push(base.map((_,i)=>{
      const u=i/reeds,a=2*PI*u+1.37;
      const x=a+.16*sin(1.13*h+2*a)+.084*cos(2.7*h-a)+.048*sin(5*h+3*a);
      const y=h+.14*cos(2*a+h)+.17*sin(4*a-1.4*h);
      const drift=sin(4*x+.5*y)+.72*sin(6*x-y)+.46*cos(2*x+2.6*y);
      const ripple=sin(8*x+.45*y+sin(2*x-1.9*y))+.65*cos(11*x-2.25*y);
      const channel=sin(3*x+.51*y+.45*sin(3*a-1.7*y));
      const cut=.0035*drift+.0024*ripple-.006*Math.exp(-12*channel*channel);
      return point(u,t,cut*strength*Math.min(1,5*t,7*(1-t)));
    }));
  }
  rows.push(rim);
  for(let j=0;j<=steps;j++){
    const row=rows[j];
    for(let i=0;i<count;i++){
      const across=new V().subVectors(row[(i+1)%count],row[(i+count-1)%count]);
      const along=new V().subVectors(rows[Math.min(j+1,steps)][i],rows[Math.max(0,j-1)][i]);
      smooth.set(row[i],across.cross(along).normalize());
    }
    if(j)band(rows[j-1],row,flank);
  }
}

// The top points meet a flat rim. Each pair of crossed bevels frames
// an upper sunburst and leaves a pointed arch below for smaller diamonds.
function sunburst({divisions,reeds,face,join,band},point,base,rim){
  const waist=.708,half=8;
  for(let i=0;i<divisions;i++){
    const grid=(row,k)=>row[(i*reeds+k)%row.length];
    const left=[grid(base,0)],right=[grid(base,reeds)];
    let row=Array.from({length:reeds+1},(_,k)=>grid(base,k));
    const cross=point(i+.5,waist);
    for(let j=1;j<half;j++){
      const t=j/half,s=.5*(1-Math.cos(t*Math.PI/2));
      const next=row.map((_,k)=>{
        const outer=k===0||k===reeds,edge=k===1||k===reeds-1;
        const relief=outer ? 0 : edge ? .007 : (k+j)%2 ? .007 : -.004;
        return point(i+s+k/reeds*(1-2*s),waist*t,relief*Math.min(1,(half-j)/3));
      });
      // Join valleys to valleys, leaving each high point surrounded by
      // four sloping facets instead of a continuous diagonal ridge.
      for(let k=0;k<reeds;k++){
        if((k+j)%2===0)join(row[k],row[k+1],next[k],next[k+1],flank);
        else{
          face(row[k],row[k+1],next[k+1],flank);
          face(row[k],next[k+1],next[k],flank);
        }
      }
      left.push(next[0]);right.push(next[reeds]);
      row=next;
    }
    for(let k=0;k<reeds;k++)face(row[k],row[k+1],cross,flank);
    left.push(cross);right.push(cross);
    for(let j=half-1;j>0;j--){
      const t=j/half,h=1-(1-waist)*t;
      left.push(point(i+.5*t,h));
      right.push(point(i+1-.5*t,h));
    }
    left.push(grid(rim,0));right.push(grid(rim,reeds));
    // Bevel the two sides of the small inverted triangle under the lip.
    let prev;
    for(let j=1;j<=half;j++){
      const h=waist+(1-waist)*j/half;
      const next=Array.from({length:reeds+1},(_,k)=>{
        if(!k)return left[half+j];
        if(k===reeds)return right[half+j];
        if(j===half)return grid(rim,k);
        const f=k/reeds-.5;
        return point(i+.5+f*j/half,h,(Math.abs(f)*.022-.005)*j/half);
      });
      for(let k=0;k<reeds;k++){
        if(prev)join(prev[k],prev[k+1],next[k],next[k+1],flank);
        else face(cross,next[k+1],next[k],flank);
      }
      prev=next;
    }
  }

  // Surround each star with a pair of wide, intersecting polished cuts.
  for(let i=0;i<divisions;i++){
    function contour(scale,rise,depth,pleats=0){
      const outline=[];
      for(let side=0;side<4;side++)for(let j=0;j<half;j++){
        const t=side%2?1-j/half:j/half;
        const lower=side===0||side===3;
        const x=lower ? .5*(1-Math.cos(t*Math.PI/2)) : .5*t;
        const y=lower?waist*t:1-(1-waist)*t;
        const u=x*scale*(side<2?1:-1);
        outline.push(point(i+u,waist+(y-waist)*(lower?rise:scale),depth+(j%2?pleats:0)));
      }
      return outline;
    }
    let loop=contour(1,1,0);
    for(const [width,height,relief,flute] of [[.87,.77,.009,0],[.78,.62,.008,0],[.68,.41,-.006,.013]]){
      const next=contour(width,height,relief,flute);
      band(loop,next,flank);
      loop=next;
    }
    const center=point(i,waist,-.006);
    loop.forEach((p,k)=>face(center,p,loop[(k+1)%loop.length],flank));
  }
}

function carving(divisions,reeds,build,width){
  const triangles=[],edges=new Map(),smooth=new Map();
  function vertex(i,r,y){
    const a=i*Math.PI*2/divisions;
    return new V(r*Math.sin(a),y,r*Math.cos(a));
  }
  function face(a,b,c,zone){
    const normal=new V().subVectors(b,a).cross(new V().subVectors(c,a));
    const area=normal.length();
    normal.normalize();
    const points=[a,b,c],mates=[],heights=[];
    if(zone===flank&&smooth.has(a)){
      triangles.push({points,normal,zone,rounded:true});
      return;
    }
    for(let i=0;i<3;i++){
      const p=points[(i+1)%3],q=points[(i+2)%3];
      heights.push(area/p.distanceTo(q));
      // The two normals at each arris meet on a narrow polished bevel.
      const key=p.clone().add(q).toArray().map(n=>Math.round(n*1e7)).join(',');
      let bisector=edges.get(key);
      if(bisector)bisector.add(normal).normalize();
      else edges.set(key,bisector=normal.clone());
      mates.push(bisector);
    }
    triangles.push({points,normal,heights,mates,zone});
  }
  function join(a,b,c,d,zone){
    face(a,b,c,zone);
    face(c,b,d,zone);
  }
  function band(row,next,zone){
    for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length;
      join(row[i],row[j],next[i],next[j],zone);
    }
  }
  // Split the same 48 inner planes used by the granular solver without
  // moving their apothems. Extra vertices line up with the fluted lip.
  function inner([r,y]){
    const width=divisions*reeds/sides;
    return Array.from({length:divisions*reeds},(_,i)=>{
      const j=Math.floor(i/width);
      return vertex(j*divisions/sides,r,y).lerp(vertex((j+1)*divisions/sides,r,y),i/width-j);
    });
  }
  const lining=inside.map(inner),mouth=lining[lining.length-1];
  build({vertex,face,join,band,divisions,reeds,mouth,smooth});
  for(let j=lining.length-1;j>0;j--)band(lining[j],lining[j-1],hollow);
  const floor=new V(0,inside[0][1],0);
  lining[0].forEach((p,i,row)=>face(floor,p,row[(i+1)%row.length],hollow));

  const pos=[],norm=[],cuts=[],kind=[],adj=[[],[],[]];
  for(const {points,normal,heights,mates,zone,rounded} of triangles){
    for(let i=0;i<3;i++){
      pos.push(...points[i].toArray());
      const n=rounded?smooth.get(points[i]):normal;
      norm.push(n.x,n.y,n.z);
      kind.push(zone);
      for(let j=0;j<3;j++){
        const bevel=rounded?n:mates[j];
        adj[j].push(bevel.x,bevel.y,bevel.z);
        cuts.push(rounded?1:i===j?heights[j]:0);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  geo.setAttribute('dist',new THREE.Float32BufferAttribute(cuts,3));
  geo.setAttribute('zone',new THREE.Float32BufferAttribute(kind,1));
  adj.forEach((data,i)=>geo.setAttribute('edge'+i,new THREE.Float32BufferAttribute(data,3)));
  return {geo,profile:outerProfile(triangles,divisions,width,smooth)};
}

// A ray entering through the lip or the inside wall may meet another
// facet on its way out. Store just one repeat in cylindrical coordinates.
// This lookup holds planes, never colours or a baked-in highlight.
function outerProfile(triangles,divisions,width,smooth){
  const height=256,period=2*Math.PI/divisions;
  const data=new Float32Array(width*height*4);
  const ray=new THREE.Ray(),hit=new V();
  const weights=new V(),blended=new V();
  for(const {points,normal,zone,rounded} of triangles){
    if(zone===hollow||!points.every(p=>p.z>0))continue;
    const cols=points.map(p=>Math.atan2(p.x,p.z)/period*width);
    const rows=points.map(p=>(p.y-.069)/.27*height);
    const x0=Math.max(0,Math.floor(Math.min(...cols))),x1=Math.min(width,Math.ceil(Math.max(...cols)));
    const y0=Math.max(0,Math.floor(Math.min(...rows))),y1=Math.min(height,Math.ceil(Math.max(...rows)));
    for(let x=x0;x<x1;x++){
      const a=(x+.5)*period/width,s=Math.sin(a),c=Math.cos(a);
      ray.direction.set(s,0,c);
      for(let y=y0;y<y1;y++){
        ray.origin.set(0,.069+.27*(y+.5)/height,0);
        if(!ray.intersectTriangle(points[0],points[1],points[2],false,hit))continue;
        const j=4*(y*width+x);
        const r=hit.x*s+hit.z*c;
        if(r<=data[j+3])continue;
        // Preserve continuous normals on the back of the rippled glass too.
        if(rounded){
          THREE.Triangle.getBarycoord(hit,points[0],points[1],points[2],weights);
          blended.copy(smooth.get(points[0])).multiplyScalar(weights.x)
            .addScaledVector(smooth.get(points[1]),weights.y)
            .addScaledVector(smooth.get(points[2]),weights.z).normalize();
        }
        const n=rounded?blended:normal;
        data[j]=n.x*c-n.z*s;
        data[j+1]=n.y;
        data[j+2]=n.x*s+n.z*c;
        data[j+3]=r;
      }
    }
  }
  const map=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.FloatType);
  map.needsUpdate=true;
  return map;
}

// Repeats, rim segments per repeat, shell construction and profile width.
// Keep the centres of the profile samples off shared radial edges.
const patterns={
  ice:[6,sides/6,iceBowl,120],
  glacier:[6,32,tools=>lowBowl(tools,glacier),128],
  crackle:[6,32,tools=>lowBowl(tools,glacier,.21),128],
  star:[8,12,tools=>lowBowl(tools,sunburst),128]
};
export function cutGlass(U,windowRay,keySource,style){
  if(!Object.hasOwn(patterns,style))return null;
  const [divisions]=patterns[style];
  const {geo,profile}=carving(...patterns[style]);
  // Interior half-spaces in (apothem, height), including the upright lip.
  const inset=Math.cos(Math.PI/sides);
  const wall=inside.map(([r,y],i)=>{
    const next=inside[i+1],slope=next?(next[0]-r)*inset/(next[1]-y):0;
    return new THREE.Vector2(r*inset-y*slope,slope);
  });
  const defines={};
  if(style==='glacier'||style==='star'||style==='crackle')defines.LOW_BOWL=1;
  const uniforms={...U,wall:{value:wall},profile:{value:profile},period:{value:2*Math.PI/divisions}};
  if(style==='crackle'){
    defines.CRACKLE=1;
    uniforms.fissures={value:crackleMap()};
  }
  const material=new THREE.ShaderMaterial({
    defines,uniforms,
    transparent:true,
    vertexShader:`
      attribute float zone;
      attribute vec3 dist,edge0,edge1,edge2;
      varying vec3 p,v,n,d,b0,b1,b2;
      varying float part;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        v=cameraPosition-w.xyz;
        p=position;
        n=normal;
        d=dist;
        b0=edge0;b1=edge1;b2=edge2;
        part=zone;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      varying vec3 p,v,n,d,b0,b1,b2;
      varying float part;
      uniform mat4 modelMatrix,projectionMatrix,probeMatrix;
      uniform vec3 uWinN,uWinU,uWinO,uSunDir;
      uniform vec4 uWin,uCandle;
      uniform float uNight,crop,period;
      uniform int phase;
      uniform sampler2D tRoom,tJewels,tWindow,profile;
      #ifdef CRACKLE
      uniform sampler2D fissures;
      #endif
      uniform vec2 wall[${wall.length}];
      ${windowRay}
      ${keySource}
      const float ior=1.545;
      const float sector=${2*Math.PI/sides};
      // The nearest point in the hollow is the last entry into any of
      // its half-spaces. Refit the wall sector at the crossing, since
      // the deep flutes also deflect rays sideways.
      float crossing(vec3 start,vec3 ray,out vec3 normal){
        vec3 q=start;
        float travel=0.;
        for(int k=0;k<2;k++){
          float a=(floor(atan(q.x,q.z)/sector)+.5)*sector;
          vec2 side=vec2(sin(a),cos(a));
          float r=dot(side,start.xz),speed=dot(side,ray.xz);
          normal=vec3(side.x,0.,side.y);
          travel=0.;
          for(int i=0;i<${wall.length};i++){
            float h=wall[i].y;
            float t=(r-wall[i].x-start.y*h)/max(.002,h*ray.y-speed);
            if(t>travel){
              travel=t;
              normal=vec3(side.x,-h,side.y);
            }
          }
          q=start+min(.09,travel)*ray;
        }
        normal=normalize(normal);
        return travel;
      }

      float outerCut(vec3 start,vec3 ray,out vec3 normal){
        float last=0.;
        for(int k=0;k<7;k++){
          float t=.006+float(k)*(.007+.0019*float(k));
          vec3 q=start+ray*t;
          if(q.y<.069){
            normal=vec3(0.,1.,0.);
            return (start.y-.069)/-ray.y;
          }
          float a=fract(atan(q.x,q.z)/period);
          vec4 cut=textureLod(profile,vec2(a,(q.y-.069)/.27),0.);
          float r=length(q.xz);
          if(cut.w>0.&&r>cut.w){
            vec2 u=q.xz/r;
            vec3 plane=vec3(u.y*cut.x+u.x*cut.z,cut.y,u.y*cut.z-u.x*cut.x);
            float speed=dot(ray,plane);
            if(speed>.001){
              normal=-plane;
              return clamp(t-(r-cut.w)*cut.z/speed,last,t);
            }
          }
          last=t;
        }
        normal=vec3(0.,1.,0.);
        return .045;
      }

      vec2 project(vec3 rel){
        vec4 pos=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
        vec2 uv=pos.xy/pos.w*.5;
        uv.y*=crop;
        return clamp(uv+.5,.001,.999);
      }
      vec3 layers(vec3 point){
        vec2 uv=project(point);
        vec4 gem=textureLod(tJewels,uv,0.);
        return min(gem.rgb,vec3(1.4))+(1.-gem.a)*texture2D(tRoom,uv).rgb;
      }
      vec3 room(vec3 origin,vec3 ray){
        float t=clamp(dot(origin-uWinO,uWinN)/max(.01,-dot(ray,uWinN)),.12,2.);
        vec4 frame=probeMatrix*vec4(origin+ray*t,1.);
        vec2 ndc=frame.xy/max(.01,frame.w);
        float f=step(.01,frame.w)*(1.-smoothstep(.75,1.,max(abs(ndc.x),abs(ndc.y))));
        vec3 windowView=texture2D(tWindow,clamp(ndc*.5+.5,.001,.999)).rgb;
        vec3 back=texture2D(tRoom,project(origin-cameraPosition+ray*.18)).rgb;
        vec3 direction=mix(back,windowView,f);
        vec3 light=mix(vec3(1.,1.03,1.12),vec3(.84,.91,1.27),uNight);
        return direction*(.54+.65*direction)*light*(1.+.38*max(0.,ray.y));
      }
      vec3 source(vec3 origin,vec3 ray){
        float pane=windowRay(origin,ray);
        float sun=pow(max(0.,dot(ray,uSunDir)),185.);
        vec3 candle=normalize(uCandle.xyz-origin);
        float flame=pow(max(0.,dot(candle,ray)),190.)*uCandle.w;
        vec3 daylight=mix(vec3(1.,.985,.91),vec3(.56,.68,1.),uNight);
        return daylight*pane*(.39+3.6*sun)+vec3(1.,.68,.37)*flame*2.4+
          vec3(1.,.97,.95)*keyLight(origin,ray)*2.1;
      }
      void main(){
        // Roll the very edge towards the adjoining face; this produces
        // a travelling sliver of reflected light only at a real cut.
        vec3 bevel=1.-smoothstep(vec3(0.),vec3(.00125)+.52*fwidth(d),d);
        vec3 N=normalize(n+(b0-n)*bevel.x+(b1-n)*bevel.y+(b2-n)*bevel.z);
        mat3 basis=mat3(modelMatrix);
        vec3 I=normalize(-v*basis);
        vec3 origin=cameraPosition-v;
        #ifdef CRACKLE
        // Read a thin layer under the clear skin along the transmitted ray.
        // Tilt across each break in bowl space before tracing the room and pile.
        float vein=0.,facet=0.;
        float footprint=length(fwidth(p))*650.;
        if(part>.5&&part<1.5&&phase==3){
          vec3 q=p+.003*refract(I,N,1./ior);
          vec2 uv=vec2(atan(q.x,q.z)/6.2831853+.5,(q.y-.118)/.197);
          vec2 fold=uv*6.2831853;
          vec2 warp=sin(fold.xy*vec2(31.,9.)+fold.yx*vec2(12.,27.))+
            .37*cos(fold.xy*vec2(73.,21.)-fold.yx*vec2(19.,80.));
          vec4 cut=texture2D(fissures,uv+warp*vec2(.00077,.0041));
          float band=smoothstep(.0,.07,uv.y)*(1.-smoothstep(.955,1.,uv.y));
          float width=.17+.54*cut.a;
          float aa=clamp(footprint*.68,.64,1.7);
          float dist=cut.r*4.;
          // Filter both edges of a hairline when it covers less than a pixel.
          vein=band*(smoothstep(-aa,aa,dist+width)-smoothstep(-aa,aa,dist-width));
          vec3 across=normalize(vec3(q.z,0.,-q.x));
          vec2 slope=cut.gb*2.-1.;
          vec3 tilt=slope.x*across+slope.y*cross(N,across);
          facet=smoothstep(-.5,.5,dot(basis*tilt,uSunDir+vec3(0.,1.,0.)));
          N=normalize(N+tilt*vein*(.23+.44*cut.a));
        }
        #endif
        vec3 R=normalize(basis*reflect(I,N));
        float grazing=pow(1.-clamp(dot(-I,N),0.,1.),5.);
        float fresnel=.046+.954*grazing;
        vec3 light=source(origin,R);
        vec3 ice=mix(vec3(.87,.95,1.),vec3(.64,.71,.98),uNight);
        if(phase!=3){
          float reflection=max(max(light.r,light.g),light.b);
          gl_FragColor=vec4(ice*(.71+.4*R.y)+light,min(.94,.12+fresnel+reflection));
          return;
        }
        vec3 enter=refract(I,N,1./ior),exitN;
        if(part<-.5){
          // The short, solid plinth sees the cloth through its flat base.
          // Stop there instead of looking for the wall above the heel.
          float travel=min(.09,(p.y-.069)/max(.025,-enter.y));
          vec3 floorRay=-v+basis*(enter*travel);
          vec3 cloth=texture2D(tRoom,project(floorRay)).rgb;
          vec3 sky=room(origin,R);
          float tir=1.-smoothstep(.68,.84,-enter.y);
          vec3 reflected=room(cameraPosition+floorRay,normalize(basis*reflect(enter,vec3(0.,1.,0.))));
          vec3 heel=mix(cloth,reflected,.38*tir);
          float contact=smoothstep(.069,.084,p.y);
          vec3 c=mix(heel,sky,.10+.82*fresnel);
          c+=ice*(.04+.09*contact+.19*fresnel)+light*(.16+.72*fresnel);
          gl_FragColor=vec4(c,1.);
          return;
        }
        float depth=crossing(p,enter,exitN);
        bool through=part<2.5&&part>.5&&depth<.093&&p.y+depth*enter.y>=.116;
        if(!through)depth=outerCut(p,enter,exitN);
        vec3 hit=-v+basis*(enter*depth);
        vec3 outRay=refract(enter,exitN,ior);
        bool internal=dot(outRay,outRay)<.01;
        float exitCos=through&&!internal?abs(dot(outRay,exitN)):-1.;
        if(internal){
          vec3 bounce=reflect(enter,exitN);
          vec3 q=p+depth*enter,second;
          bool returnToPile=!through;
          // In a continuous shell the next facet can be far from the
          // entry point. Follow a second reflection back towards the pile.
          if(through){
            float dist=outerCut(q,bounce,second);
            q+=bounce*dist;
            hit+=basis*(bounce*dist);
            outRay=refract(bounce,second,ior);
            returnToPile=dot(outRay,outRay)<.01;
            if(returnToPile)bounce=reflect(bounce,second);
          }
          if(returnToPile){
            float travel=crossing(q,bounce,second);
            if(travel<.098&&q.y+travel*bounce.y>.116){
              hit+=basis*(bounce*travel);
              outRay=refract(bounce,second,ior);
              if(dot(outRay,outRay)>.01)exitCos=abs(dot(outRay,second));
            }else outRay=refract(bounce,-N,ior);
          }
          if(dot(outRay,outRay)<.01)outRay=bounce;
        }
        vec3 leave=normalize(basis*outRay);
        vec3 mirror=room(origin,R);
        vec3 exitPoint=cameraPosition+hit;
        float gap=through?.025:.04;
        vec3 trans=layers(hit+leave*gap);
        // Trace the neighbouring wavelengths at the same two boundaries.
        // Parallel walls recombine their colours; wedges separate them.
        if(!internal){
          vec3 red=refract(refract(I,N,1./1.539),exitN,1.539);
          vec3 blue=refract(refract(I,N,1./1.558),exitN,1.558);
          if(dot(red,red)>.01)trans.r=layers(hit+normalize(basis*red)*gap).r;
          if(dot(blue,blue)>.01)trans.b=layers(hit+normalize(basis*blue)*gap).b;
        }
        float shine=abs(dot(enter,exitN));
        float bounce=internal?1.:1.-smoothstep(.73,.99,shine);
        if(exitCos>=0.)bounce=.046+.954*pow(max(0.,1.-exitCos),5.);
        vec3 secondary=room(exitPoint,leave);
        vec3 glow=source(exitPoint,leave);
        trans=mix(trans,secondary,.61*bounce);
        trans*=mix(vec3(1.),vec3(.84,.947,.999),smoothstep(.0,.075,depth));
        vec3 col=mix(trans,mirror,fresnel);
        #ifdef LOW_BOWL
        // The footing and curved heel shade one another. Hold some colour
        // in the long cuts between the bright returns from the window.
        col*=mix(vec3(.63,.71,.78),vec3(.96,.985,1.),smoothstep(.11,.31,p.y));
        col+=ice*(.03+.15*fresnel+.086*bounce)+light*(.29+.88*fresnel)+glow*(.09+.53*bounce);
        #ifdef CRACKLE
        col*=1.-vein*(.18-.14*facet);
        col+=vein*(ice*(.11+facet*.18+.17*fresnel)+light*.72+glow*.24);
        #endif
        #else
        col+=ice*(.043+.19*fresnel+.122*bounce)+light*(.3+.8*fresnel)+glow*(.15+.78*bounce);
        #endif
        // The thick heel touches dark velvet instead of a second air
        // interface. Retain the contact colour and roll off broad whites.
        if(part<.5){
          vec3 cushion=texture2D(tRoom,project(-v+basis*vec3(0.,.069-p.y,0.))).rgb;
          float contact=1.-smoothstep(.069,.104,p.y);
          col=mix(col,cushion,.54*contact);
        }
        vec3 excess=max(col-.815,0.);
        col=min(col,vec3(.815))+.30*excess/(.30+excess);
        gl_FragColor=vec4(col,1.);
      }`
  });
  const mesh=new THREE.Mesh(geo,material);
  mesh.name=style+' crystal';
  mesh.renderOrder=5;
  return mesh;
}
