// SPDX-License-Identifier: GPL-3.0-only
export const total=912;
export const sizeRange={min:60,max:100,initial:73};
export const validSize=value=>Number.isInteger(value)&&value>=sizeRange.min&&value<=sizeRange.max;
// Keep the bowl full as all three dimensions of each stone change together.
export const gemCount=size=>Math.round(total*(100/size)**3);
export const shades=[
  ['無色','#ffffff'],['桜色','#ffc4d8'],['薄藤','#d6c0f8'],['氷色','#bde6fd'],
  ['月白','#fff7fa'],['宵藍','#829ee9'],['薄荷','#74d6b4'],['若梨','#cedf86'],
  ['蜜色','#ffde93'],['杏色','#ffbba2'],['薔薇','#ed819b'],['紅藤','#df98d0']
];
export const cuts=['ミックス','ラウンド','ステップ'];
export const lights=['窓の光','直射光','スポット'];
export function palette(ids,weights,cut=1){
  return {weights,stones:ids.map(id=>({color:shades[id][1],cut}))};
}
export const defaults=()=>({
  ...palette([0,1,2,3],[28,29,24,19]),
  light:2,power:75,angle:36,elevation:52,size:sizeRange.initial
});
const inRange=(x,limit)=>Number.isInteger(x)&&x>=0&&x<=limit;
export function validMix(m){
  return !!m&&(m.size===undefined||validSize(m.size))&&
    inRange(m.light,2)&&inRange(m.power,100)&&inRange(m.angle,360)&&inRange(m.elevation,90)&&
    Array.isArray(m.weights)&&m.weights.length===4&&m.weights.every(w=>inRange(w,100))&&
    m.weights.reduce((a,b)=>a+b,0)===100&&Array.isArray(m.stones)&&m.stones.length===4&&
    m.stones.every(s=>s&&inRange(s.cut,cuts.length-1)&&typeof s.color==='string'&&/^#[a-f0-9]{6}$/i.test(s.color));
}

export function readMix(m){
  if(!validMix(m))return null;
  const {light,power,angle,elevation,weights,size=sizeRange.initial}=m;
  const stones=m.stones.map(({color,cut})=>({color,cut}));
  return {stones,weights,light,power,angle,elevation,size};
}

// Largest remainders keep the count exact, leaving unused colours at zero.
export function apportion(weights,count){
  const sum=weights.reduce((a,b)=>a+b,0);
  const raw=weights.map(w=>sum ? w*count/sum : count/weights.length);
  const values=raw.map(Math.floor);
  const order=raw.map((x,i)=>i).sort((a,b)=>(raw[b]-values[b])-(raw[a]-values[a]));
  const left=count-values.reduce((a,b)=>a+b,0);
  for(let j=0;j<left;j++)values[order[j]]++;
  return values;
}
export function adjust(weights,index,value){
  const others=weights.filter((_,i)=>i!==index);
  const result=apportion(others,100-value);
  result.splice(index,0,value);
  return result;
}

// Keep the seeded order stable when moving the sliders or stirring the bowl.
export function makeMixer(stones){
  const byTint=stones.slice().sort((a,b)=>a.tint-b.tint);
  return function assign(weights){
    const counts=apportion(weights,stones.length);
    let i=0;
    for(const [slot,count] of counts.entries()){
      for(let j=0;j<count;j++)byTint[i++].slot=slot;
    }
  };
}
