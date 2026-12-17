// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from './vendor/three.module.js';

const V=THREE.Vector3, smooth=THREE.MathUtils.smoothstep;
export const ringRadius=.119;

// Integrate the bright return over the table. Test both legs of each ray
// against the actual neighbouring cuts. Everything here is in bowl space.
export function tableReflection(root,mesh,stones,U){
  const {position,stepPoint,cutType}=mesh.geometry.attributes;
  const cuts=[position,stepPoint];
  const eye=new V(),source=new V(),axis=new V(),normal=new V(),center=new V();
  const towardEye=new V(),towardLamp=new V(),reflected=new V(),hit=new V();
  const inverse=new THREE.Matrix4(),matrix=new THREE.Matrix4(),facet=new THREE.Matrix4();
  const right=new V(),up=new V(),lamp=new V();
  const a=new V(),b=new V(),c=new V(),tmp=new V(),ray=new THREE.Ray();
  const localRay=new THREE.Ray(),centroid=new V();
  // Nine samples share the same small table. Build a conservative
  // corridor to each target once, then test exact occlusion on each ray.
  const toEye=[],toLamp=[];
  function candidates(i,target,list,radius){
    list.length=0;
    const axis=ray.direction.subVectors(target,center).normalize();
    for(let j=0;j<stones.length;j++){
      if(i===j)continue;
      const s=stones[j],x=s.x-center.x,y=s.y-center.y,z=s.z-center.z;
      const proj=Math.max(0,x*axis.x+y*axis.y+z*axis.z);
      const margin=s.size+radius;
      if(x*x+y*y+z*z-proj*proj<=margin*margin)list.push(j);
    }
    return list;
  }
  function blocked(target,list){
    ray.direction.subVectors(target,hit).normalize();
    ray.origin.copy(hit);
    for(const j of list){
      const s=stones[j];
      if(ray.distanceSqToPoint(s)>s.size*s.size)continue;
      mesh.getMatrixAt(j,matrix);
      matrix.invert();
      const local=localRay.copy(ray).applyMatrix4(matrix);
      const vertices=cuts[cutType.getX(j)];
      for(let k=0;k<vertices.count;k+=3){
        a.fromBufferAttribute(vertices,k);
        b.fromBufferAttribute(vertices,k+1);
        c.fromBufferAttribute(vertices,k+2);
        if(local.intersectTriangle(a,b,c,false,tmp))return true;
      }
    }
    return false;
  }
  // Only sample tables already close to the mirror direction. The ring
  // follows the cut as it turns. Partial shadows fade across the aperture.
  const aperture=cuts.map((cut,index)=>{
    const radius=index ? .255 : .36;
    return Array.from({length:9},(_,i)=>{
      const angle=i*Math.PI/4,r=i?radius:0;
      return new V(r*Math.cos(angle),cut.getY(0),r*Math.sin(angle));
    });
  });
  const strength={value:0},warmth={value:0},extent={value:0};
  const facetAxis={value:new THREE.Vector2()},offset={value:0};
  const glare=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    // Premultiplied spectral response. Pure addition clips the rainbow
    // to display white on the brightest facets.
    premultipliedAlpha:true,
    uniforms:{strength,warmth,extent,facetAxis,offset},
    vertexShader:`
      varying vec2 p;
      uniform float strength,extent;
      uniform vec2 facetAxis;
      void main(){
        p=position.xy;
        vec4 origin=modelViewMatrix*vec4(0.,0.,0.,1.);
        // Rotate with the cut, keeping the spread relative to its radius.
        vec2 v=mat2(facetAxis,vec2(-facetAxis.y,facetAxis.x))*p;
        origin.xy+=v*extent*(.92+.90*sqrt(min(strength,1.)));
        gl_Position=projectionMatrix*origin;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float strength,warmth,offset;
      float band(float x){return exp2(-x*x*73.);}
      void main(){
        float r2=dot(p,p);
        float gain=min(strength,1.)*(1.-smoothstep(.60,.99,r2));
        // Approximate the short spectral fringe of the lens. The band
        // centres shift as the lit part of the table crosses its centre.
        float x=p.x-offset;
        vec3 bands=vec3(1.,.04,.20)*band(x-.58)
                  +vec3(1.,.64,.02)*band(x-.40)
                  +vec3(.90,1.,.02)*band(x-.23)
                  +vec3(.03,1.,.26)*band(x+.21)
                  +vec3(.01,.83,1.)*band(x+.36)
                  +vec3(.13,.28,1.)*band(x+.48)
                  +vec3(.77,.06,1.)*band(x+.61);
        float peak=max(bands.r,max(bands.g,bands.b));
        float spread=exp2(-p.y*p.y*(85.+150.*p.x*p.x));
        float fringe=gain*min(1.,peak*1.25)*spread*exp2(-p.x*p.x*.84);
        vec3 spectrum=bands/max(.001,peak);
        float core=exp2(-r2*78.)+.10*exp2(-r2*10.);
        float ray=1.15*exp2(-abs(p.x)*48.-abs(p.y)*4.6);
        vec3 lamp=mix(vec3(.94,.98,1.),vec3(1.,.91,.74),warmth);
        vec3 glow=lamp*gain*(core+ray)+spectrum*gain*.63*exp2(-abs(p.y)*48.-abs(p.x)*2.);
        gl_FragColor=vec4(glow+fringe*spectrum*1.26,fringe);
      }`
  }));
  glare.name='diamond table reflection';
  glare.frustumCulled=false;
  glare.renderOrder=6;
  glare.visible=false;
  root.add(glare);

  // Passing a separate lamp lets the notebook look for a highlight without
  // moving the live light, touching the pile or rendering offscreen frames.
  function aim(camera,light,rig=U){
    const daylight=light===0,spot=light===2;
    inverse.copy(root.matrixWorld).invert();
    eye.copy(camera.position).applyMatrix4(inverse);
    if(daylight){
      axis.copy(U.uSunDir.value).transformDirection(inverse);
    }else{
      source.copy(rig.uKey.value).applyMatrix4(inverse);
      axis.copy(rig.uAim.value).transformDirection(inverse);
    }
    const scale=root.matrixWorld.getMaxScaleOnAxis(),radius=ringRadius/scale;
    if(spot){
      right.copy(rig.uLampRight.value).transformDirection(inverse);
      up.crossVectors(axis,right);
    }
    const power=daylight ? (1-U.uNight.value)*(1-.82*U.uCloudCover.value) : rig.uKey.value.w/1.5;
    const cutoff=daylight ? .99986 : spot ? .9980 : .99825;
    if(power<=0)return 0;
    let best=0;
    for(let i=0;i<stones.length;i++){
      const s=stones[i],stepped=cutType.getX(i);
      mesh.getMatrixAt(i,facet);
      normal.setFromMatrixColumn(facet,1).normalize();
      center.copy(s).addScaledVector(normal,s.size*cuts[stepped].getY(0));
      const facing=towardEye.subVectors(eye,center).normalize().dot(normal);
      if(facing<.2)continue;
      reflected.copy(towardEye).negate().reflect(normal);
      if(daylight)source.copy(center).addScaledVector(axis,60);
      towardLamp.subVectors(source,center).normalize();
      if(towardLamp.dot(normal)<=0)continue;
      const cone=spot?smooth(axis.dot(towardLamp),.922,.978):1;
      if(!cone)continue;
      // Project into the actual six-lens ring used by keyLight(). If a
      // secondary lens lines up, trace against its own centre and shadow.
      const central=reflected.dot(towardLamp);
      const secondary=central<.996;
      lamp.copy(source);
      if(secondary){
        if(!spot||central<.86)continue;
        tmp.subVectors(reflected,towardLamp);
        const x=tmp.dot(right),y=tmp.dot(up);
        const column=Math.abs(x)*.8660254>Math.abs(y)*.5;
        if(column)lamp.addScaledVector(right,Math.sign(x)*radius*.8660254);
        lamp.addScaledVector(up,(y<0?-1:1)*radius*(column ? .5 : 1));
        if(reflected.dot(towardLamp.subVectors(lamp,center).normalize())<.996)continue;
      }
      if(daylight){
        const w=U.uWin.value;
        tmp.copy(center).applyMatrix4(root.matrixWorld).sub(U.uWinO.value);
        const sun=U.uSunDir.value,den=-sun.dot(U.uWinN.value);
        if(den<=0)continue;
        tmp.addScaledVector(sun,tmp.dot(U.uWinN.value)/den);
        const x=tmp.dot(U.uWinU.value);
        if(x<w.x||x>w.y||tmp.y<w.z||tmp.y>w.w)continue;
      }
      const points=aperture[stepped];
      centroid.set(0,0,0);
      let energy=0, occluders=null,shadows=null;
      const margin=s.size*(stepped?.255:.36);
      for(const point of points){
        hit.copy(point).applyMatrix4(facet);
        reflected.subVectors(hit,eye).normalize().reflect(normal);
        towardLamp.subVectors(lamp,hit).normalize();
        const alignment=reflected.dot(towardLamp);
        const weight=smooth(alignment,secondary ? .99895 : cutoff,.99998)**2;
        if(!weight)continue;
        occluders ??= candidates(i,eye,toEye,margin);
        if(blocked(eye,occluders))continue;
        shadows ??= candidates(i,lamp,toLamp,margin);
        if(blocked(lamp,shadows))continue;
        energy+=weight;
        centroid.addScaledVector(hit,weight);
      }
      const area=smooth(s.size,.012,.025);
      const signal=power*cone*(secondary ? .74 : 1)*smooth(energy/points.length,.05,.78)*(.73+.36*area)*smooth(facing,.2,.72);
      if(signal<=best)continue;
      best=signal;
      if(rig===U){
        glare.position.copy(centroid).divideScalar(energy);
        extent.value=s.size*scale;
        tmp.setFromMatrixColumn(facet,0).normalize();
        offset.value=.82*centroid.subVectors(glare.position,center).dot(tmp)/s.size;
        tmp.transformDirection(root.matrixWorld).transformDirection(camera.matrixWorldInverse);
        facetAxis.value.set(tmp.x,tmp.y).normalize();
      }
    }
    return best;
  }
  const lastSun=new V();
  let night,cloud;
  function update(camera,light,changed){
    if(changed||(!light&&(!lastSun.equals(U.uSunDir.value)||night!==U.uNight.value||cloud!==U.uCloudCover.value))){
      lastSun.copy(U.uSunDir.value);
      night=U.uNight.value;
      cloud=U.uCloudCover.value;
      warmth.value=light===2 ? .30 : 1;
      strength.value=aim(camera,light);
    }
    glare.visible=strength.value>.01;
  }
  return {glare,update,measure:aim};
}
