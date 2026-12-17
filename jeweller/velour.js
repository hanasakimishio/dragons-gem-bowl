// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from '../vendor/three.module.js';

// A dyed ground in the scene itself. The cut glass and the stones sample
// this same cloth in the transmission pass. The sky comes from the separate lighting scene.
export function velour(){
  const n=512, paper=document.createElement('canvas');
  paper.width=paper.height=n;
  const ctx=paper.getContext('2d'), tile=document.createElement('canvas');
  const block=tile.getContext('2d');
  let seed=304;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle='#818181';
  ctx.fillRect(0,0,n,n);
  // Layer diffuse washes and short, directional fibres once at first open.
  for(const [w,h,amount] of [[5,7,.64],[11,13,.38],[41,59,.19],[134,97,.14],[512,321,.22]]){
    tile.width=w;tile.height=h;
    const im=block.createImageData(w,h);
    for(let i=0;i<im.data.length;i+=4){
      im.data[i]=im.data[i+1]=im.data[i+2]=random()*255;
      im.data[i+3]=255;
    }
    block.putImageData(im,0,0);
    ctx.globalAlpha=amount;
    ctx.drawImage(tile,0,0,n,n);
  }
  const grain=new THREE.CanvasTexture(paper);
  const mat=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{grain:{value:grain},night:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=position.xy;
        gl_Position=vec4(st,1.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float night;
      varying vec2 st;
      void main(){
        vec2 p=st*vec2(1.,1.32);
        float wash=texture2D(grain,.5+.5*st).r-.5;
        float light=1.-smoothstep(0.,1.76,length(p+vec2(.38,-.44)));
        float hem=smoothstep(.83,1.05,max(abs(st.x),abs(st.y)));
        vec3 ink=mix(vec3(.092,.104,.193),vec3(.194,.302,.392),light);
        ink+=vec3(.030,.014,.026)*(1.-smoothstep(0.,1.1,length(p-vec2(.65,-.56))));
        ink*=mix(vec3(1.),vec3(.68,.64,.87),night);
        gl_FragColor=vec4(ink*(1.-.32*hem)+wash*.195,1.);
      }`
  });
  const back=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  back.renderOrder=-100;
  back.frustumCulled=false;
  back.name='indigo velvet';
  return back;
}
