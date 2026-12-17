// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from './vendor/three.module.js';

// Both crystal feet lie at .069 in the same local frame as the stones.
export const deskLevel=.069-.018;

export function velvetPad(U){
  // A bias-cut square, pinched at the seam. Keep the middle flat under
  // the foot and vary the gathers only in the unsupported border.
  const positions=[],indices=[],cloth=[],segments=176;
  // Fraction of the free border, height, piping.
  const profile=[
    [0,.018,0],[.05,.019,0],[.14,.023,0],[.28,.028,0],[.44,.031,0],
    [.60,.031,0],[.73,.029,0],[.84,.026,0],[.92,.022,0],[.967,.017,0],
    [.974,.0145,0],[.994,.014,1],[1,.0125,1],[.994,.011,1],[.974,.0105,0],
    [.957,.007,0],[.90,.004,0],[.78,.002,0],[.46,.0015,0],[0,.0015,0]
  ];
  for(let i=0;i<segments;i++){
    const a=2*Math.PI*i/segments,b=a-.238;
    const corner=Math.sin(2*b)**2;
    const outline=.207/(Math.abs(Math.cos(b))**3.6+Math.abs(Math.sin(b))**3.6)**(1/3.6);
    const edge=outline+.0027*Math.sin(7*a+.2)+.0018*Math.sin(11*a);
    const drape=.0058*corner+.0027*Math.sin(5*a)+.0019*Math.cos(9*a+1);
    for(const [t,y,cord] of profile){
      const outer=Math.sin(t*Math.PI*.82);
      const pull=11*b+.54*Math.sin(4*b)+.83*Math.sin(5*b+t*.96);
      const wrinkle=Math.cos(pull)**12+.5*Math.sin(17*a+t*1.2)**8;
      const r=.145+(edge-.145)*t-.0024*wrinkle*t*t;
      const h=y+outer*(drape-.0067*wrinkle)*Math.min(1,(y-.0015)/.019);
      positions.push(r*Math.sin(a),h+deskLevel,r*Math.cos(a));
      cloth.push(t,cord);
    }
  }
  const m=profile.length;
  for(let i=0;i<segments;i++){
    const a=i*m,b=(i+1)%segments*m;
    for(let j=0;j<m-1;j++)indices.push(a+j,a+j+1,b+j,b+j,a+j+1,b+j+1);
    if(i>0&&i+1<segments)indices.push(0,a,b,m-1,b+m-1,a+m-1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(cloth,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const pad=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    uniforms:U,
    vertexShader:`
      varying vec3 N,v,p;
      varying vec2 cloth;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        v=cameraPosition-w.xyz;
        N=mat3(modelMatrix)*normal;
        p=position;
        cloth=uv;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      uniform float uNight;
      uniform bool onVelvet;
      uniform vec4 uCandle;
      varying vec3 N,v,p;
      varying vec2 cloth;
      void main(){
        vec3 n=normalize(N),V=normalize(v);
        float l=.5+.5*dot(n,normalize(vec3(-.62,.78,.36)));
        float nap=pow(1.-clamp(dot(n,V),0.,1.),2.);
        float a=atan(p.x,p.z);
        float t=cloth.x;
        float folds=sin(16.*a+4.*t+2.*sin(a*7.))+sin(29.*a-t*5.);
        float pile=.045*folds+.022*sin(57.*a+t*2.);
        vec3 c=mix(vec3(.123,.203,.239),vec3(.31,.54,.506),l+pile);
        c+=vec3(.32,.30,.27)*nap+.065*smoothstep(.2,.92,n.y);
        if(onVelvet){
          c=mix(vec3(.068,.072,.145),vec3(.204,.295,.389),l+pile)+vec3(.18,.22,.25)*nap;
        }
        // A line of small silk running stitches follows the rounded corners.
        float aa=max(.005,fwidth(t));
        float seam=1.-smoothstep(.006,.008+aa,abs(t-.803));
        float thread=sin(116.*a-3.7*sin(4.*(a-.238)));
        float stitches=seam*smoothstep(-.43,.09,thread)*(1.-smoothstep(.04,.19,aa));
        c=mix(c,vec3(.96,.83,.62)*(.63+.4*l),stitches*.9);
        c=mix(c,(onVelvet?vec3(.70,.54,.32):vec3(.39,.55,.50))*(.53+.54*l)+.08*nap,cloth.y);
        c*=.43+.57*smoothstep(.143,.217,length(p.xz));
        c*=.61+.39*smoothstep(.001,.018,p.y-${deskLevel});
        c*=mix(vec3(1.),vec3(.64,.63,.88),uNight);
        c+=vec3(.24,.12,.06)*uCandle.w*max(0.,dot(n,normalize(uCandle.xyz-cameraPosition+v)));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  pad.layers.enable(1);
  pad.name='pressed velvet';
  return pad;
}
