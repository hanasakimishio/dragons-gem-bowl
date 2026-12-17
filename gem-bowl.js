// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from './vendor/three.module.js';
import { tableReflection, ringRadius } from './gem-glare.js';
import { gemPile, inside, sides } from './gem-pile.js';
import { cutGlass } from './gem-crystal.js';
import { velvetPad, deskLevel } from './gem-velvet.js';
import {defaults, gemCount, makeMixer, sizeRange, validMix} from './gem-mix.js';

const V=THREE.Vector3, TAU=Math.PI*2;
function surface(vertices,data){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  if(data)geo.setAttribute('cut',new THREE.Float32BufferAttribute(data,1));
  geo.computeVertexNormals();
  return geo;
}

// All cuts have the same triangle count for the shared instance batch.
// The sixteen-sided brilliant has alternating upper/lower girdle facets.
// The second cut has long polished steps and truncated corners.
function cutStone(stepped,distant=false){
  const vertices=[];
  const corners=[[.52,.72],[.77,.45],[.77,-.45],[.52,-.72],[-.52,-.72],[-.77,-.45],[-.77,.45],[-.52,.72]];
  function ring(r,y,offset=0){
    return Array.from({length:8},(_,i)=>{
      const a=(i+offset)*TAU/8;
      const [x,z]=stepped?corners[i]:[Math.sin(a),Math.cos(a)];
      return [x*r,y,z*r];
    });
  }
  function face(a,b,c){
    vertices.push(...a,...b,...c);
  }
  // Diamond main facets are kites. Project the half-step vertices onto
  // their planes so each arrow reflects continuously across its diagonal.
  const half=Math.cos(Math.PI/8),waist=stepped ? .039:.03;
  const tableRadius=stepped ? .49:.56;
  const height=stepped ? .48 : waist+.69*(1-tableRadius);
  const table=ring(tableRadius,height);
  const star=stepped?ring(.73,.31,.5):ring(.78,waist+.69*(1.-.78*half),.5);
  const shoulder=ring(.89,.17),upper=ring(1,waist),lower=ring(1,-waist);
  const crown=ring(1,waist,.5),girdle=ring(1,-waist,.5);
  const tip=[0,stepped?-.826:-.899,0];
  // Below a few pixels per stone the girdle and secondary facets vanish.
  // Keep each real stone's colour, orientation, cut outline and pavilion.
  if(distant){
    for(let i=0;i<8;i++){
      const next=(i+1)%8;
      face([0,height,0],upper[i],upper[next]);
      face(upper[i],tip,upper[next]);
    }
    return surface(vertices);
  }
  const step=ring(.79,-.266);
  const pavilion=stepped?ring(.437,-.55):ring(.31,tip[1]-(tip[1]+waist)*.31*half,.5);
  for(let i=0;i<8;i++){
    const next=(i+1)%8, prev=(i+7)%8;
    function strip(a,b){
      face(a[i],b[i],a[next]);face(b[i],b[next],a[next]);
    }
    face([0,height,0],table[i],table[next]);
    if(stepped){
      strip(table,star);strip(star,shoulder);strip(shoulder,upper);
      strip(upper,lower);strip(lower,step);strip(step,pavilion);
    }else{
      const a=table[i],b=star[i],c=upper[i],d=lower[i],e=pavilion[i];
      const u=crown[i],l=girdle[i];
      face(a,b,table[next]);face(a,star[prev],b);face(star[prev],c,b);
      face(b,c,u);face(b,u,upper[next]);
      face(c,d,u);face(d,l,u);face(u,l,upper[next]);face(l,lower[next],upper[next]);
      face(d,e,l);face(l,e,lower[next]);face(d,pavilion[prev],e);
    }
    face(pavilion[i],tip,pavilion[next]);
  }
  return surface(vertices);
}
// Each cut is convex. Intersect its actual supporting planes rather than
// estimating the exit point with a round bounding volume.
function planesOf(g){
  const {position,normal}=g.attributes, planes=new Map(), p=new V(), n=new V();
  for(let i=0;i<position.count;i+=3){
    p.fromBufferAttribute(position,i);
    n.fromBufferAttribute(normal,i);
    const plane=new THREE.Vector4(n.x,n.y,n.z,n.dot(p));
    planes.set(plane.toArray().map(x=>Math.round(x*1e4)).join(','),plane);
  }
  return [...planes.values()];
}
const windowRay=`
      // Test an outgoing ray against the actual daylight opening.
      float windowRay(vec3 origin,vec3 dir){
        float dist=dot(origin-uWinO,uWinN)/max(.0001,-dot(dir,uWinN));
        vec3 w=origin+dir*dist;
        vec2 point=vec2(dot(w-uWinO,uWinU),w.y);
        vec2 edge=min(point-uWin.xz,uWin.yw-point);
        return smoothstep(-.03,.04,min(edge.x,edge.y))*step(.001,-dot(dir,uWinN));
      }
`;
// A finite studio source aimed at the bowl. The solar setting is distant,
// the local lamp has parallax. Only the actual reflected / exiting ray can
// see the emitter. No clock, sprite or screen-space glint mask.
const keySource=`
      uniform vec4 uKey;
      uniform vec4 uAim;
      uniform vec3 uLampRight;
      float keyLight(vec3 point,vec3 ray){
        if(uKey.w<=0.)return 0.;
        vec3 toLight=uKey.xyz-point;
        float dist2=dot(toLight,toLight);
        vec3 L=toLight*inversesqrt(dist2);
        float cosA=max(0.,dot(L,ray));
        float spot=uAim.w;
        float cone=smoothstep(.922,.978,dot(L,uAim.xyz));
        float gain=mix(1.,cone*.25/dist2,spot);
        // Six offset lenses around a small, focused lamp. Work in the
        // emitter's tangent plane, then use the closest actual lens.
        float d2=max(0.,2.-2.*cosA);
        if(spot>0.&&cosA>.82){
          vec3 across=uLampRight;
          vec2 p=abs(vec2(dot(ray-L,across),dot(ray-L,cross(uAim.xyz,across))))*sqrt(dist2);
          vec2 nearest=p.x*.8660254>p.y*.5?vec2(.8660254,.5):vec2(0.,1.);
          p-=${ringRadius}*nearest;
          d2=min(d2,dot(p,p)/dist2);
        }
        float core=exp2(-d2*mix(410.,1150.,spot));
        return uKey.w*gain*(core+.003*exp2(-d2*65.));
      }
`;
function jeweller(U,brilliant,step){
  // Mirror a quadrant of the brilliant to save mobile fragment uniforms.
  const quarter=planesOf(brilliant).filter(p=>p.x>=-1e-5&&p.z>=-1e-5);
  const planes=quarter.concat(planesOf(step));
  return new THREE.ShaderMaterial({
    uniforms:{...U,uPlanes:{value:planes}},transparent:true,depthWrite:true,
    vertexShader:`
      attribute float cutType;
      attribute vec3 stepPoint,stepNormal;
      varying vec3 vColor,vNormal,vEye,vPoint;
      varying mat3 basis;
      varying vec4 clip;
      varying float kind,lift;
      void main(){
        vPoint=cutType>.5?stepPoint:position;
        vec4 p=instanceMatrix*vec4(vPoint,1.);
        vec4 w=modelMatrix*p;
        basis=mat3(modelMatrix)*mat3(instanceMatrix);
        vNormal=cutType>.5?stepNormal:normal;
        vEye=cameraPosition-w.xyz;
        vColor=instanceColor;
        kind=cutType;
        lift=smoothstep(.125,.32,p.y);
        clip=projectionMatrix*viewMatrix*w;
        gl_Position=clip;
      }`,
    fragmentShader:`
      // Diamond index and approximate B–G dispersion, shared by both cuts.
      const float ior=2.42;
      const float dispersion=.066;
      uniform vec4 uPlanes[${planes.length}];
      uniform sampler2D tRoom,tDepth,tUnder,tWindow;
      uniform mat4 probeMatrix;
      uniform int phase;
      uniform vec3 uSunDir,uWinN,uWinU,uWinO;
      uniform vec4 uWin;
      uniform float uNight;
      uniform vec4 uCandle;
      uniform mat4 projectionMatrix;
      #ifdef DEFERRED_FACETS
      uniform sampler2D tFaces,tAtlas;
      uniform mat4 bowlWorld;
      vec3 vColor,vNormal,vEye,vPoint;
      mat3 basis;
      float kind,lift;
      void unpackFace(){
        ivec2 px=ivec2(gl_FragCoord.xy);
        vec4 code=texelFetch(tFaces,px,0);
        if(code.a<.5)discard;
        ivec3 id=ivec3(code.rgb*255.+.5);
        int stone=id.x+(id.y<<8);
        ivec2 loc=ivec2((stone&63)*4,1+(stone>>6));
        vec4 a=texelFetch(tAtlas,loc,0), b=texelFetch(tAtlas,loc+ivec2(1,0),0);
        vec4 c=texelFetch(tAtlas,loc+ivec2(2,0),0), d=texelFetch(tAtlas,loc+ivec2(3,0),0);
        basis=mat3(bowlWorld)*mat3(a.xyz,b.xyz,c.xyz);
        kind=d.w;
        lift=smoothstep(.125,.32,d.y);
        vColor=vec3(a.w,b.w,c.w);
        vec4 face=texelFetch(tAtlas,ivec2(id.z+128*int(kind),0),0);
        vNormal=face.xyz;
        // Use the same camera ray and hit plane as the rasterized front
        // facet. Both cuts have uniform instance scale, so transpose/r²
        // transforms the camera offset back into local stone coordinates.
        vec2 ndc=gl_FragCoord.xy*2./vec2(textureSize(tFaces,0))-1.;
        vec2 scale=vec2(projectionMatrix[0].x,projectionMatrix[1].y);
        vec3 ray=vec3((ndc+projectionMatrix[2].xy)/scale,-1.)*mat3(viewMatrix);
        vec3 eye=cameraPosition-(bowlWorld*vec4(d.xyz,1.)).xyz;
        float r2=dot(basis[0],basis[0]);
        float t=(face.w*r2-dot(eye*basis,vNormal))/dot(ray*basis,vNormal);
        vEye=-t*ray;
        vPoint=(eye-vEye)*basis/r2;
      }
      #else
      varying vec3 vColor,vNormal,vEye,vPoint;
      varying mat3 basis;
      varying vec4 clip;
      varying float kind,lift;
      #endif
      ${windowRay}
      ${keySource}
      // Project directions into a small, wide-angle capture of the window
      // from the bowl. Reproject at the window plane for parallax.
      vec3 radiance(vec3 origin,vec3 ray,vec3 fallback,vec3 candle){
        float toward=-dot(ray,uWinN);
        float reach=clamp(dot(origin-uWinO,uWinN)/max(.001,toward),.12,2.);
        vec4 view=probeMatrix*vec4(origin+ray*reach,1.);
        vec2 ndc=view.xy/max(.01,view.w);
        float f=step(.01,view.w)*(1.-smoothstep(.83,1.,max(abs(ndc.x),abs(ndc.y))));
        vec3 image=texture2D(tWindow,clamp(.5*ndc+.5,.001,.999)).rgb;
        vec3 env=mix(fallback,image,f);
        float pane=windowRay(origin,ray);
        float lum=dot(env,vec3(.25,.65,.10));
        float sky=smoothstep(.30,.87,lum);
        vec3 day=mix(vec3(1.,.995,.995),vec3(.60,.74,1.),uNight);
        float sun=pow(max(0.,dot(ray,uSunDir)),145.);
        float fire=pow(max(0.,dot(ray,candle)),128.)*uCandle.w;
        // Restore contrast lost in the display-referred room textures.
        vec3 result=env*env*(.38+1.12*lum*(.6+.4*lum));
        result+=day*pane*(.80+13.*sky*sky+24.*sun);
        result+=vec3(1.,.70,.38)*fire*32.;
        return result;
      }
      const float edgeWidth=.045;
      float fresnelAt(float cosine){
        float r=(ior-1.)/(ior+1.);
        return mix(r*r,1.,pow(1.-clamp(cosine,0.,1.),5.));
      }
      float crossing(vec3 pt,vec3 dir,out vec3 exitN,inout vec3 bevel,bool entry){
        float nearest=edgeWidth*edgeWidth;
        vec3 side=vNormal;
        float travel=5.;
        bool brilliant=kind<.5;
        int first=brilliant?0:${quarter.length};
        int end=brilliant?${quarter.length*4}:${planes.length};
        for(int j=first;j<end;j++){
          vec4 plane=uPlanes[brilliant?j/4:j];
          if(brilliant){
            if((j&1)!=0)plane.x=-plane.x;
            if((j&2)!=0)plane.z=-plane.z;
          }
          float rate=dot(plane.xyz,dir);
          float gap=plane.w-dot(plane.xyz,pt);
          if(entry){
            // Distance along this face to its intersection with the next
            // cut. Coplanar triangle seams never form a polished edge.
            float cosine=dot(vNormal,plane.xyz);
            float slope=1.-cosine*cosine;
            if(slope>.0001&&gap*gap<nearest*slope){
              nearest=gap*gap/slope;
              side=plane.xyz;
            }
          }
          if(rate>.0001 && gap<travel*rate){
            travel=gap/rate;
            exitN=plane.xyz;
          }
        }
        if(entry)bevel=normalize(mix(vNormal,side,.5*(1.-smoothstep(0.,edgeWidth,sqrt(nearest)))));
        return max(0.,travel);
      }
      vec2 screen(vec3 rel){
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
        return clamp(.5+.5*p.xy/max(.01,p.w),.001,.999);
      }
      void main(){
        #ifdef DEFERRED_FACETS
        unpackFace();
        #else
        vec2 uv=clip.xy/clip.w*.5+.5;
        if(phase==1&&gl_FragCoord.z<=texture2D(tDepth,uv).r+.0000004)discard;
        #endif
        vec3 V=normalize(vEye),N=normalize(basis*vNormal);
        vec3 candle=normalize(uCandle.xyz-cameraPosition+vEye);
        vec3 light=mix(vec3(1.,.995,.965),vec3(.85,.825,.965),uNight);
        // Pigment controls selective absorption. Give the clearest channel
        // full transmission so crossing several gems doesn't turn them grey.
        vec3 tint=vColor/max(.68,max(vColor.r,max(vColor.g,vColor.b)));
        #ifndef DEFERRED_FACETS
        // Subpixel facets at desk distance and the transmitted underlayer
        // use direct window and candle reflections without a probe.
        vec3 reflected=reflect(-V,N);
        float facing=clamp(dot(N,V),0.,1.);
        float fresnel=fresnelAt(facing);
        float lamp=pow(max(0.,dot(candle,reflected)),72.)*uCandle.w;
        float sun=pow(max(0.,dot(uSunDir,reflected)),48.);
        float sky=windowRay(cameraPosition-vEye,reflected);
        vec3 day=mix(vec3(1.,.97,.87),vec3(.67,.78,1.),uNight);
        vec3 gloss=vec3(1.,.78,.49)*lamp+day*(sun+.22*sky);
        vec3 base=tint*light*(.69+.31*lift)*(.73+.36*reflected.y+.12*facing);
        if(phase<0){
          base=tint*mix(vec3(1.),tint,.41)*light*(.73+.27*lift)*(.73+.32*reflected.y+.08*facing);
          gloss=gloss*.74+day*sky*(.13*max(0.,reflected.y));
        }
        base*=.90+.18*reflected.y;
        gloss*=1.58;
        float key=keyLight(cameraPosition-vEye,reflected);
        gloss+=vec3(1.,.969,.92)*key*(1.65+5.*fresnel);
        gl_FragColor=vec4(base+gloss*1.08+.19*fresnel,clamp(.65+.16*(1.-lift)+fresnel,0.,1.));
        #else
        vec3 bevel=vNormal;
        vec3 incoming=-normalize(vEye*basis);
        vec3 dir=refract(incoming,vNormal,1./ior);
        // The red and blue rays follow the same facet sequence as green.
        // This resolves dispersion without two extra searches per bounce.
        float redIndex=ior-.32*dispersion,blueIndex=ior+.68*dispersion;
        vec3 red=refract(incoming,vNormal,1./redIndex);
        vec3 blue=refract(incoming,vNormal,1./blueIndex);
        vec3 p=vPoint,exitN=vec3(0.),outRay=vec3(0.);
        float thickness=0.;
        // A high-index stone traps light over a wider range of angles.
        for(int i=0;i<6;i++){
          float travel=crossing(p,dir,exitN,bevel,i==0);
          thickness+=travel;
          p+=dir*travel;
          outRay=refract(dir,-exitN,ior);
          if(dot(outRay,outRay)>.01)break;
          dir=reflect(dir,exitN);
          red=reflect(red,exitN);
          blue=reflect(blue,exitN);
        }
        bool trapped=dot(outRay,outRay)<.01;
        if(trapped)outRay=dir;
        vec3 leave=normalize(basis*outRay);
        vec3 exitPoint=basis*(p-vPoint)-vEye;
        float size=length(basis[0]);
        vec2 beneath=screen(exitPoint+leave*size*1.32);
        vec4 next=texture2D(tUnder,beneath);
        vec3 room=texture2D(tRoom,screen(exitPoint+leave*.093)).rgb;
        vec3 source=next.rgb+(1.-next.a)*room;
        vec3 origin=cameraPosition-vEye;
        vec3 polished=normalize(basis*bevel);
        vec3 reflected=reflect(-V,polished);
        float fresnel=fresnelAt(dot(V,polished));
        vec3 returned=radiance(exitPoint+cameraPosition,leave,room,candle);
        vec3 reflectedRoom=texture2D(tRoom,screen(-vEye+reflected*.19)).rgb;
        vec3 mirror=radiance(origin,reflected,reflectedRoom,candle);
        // Downward rays pick up the actual facets below the stone. Rays
        // coming back out through the crown can see the lit window.
        float up=smoothstep(-.24,.53,leave.y);
        vec3 absorption=pow(tint,vec3(.48+.28*min(thickness,2.55)));
        vec3 start=exitPoint+cameraPosition;
        if(!trapped){
          red=refract(red,-exitN,redIndex);
          blue=refract(blue,-exitN,blueIndex);
          if(dot(red,red)>.01){
            red=normalize(basis*red);
            returned.r=radiance(start,red,room,candle).r;
          }
          if(dot(blue,blue)>.01){
            blue=normalize(basis*blue);
            returned.b=radiance(start,blue,room,candle).b;
          }
        }
        // Let window fill reach the pavilion. Soften the reflected desk
        // colour in dim pastel facets without bleaching the bright ones.
        vec3 through=mix(source*source*.72,returned*.70,up);
        float chroma=1.-min(tint.r,min(tint.g,tint.b));
        float pastel=smoothstep(.0,.20,chroma)*(1.-smoothstep(.42,.80,chroma));
        float luma=dot(through,vec3(.22,.69,.09));
        // A dim facet takes a deeper, more saturated shade of its own hue at the same luminance.
        vec3 deep=pow(tint,vec3(3.));
        through=mix(through,deep*luma/max(.05,dot(deep,vec3(.22,.69,.09))),.5*pastel*(1.-smoothstep(.20,.75,luma)));
        through+=mix(vec3(.070,.074,.086),vec3(.054,.061,.091),uNight);
        if(trapped)through*=.63;
        vec3 transmitted=through*absorption*absorption;
        vec3 power=mix(transmitted,mirror,fresnel);
        // Lift midtones, tapering the gain off before the white crown
        // reflections. The spectral return below keeps its own exposure.
        float maximum=max(.0001,max(power.r,max(power.g,power.b)));
        float excess=max(maximum-.52,0.);
        float shoulder=min(maximum,.52)+.58*excess/(.58+excess);
        power*=shoulder/maximum;
        power*=mix(vec3(1.),tint,.29*smoothstep(.0,.5,chroma)*(1.-fresnel));
        power*=mix(vec3(1.),tint,.58*pastel*(1.-fresnel));
        power*=1.14+(.20+.15*pastel)*smoothstep(.015,.10,shoulder)*(1.-smoothstep(.30,1.,shoulder));
        vec3 glints=vec3(0.);
        if(uKey.w>0.){
          // A dark surround increases contrast against the bright lens.
          // Refraction and front-surface reflection contribute separately.
          vec3 lens=mix(vec3(1.,.908,.745),vec3(.975,.987,1.),uAim.w);
          float reflection=keyLight(origin,reflected);
          vec3 spectral=vec3(0.);
          if(!trapped&&up>0.){
            spectral=vec3(keyLight(start,red),keyLight(start,leave),keyLight(start,blue))*up;
          }
          // Preserve the wavelength of the short, intense specular return.
          // Tone map the room separately so the surrounding facets still
          // have detail when one ray is well above display white.
          float peak=max(spectral.r,max(spectral.g,spectral.b));
          float low=min(spectral.r,min(spectral.g,spectral.b));
          float spread=peak-low;
          float fire=smoothstep(.018,.29,spread)*smoothstep(.06,.44,spread/max(.0001,peak));
          vec3 split=(spectral-.87*low)*absorption*lens;
          vec3 hue=split/max(.0001,max(split.r,max(split.g,split.b)));
          // Let blue and red fire retain some of the neighbouring hues.
          hue.g+=(.11*hue.b+.045*hue.r)*(1.-hue.g);
          power*=mix(1.,.86,min(1.,uKey.w));
          power+=lens*reflection*(.82+14.*fresnel);
          power=mix(power,vec3(.085)+hue*.915,fire);
          // Keep the intense return in its dominant channels. Amplifying
          // all three equally washes out the colour in the halo mipmaps.
          vec3 raw=lens*(spectral-.72*low)*18.*absorption;
          glints=lens*1.6*reflection+mix(raw,hue*hue*min(2.,spread*3.),fire);
        }
        vec3 c=sqrt(power);
        // Spill a glint's excess into the other channels so only its core clips to white.
        if(uKey.w>0.)c=min(c,vec3(1.))+glints+max(0.,max(glints.r,max(glints.g,glints.b))-.9);
        c*=.82+.18*lift;
        gl_FragColor=vec4(c,1.);
        #endif
      }`
  });
}

// A packed visibility buffer keeps the expensive optical solve off hidden
// triangles and the helper pixels around thousands of subpixel facets.
function visibleFacets(mesh,ids){
  const mark=new THREE.ShaderMaterial({
    blending:THREE.NoBlending,
    vertexShader:`
      attribute float cutType;
      attribute vec3 stepPoint;
      flat out vec3 faceId;
      void main(){
        vec3 p=cutType>.5?stepPoint:position;
        faceId=vec3(gl_InstanceID&255,gl_InstanceID>>8,gl_VertexID/3)/255.;
        vec4 world=modelMatrix*(instanceMatrix*vec4(p,1.));
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      flat in vec3 faceId;
      void main(){gl_FragColor=vec4(faceId,1.);}`
  });
  // Row zero contains the exact planes of the two non-indexed cuts.
  // The other rows store 64 transforms each. The spare fourth components
  // of the affine transform store tint and cut, in the same depth order.
  const rows=1+Math.ceil(mesh.instanceMatrix.count/64);
  const data=new Float32Array(rows*1024);
  const atlas=new THREE.DataTexture(data,256,rows,THREE.RGBAFormat,THREE.FloatType);
  const attr=mesh.geometry.attributes, n=new V(),v=new V();
  for(const [cut,pos,norm] of [[0,attr.position,attr.normal],[1,attr.stepPoint,attr.stepNormal]]){
    for(let j=0;j<pos.count;j+=3){
      const k=(128*cut+j/3)*4;
      n.fromBufferAttribute(norm,j).toArray(data,k);
      data[k+3]=n.dot(v.fromBufferAttribute(pos,j));
    }
  }
  const world=new THREE.Matrix4();
  const faces={value:ids.texture};
  const scene=new THREE.Scene(), quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),
    new THREE.ShaderMaterial({
      uniforms:{...mesh.material.uniforms,tFaces:faces,tAtlas:{value:atlas},bowlWorld:{value:world}},
      defines:{DEFERRED_FACETS:1},blending:THREE.NoBlending,depthWrite:false,depthTest:false,
      vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:mesh.material.fragmentShader
    }));
  quad.frustumCulled=false;
  scene.add(quad);
  function shade(renderer,camera,mask,lit){
    faces.value=mask.texture;
    world.copy(mesh.matrixWorld);
    data.set(mesh.instanceMatrix.array,1024);
    const rgb=mesh.instanceColor.array;
    for(let i=0,k=1024;i<mesh.count;i++,k+=16){
      data[k+3]=rgb[i*3];data[k+7]=rgb[i*3+1];data[k+11]=rgb[i*3+2];data[k+15]=attr.cutType.getX(i);
    }
    atlas.needsUpdate=true;
    renderer.setRenderTarget(lit);
    renderer.render(scene,camera);
  }
  return {mark,shade};
}

// The depth pass already identified the nearest facet. Present it once
// at the same depth, so the near wall still covers it and the far wall
// stays behind it. Keep the real instance mesh for picking and the room.
function presentFacets(U){
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms:U,transparent:true,
    vertexShader:`
      varying vec2 uvAt;
      uniform float crop;
      void main(){
        uvAt=position.xy*.5+.5;
        gl_Position=vec4(position.x,position.y/crop,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 uvAt;
      uniform sampler2D tDepth,tJewels;
      uniform vec4 uKey;
      void main(){
        float d=texture2D(tDepth,uvAt).r;
        if(d>=1.)discard;
        gl_FragDepth=d;
        vec4 clear=textureLod(tJewels,uvAt,0.);
        // Integrate subpixel returns in the existing mip chain. Keep sharp
        // highlights, but do not let one hot sample whiten its neighbours.
        vec4 area=textureLod(tJewels,uvAt,1.32);
        vec3 mean=area.rgb/max(.125,area.a);
        vec3 peak=smoothstep(vec3(1.),vec3(1.6),clear.rgb);
        clear.rgb=mix(clear.rgb,min(mean,vec3(1.04)),.66-.38*peak);
        if(uKey.w>0.){
          vec3 soft=textureLod(tJewels,uvAt,2.2).rgb;
          vec3 wide=textureLod(tJewels,uvAt,3.3).rgb;
          clear.rgb+=.33*max(soft-.995,0.)+.29*max(wide-.92,0.);
        }
        gl_FragColor=clear;
      }`
  }));
  plate.frustumCulled=false;
  plate.raycast=()=>{}; // taps still go through the original cut geometry
  plate.renderOrder=3;
  return plate;
}

// Only the close-ups need a depth peel. Keep a view of the actual desk,
// then shade the stones behind the nearest surface into an RGBA layer.
// Cache the optical result while the bowl and light are at rest.
function refraction(U,mesh,glass,phone){
  let pass,mask,room,under,front,layer,windowView,probe;
  let flow,plate,dragMask,dragFront;
  let lastSky=-1,lastOpen=-1;
  let lastLight=-1, lastCamera='',lastCandle=-1;
  const clear=new THREE.Color(),square=new THREE.PerspectiveCamera();
  const makeMask=w=>new THREE.WebGLRenderTarget(w,w,{
    depthTexture:new THREE.DepthTexture(w,w),
    minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
  });
  return function prepare(renderer,scene,camera,close,moved,moving,stirring){
    if(!close){
      if(plate){plate.visible=false;mesh.material.visible=true;}
      U.phase.value=-1;lastCamera='';lastSky=-1;return;
    }
    // The bowl fits in a square in the centre of the portrait view.
    // No need to keep four full-height textures on a phone.
    const width=Math.min(768,Math.max(512,renderer.domElement.width));
    // The gilt mount is in the desk capture. Switching vessels changes
    // the background seen through every facet, even with a stationary eye.
    const key=[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov,camera.aspect,
      camera.projectionMatrix.elements[9],moving,width,glass.children[0].id].join(',');
    const height=width;
    const night=U.uNight.value,candle=U.uCandle.value.w>.01;
    const open=U.uWinOpen.value;
    const probeChanged=lastSky<0||(night!==lastSky&&(night===0||night===1))||
      (open!==lastOpen&&(open===0||open===1));
    const backdrop=probeChanged||key!==lastCamera||candle!==lastCandle;
    if(!moved&&!backdrop&&lastLight===night){U.phase.value=3;return;}
    if(!pass){
      pass=new THREE.Scene();
      probe=new THREE.PerspectiveCamera(140,1,.03,32);
      probe.position.set(0,.337,0).applyMatrix4(mesh.matrixWorld);
      const toward=probe.position.clone().sub(U.uWinN.value).addScaledVector(U.uWinU.value,-.24);
      toward.y+=.53;
      probe.lookAt(toward);
      windowView=new THREE.WebGLRenderTarget(224,224);
      layer=mesh.clone();
      layer.instanceMatrix=mesh.instanceMatrix;
      layer.instanceColor=mesh.instanceColor;
      layer.matrixAutoUpdate=false;
      layer.matrix.copy(mesh.matrixWorld);
      pass.add(layer);
      mask=makeMask(width);
      room=new THREE.WebGLRenderTarget(width,height);
      under=new THREE.WebGLRenderTarget(width,height);
      const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
      const makeFront=w=>new THREE.WebGLRenderTarget(w,w,{
        depthBuffer:false,type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,
        generateMipmaps:hdr,minFilter:hdr?THREE.LinearMipMapLinearFilter:THREE.LinearFilter
      });
      front=makeFront(width);
      // Keep the full-size targets for the settled pile. Only the optical
      // pass changes resolution on a phone, never the canvas or notebook.
      if(phone){
        dragMask=makeMask(576);
        dragFront=makeFront(576);
      }
      flow=visibleFacets(mesh,mask);
      plate=presentFacets(U);
      mesh.parent.add(plate);
    }
    plate.visible=false;
    mesh.material.visible=true;
    const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(clear);
    const root=mesh.parent,visible=root.visible;
    try{
      // One capture per lighting change. The planted sill, panes and canopy
      // stay fixed as the hand moves or the camera switches between views.
      if(probeChanged){
        root.visible=false;
        renderer.setRenderTarget(windowView);
        renderer.render(scene,probe);
        root.visible=visible;
        U.tWindow.value=windowView.texture;
        U.probeMatrix.value.multiplyMatrices(probe.projectionMatrix,probe.matrixWorldInverse);
        lastSky=night;lastOpen=open;
      }
      if(backdrop){
        // A moving bowl can leave the central square. Cover the whole view
        // in the same textures until the camera settles on the bowl.
        square.copy(camera,false);
        U.crop.value=moving ? 1 : 1/camera.aspect;
        if(!moving){
          square.aspect=1;
          square.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*camera.aspect));
          const view=camera.view;
          if(view?.enabled)square.setViewOffset(view.width,view.width,0,view.offsetY,view.width,view.width);
          else square.updateProjectionMatrix();
        }
        for(const t of [mask,room,under,front])t.setSize(width,height);
        mesh.visible=glass.visible=false;
        renderer.setRenderTarget(room);
        // The real window above, the card fabric below.
        renderer.render(root.parent,square);
        U.tRoom.value=room.texture;
        mesh.visible=glass.visible=true;
      }
      renderer.setClearColor(0,0);
      layer.count=mesh.count;
      // The transmitted tint of the buried layer changes much more slowly
      // than the visible cuts. Refresh on settling or any camera/light edit.
      const reuse=stirring&&!moving&&!backdrop&&lastLight===night;
      const compact=reuse&&phone&&width>dragMask.width;
      const ids=compact?dragMask:mask, lit=compact?dragFront:front;
      U.tDepth.value=U.tJewels.value=null;
      layer.material=flow.mark;
      renderer.setRenderTarget(ids);renderer.render(pass,square);
      U.tDepth.value=ids.depthTexture;
      layer.material=mesh.material;
      if(!reuse){
        U.tUnder.value=null;
        U.phase.value=1;
        renderer.setRenderTarget(under);renderer.render(pass,square);
        U.tUnder.value=under.texture;
      }
      flow.shade(renderer,square,ids,lit);
      U.tJewels.value=lit.texture;
      lastCamera=key;lastLight=night;lastCandle=candle;
    }finally{
      root.visible=visible;
      mesh.visible=glass.visible=true;
      layer.material=mesh.material;
      renderer.setRenderTarget(old);
      renderer.setClearColor(clear,alpha);
      U.phase.value=3;
      plate.visible=true;
      mesh.material.visible=false;
    }
  };
}

function setJewels(root,U,glass,phone){
  // Keep all cuts in the same depth-sorted instance batch.
  let pile=gemPile(),assign=makeMixer(pile.stones);
  const order=pile.stones.slice(),capacity=gemCount(sizeRange.min);
  const geometry=cutStone(false),step=cutStone(true);
  geometry.setAttribute('stepPoint',step.attributes.position);
  geometry.setAttribute('stepNormal',step.attributes.normal);
  const types=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1);
  geometry.setAttribute('cutType',types);
  const distant=cutStone(false,true),distantStep=cutStone(true,true);
  distant.setAttribute('stepPoint',distantStep.attributes.position);
  distant.setAttribute('stepNormal',distantStep.attributes.normal);
  distant.setAttribute('cutType',types);
  const mesh=new THREE.InstancedMesh(geometry,jeweller(U,geometry,step),capacity);
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
  mesh.count=order.length;
  mesh.name='cut gemstones';
  mesh.renderOrder=3;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.boundingSphere=new THREE.Sphere(new V(0,.25,0),.35);
  const trace=refraction(U,mesh,glass,phone),pose=new THREE.Object3D();
  root.add(mesh);
  const reflection=tableReflection(root,mesh,order,U);
  const colors=Array.from({length:4},()=>new THREE.Color());
  const cuts=new Uint8Array(4);
  const target=new V(0,.315,0).applyMatrix4(root.matrix);
  const trial={uAim:{value:new THREE.Vector4()},uLampRight:{value:new V()},uKey:{value:new THREE.Vector4()}};
  function aimLamp(rig,{light,power,elevation},angle){
    const a=angle*TAU/360,b=elevation*TAU/360,r=light===2 ? .5 : 35;
    const x=Math.cos(b)*Math.sin(a),y=Math.sin(b),z=Math.cos(b)*Math.cos(a);
    rig.uAim.value.set(x,y,z,light===2?1:0);
    rig.uLampRight.value.set(Math.cos(a),0,-Math.sin(a));
    rig.uKey.value.set(target.x+r*x,target.y+r*y,target.z+r*z,light ? power*.02 : 0);
  }
  let mix,dirty=true,lightingDirty=true,recipeDirty=true;
  let worker,waiting=false,resizeTimer;
  function install(next){
    recipeDirty=true;
    pile=next;
    // The reflection tracer holds this same array in camera depth order.
    order.length=0;
    order.push(...pile.stones);
    mesh.count=order.length;
    assign=makeMixer(pile.stones);
    assign(mix.weights);
    dirty=true;
  }
  function repack(){
    if(waiting||pile.percent===mix.size)return;
    if(worker===undefined){
      try{
        worker=new Worker(new URL('./gem-pack.js',import.meta.url),{type:'module'});
        worker.onmessage=({data})=>{
          waiting=false;
          // A second drag or undo may have overtaken this result.
          if(data.percent===mix.size)install(gemPile(data.percent,data.stones));
          else repack();
        };
        worker.onerror=()=>{
          worker.terminate();
          worker=null;
          waiting=false;
          repack();
        };
      }catch{worker=null;}
    }
    if(!worker){install(gemPile(mix.size));return;}
    waiting=true;
    worker.postMessage(mix.size);
  }
  function setMix(recipe){
    if(!validMix(recipe))return;
    recipeDirty=true;
    const size=recipe.size??sizeRange.initial;
    if(size!==(mix?.size??pile.percent)){
      pile.previewSize(size);
      dirty=true;
      clearTimeout(resizeTimer);
      if(size!==pile.percent)resizeTimer=setTimeout(repack,110);
    }
    if(!mix||mix.weights.some((w,i)=>w!==recipe.weights[i])){
      assign(recipe.weights);
      dirty=true;
    }
    recipe.stones.forEach(({color,cut},i)=>{
      const last=mix?.stones[i];
      if(last&&last.color===color&&last.cut===cut)return;
      colors[i].set(color);
      cuts[i]=cut;
      dirty=true;
    });
    const {light,power,angle,elevation}=recipe;
    if(!mix||mix.light!==light||mix.power!==power||mix.angle!==angle||mix.elevation!==elevation){
      aimLamp(U,recipe,angle);
      lightingDirty=true;
    }
    mix=structuredClone({...recipe,size});
    return mix.weights;
  }
  setMix(defaults());
  const view=new THREE.Matrix4(),previous=new THREE.Matrix4();
  let wasClose=false;
  function illuminate(renderer,scene,camera,close,changed,moving){
    // Never bake a lens response into the window, glass or desk captures.
    reflection.glare.visible=false;
    trace(renderer,scene,camera,close,changed,moving,pile.active&&!recipeDirty);
    recipeDirty=false;
    if(close)reflection.update(camera,mix.light,changed||!wasClose);
    wasClose=close;
  }
  function sync(renderer,scene,camera,close,moving){
    view.multiplyMatrices(camera.matrixWorldInverse,root.matrixWorld);
    // A change of viewing direction can change depth order. Pure translation
    // cannot, and the bowl itself is fixed on the desk.
    const e=view.elements, prev=previous.elements;
    const span=U.uRes.value.y*camera.projectionMatrix.elements[5]*root.scale.x*.35;
    mesh.geometry=!close && span < -e[14]*96 ? distant : geometry;
    if(!dirty && e[2]===prev[2] && e[6]===prev[6] && e[10]===prev[10]){
      illuminate(renderer,scene,camera,close,lightingDirty,moving);
      lightingDirty=false;
      return;
    }
    for(const p of order)p.zView=p.x*e[2]+p.y*e[6]+p.z*e[10];
    order.sort((a,b)=>a.zView-b.zView);
    for(let i=0;i<order.length;i++){
      const p=order[i];
      pose.position.set(p.x,p.y,p.z);
      pose.scale.setScalar(p.size);
      const stepCut=cuts[p.slot]===2||(cuts[p.slot]===0&&p.kind===1);
      const lean=stepCut?1:.73;
      pose.rotation.set(p.tilt*lean+p.rollX,p.yaw+p.spin,p.lean*lean+p.rollZ,'ZXY');
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,colors[p.slot]);
      types.setX(i,stepCut?1:0);
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=types.needsUpdate=true;
    dirty=lightingDirty=false;
    illuminate(renderer,scene,camera,close,true,moving);
    previous.copy(view);
  }
  return {
    sync,
    // Compare visible returns at the current elevation. Never disturb
    // the rendered light, even if the search spans several frames.
    glintAt(camera,angle){
      if(!wasClose||!mix.light||mix.power===0)return 0;
      aimLamp(trial,mix,angle);
      return reflection.measure(camera,mix.light,trial);
    },
    press(u,v){pile.press(u,v);},
    release(){pile.release();},
    update(dt){if(pile.update(dt))dirty=true;},
    needsDraw:()=>dirty||lightingDirty||recipeDirty,
    setMix
  };
}

// The glass is hollow, with a rolled lip, inner wall, cut outer panels and
// a solid fan-cut foot. Draw only front faces so the two walls stay clear.
function crystal(U){
  const vertices=[],data=[];
  const profile=[
    [.001,.069,1],[.144,.069,1],[.153,.075,1],[.153,.081,1],[.141,.09,1],
    [.109,.096,1],[.118,.104,1],[.145,.112,.7],[.182,.135,.24],
    [.219,.179,.08],[.247,.232,0],[.259,.275,0],[.261,.297,.08],
    [.266,.301,1],[.267,.309,1],[.263,.314,1],[.253,.314,1],[.25,.311,.75],
    ...inside.slice().reverse().map(([r,y])=>[r,y,-1]),[.001,.116,.8]
  ];
  function point(i,j){
    const [r,y]=profile[j],angle=i*TAU/sides;
    const flute=(i%2)*([3,4,5,6,8,9,10].includes(j)?.006:0);
    return [(r+flute)*Math.sin(angle),y,(r+flute)*Math.cos(angle)];
  }
  for(let j=1;j<profile.length;j++)for(let i=0;i<sides;i++){
    const a=point(i,j-1),b=point(i+1,j-1),c=point(i,j),d=point(i+1,j);
    vertices.push(...a,...b,...c,...c,...b,...d);
    for(let k=0;k<6;k++)data.push(profile[j][2]);
  }
  const mesh=new THREE.Mesh(surface(vertices,data),new THREE.ShaderMaterial({
    uniforms:U,transparent:true,depthWrite:false,
    vertexShader:`
      attribute float cut;
      varying vec3 vP,n,v,inner;
      varying float band;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        vP=position;
        v=cameraPosition-w.xyz;
        n=normalize(mat3(modelMatrix)*normal);
        vec2 radial=normalize(position.xz);
        float slope=position.y<.14?2.26:position.y<.183?1.:position.y<.234?.569:position.y<.277?.279:.069;
        inner=normalize(mat3(modelMatrix)*vec3(radial.x,-slope,radial.y));
        band=cut;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      uniform float uNight;
      uniform vec4 uCandle;
      varying vec3 vP,n,v,inner;
      varying float band;
      uniform sampler2D tRoom,tJewels;
      uniform int phase;
      uniform float crop;
      uniform mat4 projectionMatrix;
      uniform vec3 uWinN,uWinU,uWinO;
      uniform vec4 uWin;
      ${windowRay}
      ${keySource}
      void main(){
        vec3 V=normalize(v),R=reflect(-V,n);
        float fresnel=.043+.957*pow(1.-clamp(dot(V,n),0.,1.),5.);
        float lip=max(band,0.);
        float windowLight=windowRay(cameraPosition-v,R);
        float lamp=pow(max(0.,dot(R,normalize(uCandle.xyz-cameraPosition+v))),53.)*uCandle.w;
        float sky=.5+.5*R.y;
        vec3 col=mix(vec3(.55,.72,.81),vec3(.93,.98,1.),sky);
        col*=mix(vec3(1.),vec3(.65,.67,.97),uNight);
        col+=vec3(.41,.39,.34)*windowLight+vec3(1.,.8,.52)*lamp;
        float key=keyLight(cameraPosition-v,R);
        col+=vec3(1.,.95,.87)*key*.66;
        float alpha=fresnel+.12*windowLight+.31*lamp+lip*(.08+.21*sky)+key*.48;
        if(band<0.)alpha*=.48;
        if(phase==3 && band>=0.){
          vec3 ray=refract(-V,n,1./1.52);
          float width=mix(.0068,.012,lip);
          vec3 pos=-v+ray*(width/max(.3,-dot(ray,n)));
          // The inner wall is smooth and the outer flutes are prismatic.
          vec3 outDir=refract(ray,normalize(mix(inner,n,lip)),1.52);
          if(dot(outDir,outDir)>.01)pos+=outDir*.026;
          else alpha+=.38;
          vec4 proj=projectionMatrix*vec4(mat3(viewMatrix)*pos,1.);
          vec2 uv=proj.xy/proj.w*.5+.5;
          uv.y=(uv.y-.5)*crop+.5;
          vec4 behind=textureLod(tJewels,uv,.85);
          vec3 transmitted=behind.rgb+(1.-behind.a)*texture2D(tRoom,uv).rgb;
          col=mix(transmitted,col,clamp(alpha,0.,1.));
          alpha=.91;
        }
        gl_FragColor=vec4(col,min(.94,alpha));
      }`
  }));
  mesh.name='rock crystal';
  mesh.renderOrder=5;
  return mesh;
}

// The original bowl's wings, chains and setting in one batch.
function fittings(U){
  const positions=[],normals=[],finish=[];
  function add(g,id){
    const {position,normal}=g.attributes;
    const count=g.index?g.index.count:position.count;
    for(let i=0;i<count;i++){
      const j=g.index?g.index.getX(i):i;
      positions.push(position.getX(j),position.getY(j),position.getZ(j));
      normals.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      finish.push(id);
    }
  }
  function ring(r,y,w){
    add(new THREE.TorusGeometry(r,w,6,96).rotateX(Math.PI/2).translate(0,y,0),1);
  }
  function bead(x,y,z,r,h=r,d=r,id=1){
    add(new THREE.SphereGeometry(1,9,6).scale(r,h,d).translate(x,y,z),id);
  }
  function wire(points,r){
    const arc=new THREE.CatmullRomCurve3(points.map(p=>new V(...p)));
    add(new THREE.TubeGeometry(arc,points.length*3,r,6,false),1);
  }
  ring(.152,.076,.0022);
  ring(.263,.295,.0019);
  ring(.266,.31,.00135);
  for(const s of [-1,1]){
    // Small swept dragon wings with three scallops left open to the light.
    const wing=(x,y,z)=>[s*x,y,z];
    const shoulder=wing(.257,.285,.047), joint=wing(.283,.335,.012);
    const t1=wing(.337,.353,-.03),t2=wing(.323,.31,-.009),t3=wing(.304,.273,.015);
    wire([shoulder,wing(.268,.316,.031),joint,wing(.304,.335,-.008),t1],.0049);
    wire([t1,wing(.32,.326,-.018),t2,wing(.304,.298,.003),t3,wing(.285,.275,.025),shoulder],.0029);
    wire([joint,wing(.298,.318,.002),t2],.0026);
    wire([joint,wing(.286,.3,.014),t3],.0026);
    bead(...joint,.0072);
    bead(...shoulder,.009);
    for(let arc=0;arc<2;arc++){
      const chain=[];
      for(let i=0;i<=10;i++){
        const t=i*.1,a=s*(arc+t)*.68,y=.295-Math.sin(t*Math.PI)*.041,r=.265-(.295-y)*.105;
        const drop=[r*Math.sin(a),y,r*Math.cos(a)];
        chain.push(drop);
        if(i===5||i===10)bead(...drop,.0046,.006,.0046);
        if(i===5)bead(drop[0],y-.011,drop[2],.004,.009,.004,3);
      }
      wire(chain,.0012);
    }
    wire([[0,.295,.265],[s*.018,.272,.269],[0,.226,.264]],.003);
    wire([[0,.294,.265],[s*.021,.281,.269],[s*.036,.288,.264]],.0024);
  }
  bead(0,.268,.269,.013,.021,.009,2);
  bead(0,.225,.265,.005);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  g.setAttribute('cut',new THREE.Float32BufferAttribute(finish,1));
  const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({
    uniforms:U,
    vertexShader:`
      attribute float cut;
      varying vec3 N,v;
      varying float id;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        v=cameraPosition-w.xyz;
        N=mat3(modelMatrix)*normal;
        id=cut;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      uniform float uNight;
      uniform vec4 uCandle;
      varying vec3 N,v;
      varying float id;
      void main(){
        vec3 n=normalize(N),V=normalize(v),R=reflect(-V,n);
        float l=dot(n,normalize(vec3(-.62,.78,.42)))*.5+.5;
        float shine=pow(max(0.,dot(R,normalize(vec3(-.55,.77,.32)))),12.);
        float f=.5+.5*sin(R.y*7.+.9+R.x*1.4);
        vec3 base=mix(vec3(.31,.155,.082),vec3(1.,.78,.39),.52*l+.61*f);
        if(id>1.5)base=mix(vec3(.43,.055,.143),vec3(1.,.40,.33),.45*f+.54*l);
        if(id>2.5)base=vec3(.73,.84,.91)*(.64+.46*l);
        base+=vec3(.88,.86,.61)*(.74*shine+.4*smoothstep(.89,1.,f));
        base*=mix(vec3(1.),vec3(.69,.65,.84),uNight);
        base+=vec3(.33,.17,.06)*uCandle.w*max(0.,dot(n,normalize(uCandle.xyz-cameraPosition+v)));
        gl_FragColor=vec4(base,1.);
      }`
  }));
  mesh.layers.enable(1);
  mesh.name='dragon wings and ruby';
  return mesh;
}

function shadow(U){
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(.81,.81).rotateX(-Math.PI/2),
    new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
      vertexShader:`varying vec2 p;void main(){
        p=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec2 p;
        uniform float uNight;
        uniform bool onVelvet;
        void main(){
          float d=length(p);
          float a=atan(p.x,p.y)-.238;
          float r=.207/pow(pow(abs(cos(a)),3.6)+pow(abs(sin(a)),3.6),1./3.6);
          float base=1.-smoothstep(r-.018,r+.026,d);
          float shade=1.-smoothstep(.145,.312,length(p-vec2(.014,.034)));
          vec3 tint=onVelvet?vec3(.031,.034,.078):mix(vec3(.24,.102,.072),vec3(.12,.074,.154),uNight);
          gl_FragColor=vec4(tint,.39*base+.28*shade);
        }`
    }));
  plane.position.y=deskLevel+.001;
  plane.renderOrder=1;
  return plane;
}

export function makeGemBowl(scene,uniforms,deskFrame,candle,phone=false){
  const U={...uniforms,
    onVelvet:{value:false},uKey:{value:new THREE.Vector4()},uAim:{value:new THREE.Vector4()},uLampRight:{value:new V()},
    uCandle:{value:uniforms.uLamp.value[candle]},phase:{value:-1},crop:{value:1},
    probeMatrix:{value:new THREE.Matrix4()},tWindow:{value:null},
    tRoom:{value:null},tDepth:{value:null},tUnder:{value:null},tJewels:{value:null}};
  const root=new THREE.Group();
  root.name='dragon hoard';
  root.applyMatrix4(deskFrame);
  root.scale.setScalar(.60);
  // Lower the entire assembly together, including the fingertip plane,
  // reflection probe, key light and the close-up camera's pivot.
  root.translateY(-deskLevel*root.scale.y);
  root.updateMatrix();
  const glass=new THREE.Group(),trim=fittings(U);
  const bowls=new Map([['wings',crystal(U)]]);
  glass.add(bowls.get('wings'));
  root.add(glass,trim,velvetPad(U),shadow(U));
  const jewels=setJewels(root,U,glass,phone),sound=gemSound();
  scene.add(root);
  root.updateMatrixWorld();
  const area=new THREE.Sphere(root.localToWorld(new V(0,.226,0)),.38*root.scale.x);
  const plane=new THREE.Plane(new V(0,1,0),-.329).applyMatrix4(root.matrixWorld),hit=new V();
  // Orbit between the two original shots in bowl space. Interpolating the
  // optical span keeps the rim at a steady scale as the camera moves closer.
  const side=new THREE.Spherical().setFromVector3(new V(0,.711-.244,.974));
  const top=new THREE.Spherical().setFromVector3(new V(.168,1.086-.293,.163));
  const spanSide=side.radius*Math.tan(74*Math.PI/360);
  const spanTop=top.radius*Math.tan(83*Math.PI/360);
  function finger(ray,start){
    if(!ray.ray.intersectPlane(plane,hit))return false;
    root.worldToLocal(hit);
    const d=Math.hypot(hit.x,hit.z);
    if(start&&d>.275)return false;
    const f=Math.min(1,.199/Math.max(.001,d));
    jewels.press(hit.x*f,hit.z*f);
    sound.sweep(hit.x*f,hit.z*f,start);
    return true;
  }
  return {
    setBowl(style){
      if(!bowls.has(style)){
        const vessel=cutGlass(U,windowRay,keySource,style);
        if(!vessel)return false;
        bowls.set(style,vessel);
      }
      const bowl=bowls.get(style);
      if(glass.children[0]===bowl)return false;
      glass.clear().add(bowl);
      trim.visible=style==='wings';
      root.updateMatrixWorld(true);
      return true;
    },
    shot(degrees=42){
      sound.preload();
      const tilt=THREE.MathUtils.clamp(degrees,10,74);
      const t=Math.max(0,(tilt-26)/48);
      const lerp=(a,b)=>THREE.MathUtils.lerp(a,b,t);
      const at=new V(0,lerp(.244,.293),0);
      const distance=lerp(side.radius,top.radius);
      // Below the original framing only lower the eye. Keep the lens,
      // horizontal bearing and aim fixed to show the foot in profile.
      const phi=THREE.MathUtils.degToRad(90-tilt);
      const turn=THREE.MathUtils.smoothstep(tilt,42,74);
      const eye=new V().setFromSphericalCoords(distance,phi,top.theta*turn).add(at);
      const fov=360/Math.PI*Math.atan(lerp(spanSide,spanTop)/distance);
      return {eye:root.localToWorld(eye).toArray(),at:root.localToWorld(at).toArray(),fov,t,turn};
    },
    distance(ray){
      if(!ray.ray.intersectsSphere(area))return Infinity;
      const targets=root.children.filter(m=>m.visible&&(m.renderOrder===0||m.renderOrder===3));
      return ray.intersectObjects(targets,true)[0]?.distance??Infinity;
    },
    finger,
    release(dropped){jewels.release();if(dropped)sound.finish();},
    sound:sound.enable,setMix:jewels.setMix,glintAt:jewels.glintAt,
    mount(stage){
      U.onVelvet.value=stage!==scene;
      stage.add(root);
      root.updateMatrixWorld(true);
    },
    needsDraw:jewels.needsDraw,
    prepare:jewels.sync,update:jewels.update
  };
}

// Real hand-rolled and falling pebbles. See sounds/pebbles.txt for the
// two recordings, their licences and the edits made to the samples.
function gemSound(){
  const url=new URL('./sounds/pebbles.wav',import.meta.url);
  const last=[-1,-1,-1,-1];
  let ctx,level,file,decoded,enabled=true,held=false,gesture=0;
  let sx,sz,travel,previous,next,distance;

  // Fetch only when approaching the bowl. Start Web Audio on a real touch.
  function preload(){
    if(!enabled||file)return;
    file=fetch(url).then(r=>{
      if(!r.ok)throw Error('Pebbles: '+r.status);
      return r.arrayBuffer();
    }).catch(()=>{file=null;return null;});
  }
  function wake(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    if(!ctx){
      ctx=new Audio();
      level=ctx.createGain();
      level.connect(ctx.destination);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    if(!decoded){
      preload();
      decoded=file.then(data=>data&&ctx.decodeAudioData(data)).catch(()=>null).then(buf=>{
        if(!buf){file=decoded=null;}
        return buf;
      });
    }
    return true;
  }
  // Four 200 ms slots per gesture. Keep the naturally irregular little
  // impacts within a take together, and don't repeat the last take.
  function play(group,when){
    // A failed decode can clear the promise partway through a gesture.
    if(!decoded)return;
    const id=gesture;
    let take=Math.floor(Math.random()*(last[group]<0?4:3));
    if(last[group]>=0&&take>=last[group])take++;
    last[group]=take;
    decoded.then(buf=>{
      if(!buf||id!==gesture||!enabled||document.hidden)return;
      const source=ctx.createBufferSource();
      source.buffer=buf;
      source.playbackRate.value=.91+.10*Math.random();
      source.connect(level);
      source.start(Math.max(when,ctx.currentTime),.2*(group*4+take),.2);
    });
  }
  return {
    preload,
    enable(on){
      enabled=on;
      if(!on){held=false;gesture++;}
      if(level)level.gain.value=+on;
    },
    sweep(x,z,begin){
      if(!enabled)return;
      if(begin){
        try{if(!wake())return;}catch{return;}
        gesture++;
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
      if(!held||!enabled||document.hidden)return;
      held=false;
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      play(3,Math.max(ctx.currentTime+.028,next+.016));
    }
  };
}
