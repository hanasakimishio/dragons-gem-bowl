// SPDX-License-Identifier: GPL-3.0-only
import * as THREE from './vendor/three.module.js';

// Only the reflection camera sees the window. The player's camera sees
// velvet, measured through the glass and the upper layers of diamonds.
export function skylight() {
  const scene = new THREE.Scene();
  const U = {
    uNight: {value:0}, uCloudCover: {value:0}, uWinOpen: {value:0},
    uWinO: {value:new THREE.Vector3(0,0,-.47)},
    uWinN: {value:new THREE.Vector3(0,0,1)},
    uWinU: {value:new THREE.Vector3(1,0,0)},
    uWin: {value:new THREE.Vector4(-1.1,.51,.06,1.35)},
    uSunDir: {value:new THREE.Vector3(-.48,.58,-.69).normalize()},
    uLamp: {value:[new THREE.Vector4(-.39,.37,.1,0)]},
    uRes: {value:new THREE.Vector2()}
  };
  const panes = new THREE.Mesh(new THREE.PlaneGeometry(10,10), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `
      varying vec2 p;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        p = world.xy;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float uNight;
      uniform vec4 uWin;
      varying vec2 p;
      void main(){
        vec2 q = (p-uWin.xz)/(uWin.yw-uWin.xz);
        vec2 edge = min(q,1.-q);
        vec2 frame = abs(fract(q*vec2(4.,3.)+.5)-.5);
        float pane = smoothstep(.008,.06,min(frame.x,frame.y)) * step(.0,min(edge.x,edge.y));
        float boughs = .04*sin(19.*p.x) + .025*sin(33.*p.x);
        float sky = smoothstep(.13,.48,q.y+boughs);
        vec3 day = mix(vec3(.24,.39,.29),vec3(.81,.912,1.),sky);
        vec3 blue = mix(vec3(.08,.10,.22),vec3(.32,.41,.68),sky);
        vec3 wood = mix(vec3(.29,.185,.15),vec3(.08,.066,.14),uNight);
        vec3 c = mix(wood,mix(day,blue,uNight),pane);
        c += vec3(.37,.28,.17)*exp(-12.*length(p-vec2(-.35,.60)))*(1.-uNight);
        gl_FragColor = vec4(c,1.);
      }`
  }));
  panes.position.z = U.uWinO.value.z;
  scene.add(panes);
  return {scene, U};
}
