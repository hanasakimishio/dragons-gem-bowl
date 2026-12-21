// SPDX-License-Identifier: GPL-3.0-only
import {shades,cuts,lights,sizeRange} from '../gem-mix.js?v=3';

const marks={
  bowl:'<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  glint:'<path d="M10 3c-.6 6.6-1.9 8-8 9 6.1.8 7.4 2.3 8 9 .8-6.7 2.1-8.2 8-9-5.9-1-7.2-2.4-8-9ZM19 2v6m-3-3h6"/>',
  back:'<path d="m15 5-7 7 7 7"/>',
  undo:'<path d="m9 5-5 5 5 5M4 10h10a5 5 0 1 1 0 10h-3"/>',
  dice:'<g transform="rotate(-14 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="2.8" d="M8 8h.01M16 8h.01M12 12h.01M16 16h.01M8 16h.01"/></g>',
  sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4.4 4.4l2 2m11.2 11.2 2 2m0-15.2-2 2M6.4 17.6l-2 2"/>',
  window:'<path d="M4 21V10a8 8 0 1 1 16 0v11ZM12 2v19M4 11h16M2 21h20M6 5l6 6 6-6"/>',
  spot:'<path d="m6 3 8 1 5 7-8 6-5-7Zm3 11 8-6M7 2 4 4l2 6m14 4 2 2m-5 0 3 5m-6-3 1 4"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  cross:'<path d="m6 6 12 12M6 18 18 6"/>',
  round:'<circle cx="12" cy="12" r="10"/><path d="M6 12l6-6 6 6-6 6ZM12 2v4m0 12v4M2 12h4m12 0h4"/>',
  step:'<path d="M4 6l4-4h8l4 4v12l-4 4H8l-4-4ZM8 6h8v12H8ZM4 6h4m8 0h4M4 18h4m8 0h4"/>',
  mix:'<circle cx="8" cy="14" r="6"/><path d="M9 8V5l3-3h6l3 3v10l-3 3h-5"/>',
  rotate:'<path d="M5 5v5h5M5 10a8 8 0 1 1 0 6"/>',
  azimuth:'<circle cx="12" cy="12" r="10"/><path d="m8 16 2-6 6-2-2 6Z"/>',
  ruler:'<g transform="rotate(-24 12 12)"><rect x="2" y="7" width="20" height="10" rx="1.5"/><path d="M6 7v4m4-4v2.5m4-2.5v4m4-4v2.5"/></g>',
  height:'<path d="M2 19h20M4 19 19 4M13 19a9 9 0 0 0-3-6"/>',
  feather:'<path d="m3 21 11-12M6 18C5 8 11 4 21 3q-1 9-6 11l-4-1 2 3-7 2Z"/>'
};
export const icon=key=>`<svg class="mark" viewBox="0 0 24 24" aria-hidden="true">${marks[key]}</svg>`;

// Pigment and pencil on the same paper as the windowsill notebook.
// Leave gaps in the outline and let the colour run just past the facets.
const round=`
 <path d="M10 4Q16 2 22 5L28 12L27 21L20 27L10 26L3 21L2 11Z" fill="currentColor"/>
 <path d="M4 11L12 7L20 11L24 5L18 3L10 4ZM5 22L10 14L14 21L23 23L19 28L12 26Z" fill="#fffced" opacity=".55"/>
 <path d="M9 5L13 11L4 12L3 17L10 13L7 22L13 18L14 25L23 23L19 21L26 19L22 13L26 12L22 6L18 12L13 8Z" fill="currentColor" style="mix-blend-mode:multiply" opacity=".78"/>
 <path d="M3 12L11 14L6 19L11 26L2 21ZM27 13L20 18L24 21L20 25L14 26L20 27L28 21Z" fill="#5f597c" opacity=".29"/>
 <path d="M8 13L14 8L19 10L23 14L20 20L14 22L10 20Z" fill="#fff" opacity=".38"/>
 <g stroke="#574358" stroke-width=".6" opacity=".59" stroke-linecap="round">
  <path d="M5 8L10 4L19 3L24 7M26 9L28 12L27 20L21 27L11 27L3 21L2 12L4 9"/>
  <path d="M3 11L10 14L11 19L14 22L10 27M9 4L14 9L20 10L23 14L28 12M22 14L20 19L27 20M20 20L14 22" opacity=".61"/>
 </g>
 <path d="M4 11L10 6L14 5L10 10ZM15 9L22 6L19 10ZM9 19L3 20L5 17ZM21 22L25 20L21 25Z" fill="#fffdf7"/>
 <path d="M7 13l2-1m6 2 2-1M18 24l-3 1" stroke="white" stroke-width="1.5"/>`;
const step=`
 <path d="M5 7L11 2L21 3L25 8L24 24L20 28L9 28L5 23Z" fill="currentColor"/>
 <path d="M5 7L10 12L11 23L19 22L21 28L9 28L5 23ZM21 3L19 10L25 7L24 19L21 22L20 13Z" fill="currentColor" style="mix-blend-mode:multiply"/>
 <path d="M11 9L19 8L20 22L10 22Z" fill="#fff" opacity=".34"/>
 <path d="M5 7L9 3L20 3L12 6L8 10L7 18L6 9ZM10 22L18 21L21 24Z" fill="white" opacity=".86"/>
 <path d="M24 10L21 12L22 23L10 25L9 28L20 28L24 23Z" fill="#484264" opacity=".32"/>
 <path d="M6 6L10 2.5L21 3L25 7L24 16M24 19L24 23L20 28L9 28L5 23L5 8M10 27L11 22L20 22L24 24M20 22L20 9L11 9L10 18M10 9L5 7" stroke="#585365" stroke-width=".6" opacity=".6"/>`;
const diamond=`
 <path d="M1 11L8 4L21 4L29 12L15 27Z" fill="currentColor"/>
 <path d="M8 4L11 11L1 11L16 26L20 12L29 12L21 4L18 11Z" fill="#a6b6cd" opacity=".67"/>
 <path d="M1 11L8 6L5 10ZM12 12L15 4L20 12L15 17L18 12ZM20 11L23 8L26 11L15 26Z" fill="#fffdf7"/>
 <path d="M7 11L12 13L15 25ZM23 11L29 12L16 26Z" fill="#a697be" opacity=".52"/>
 <path d="M1 11L8 4L20 4L27 10M29 12L15 27L1 11L20 12L28 12M8 4L11 12L15 26L20 12L22 5" stroke="#685873" opacity=".64" stroke-width=".7"/>`;
export const jewel=(color,cut=0)=>`<svg aria-hidden="true" viewBox="-2 -2 34 34" style="color:${color}" class="jewel">
 <ellipse cx="15" cy="25" rx="10" ry="2.1" fill="#965d3f" opacity=".12"/>
 <g filter="url(#pigment)">${cut===3?diamond:cut===2?step:round}</g>
 </svg>`;
// Show the active colours in proportion order. Merge duplicate swatches.
export function faces({weights,stones}){
  const samples=new Map();
  stones.forEach(({color},i)=>{
    if(weights[i])samples.set(color,(samples.get(color)||0)+weights[i]);
  });
  return [...samples].sort((a,b)=>b[1]-a[1]).map(([color])=>jewel(color)).join('');
}
// Small brass impressions in the same order as the bowls on the shelf.
// Each engraving keeps a feature that is visible in the glass itself.
const vessels=[
  ['wings','M12 20 8 15l4-4 4 4zM8 16Q3 15 1 5q4 0 9 5M16 16q5-1 7-11-4 0-9 5M3 10l4 2m14-2-4 2M10 21h4'],
  ['ice','M2 8h20l-3.5 8-6.5 3-6.5-3zM6 8l6 11 6-11m-12.5 8 6.5-8 6.5 8M8 20h8'],
  ['glacier','M2 7h20q-1 9-10 11Q3 16 2 7Zm5 1c6 3-4 4 3 9m2-9c5 3-4 6 1 9m4-9c5 4-4 5-1 8M9 18v2h6v-2'],
  ['crackle','M2 7h20q-1 10-10 11Q3 17 2 7Zm4.5 0 3 4-2.5 5m2.5-5L14 9l3 4-4.5 5M14 9l1.5-2m1.5 6 4-1M9 18l-1 2h8l-1-2'],
  ['star','M2 7h20Q20 17 12 18 4 17 2 7ZM12 4v15m-7-8h14M8 7l8 8m0-8-8 8m1 3-1 2h8l-1-2']
];
const shelf=`<div class="vessels">
  <button id="swapBowl" type="button"><span></span>${icon('bowl')}</button>
  <div class="stamps" role="group" data-label="vessel">
    ${vessels.map(([id,path],i)=>`<button type="button" data-bowl="${id}" data-tip="bowls.${i}" data-label="bowls.${i}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`).join('')}
  </div>
  <button id="closeTray" type="button" data-label="closeTray">${icon('cross')}</button>
</div>`;

// The ink, folded ribbon and ochre stops use the licence's drawing scale.
const ribbon=`<svg class="ribbon" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
  <path fill="#35233f" stroke="#392a2a" stroke-width=".9" d="M2 9h18v20H2l6-10zM98 9H80v20h18l-6-10z"/>
  <path fill="#22162b" d="m12 26 8 3v-7h60l8 4-8 3v-3z"/>
  <path fill="#624970" stroke="#3f3129" stroke-width="1.1" filter="url(#pen)" d="M12 3h76v23H12z"/>
  <path fill="#3b274b" filter="url(#wash)" d="M13 4h74v21H13z"/>
  <path stroke="#e6c776" stroke-width=".8" filter="url(#pen)" d="M15 6q32-.6 70 0M15 23q37 .6 70 0"/>
</svg>`;
const scale=`<svg class="scale" viewBox="0 0 180 26" preserveAspectRatio="none" aria-hidden="true">
  <rect x="7" y="7" width="166" height="12" rx="5.5" fill="#f9f2df"/>
  <svg x="8" y="8" width="164" height="10">
    <rect class="pigment-bar" height="10" rx="4" fill="currentColor"/>
    <rect class="pigment-bar" y="1" height="2" rx="1" fill="white" opacity=".4"/>
  </svg>
  <g filter="url(#pen)" stroke="#483129">
    <path opacity=".62" stroke-width=".7" d="M23.4 15v3M39.8 15v3M56.2 15v3M72.6 15v3M89 12v6M105.4 15v3M121.8 15v3M138.2 15v3M154.6 15v3"/>
    <rect x="7" y="7" width="166" height="12" rx="5.5" stroke-width="1.1"/>
    <path opacity=".66" stroke-width=".55" d="M7 13q0-6 6-6.4Q90 6 167 7q6 .5 6 6T167 19q-75 .8-154 0Q7 19 7 13Z"/>
  </g>
</svg>`;
const slider=(id,name,max,value=0,min=0)=>`<input id="${id}" ${name?'data-label="'+name+'"':''} type="range" min="${min}" max="${max}" value="${value}"><output for="${id}"></output>${scale}`;
const tabs=[['mix','colors'],['beam','beam'],['journal','journal']];
const rangeRow=(id,name,mark,max)=>`<label class="tune"><span>${icon(mark)}<span data-text="${name}"></span></span>${slider(id,name,max)}</label>`;

export const cabinet=`
  <svg aria-hidden="true" class="pigment"><defs>
    <filter id="pen" x="-6%" y="-30%" width="112%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="2" seed="2"/>
      <feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="wash" x="-6%" y="-30%" width="112%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="2" seed="4" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="9"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.52" result="grain"/>
      <feComposite in="d" in2="grain" operator="in"/>
    </filter>
    <filter id="pigment" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".53" numOctaves="3" seed="7" result="fibres"/>
      <feDisplacementMap in="SourceGraphic" in2="fibres" scale="1.8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs></svg>
  ${shelf}
  <div class="rails" role="group" data-label="book">
    <button id="rewind" data-label="undo" data-tip="undo">${icon('undo')}</button>
    ${tabs.map(([id,title])=>`<button data-panel="${id}" aria-controls="${id}">${ribbon}<span data-text="${title}"></span></button>`).join('')}
    <button id="dice" data-label="random" data-tip="random">${icon('dice')}</button>
  </div>
  <div class="casebody">
    <section id="mix" data-label="palette">
      <div class="annotation">
        ${jewel('#e7e8ff',3)}<b id="stoneCount"></b>
        <button id="resetSize" data-label="resetSize">${icon('rotate')}<span data-text="resize"></span></button>
      </div>
      <label class="tune sizing">
        <span>${icon('ruler')}<span data-text="size"></span></span>
        ${slider('size','size',sizeRange.max,sizeRange.initial,sizeRange.min)}
      </label>
      ${[0,1,2,3].map(i=>`<div class="tune"><button class="stone" data-edit="${i}"></button>${slider('part'+i,null,100)}</div>`).join('')}
    </section>
    <section id="choose" data-label="edit" hidden>
      <div class="choose-head">
        <button id="paletteBack">${icon('back')}<span data-text="colors"></span></button><span id="choice"></span>
        <label id="tint"><i></i><span data-text="paint"></span><input type="color" id="paint" data-label="paint"></label>
      </div>
      <div class="inventory">${shades.map((color,i)=>`<button data-id="${i}" data-tip="shades.${i}">${jewel(color)}<span data-text="shades.${i}"></span></button>`).join('')}</div>
      <div class="toolrow"><span data-text="cut"></span>${cuts.map((name,i)=>`<button data-cut="${i}">${icon(name)}<span data-text="cuts.${i}"></span></button>`).join('')}</div>
    </section>
    <section id="beam" data-label="beam" hidden>
      <div class="emitters">${lights.map((name,i)=>`<button data-source="${i}">${icon(name)}<span data-text="sources.${i}"></span></button>`).join('')}</div>
      ${rangeRow('power','power','sun',100)}
      ${rangeRow('angle','angle','azimuth',360)}
      ${rangeRow('elevation','elevation','height',90)}
      <div class="foot">
        <button id="sweep">${icon('rotate')}<span data-text="sweep"></span></button>
        <button id="findGlint" data-tip="findHint">${icon('glint')}<span data-text="find"></span></button>
        <span id="lampInfo" hidden></span>
        <button id="resetLight">${icon('undo')}<span data-text="reset"></span></button>
      </div>
    </section>
    <section id="journal" data-label="journal" hidden>
      <form id="saveRecipe">
        ${icon('feather')}<input id="recipeName" data-placeholder="placeholder" maxlength="16" data-label="recipe" autocomplete="off">
        <button type="submit">${icon('plus')}<span data-text="save"></span></button>
      </form>
      <div id="pages"></div>
    </section>
  </div>
  <div id="message" role="status"></div>`;
