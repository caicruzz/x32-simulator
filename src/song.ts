// Original 32-bar practice arrangement, 80 BPM, C–G–Am–F. 96 seconds.
export function createSong(context: BaseAudioContext): AudioBuffer[] {
 const rate=context.sampleRate, duration=96, beat=.75
 const buffers=Array.from({length:4},()=>context.createBuffer(1,rate*duration,rate))
 const roots=[48,43,45,41]
 let seed=12345
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/2147483648-1}
 function note(track:number,start:number,length:number,midi:number,volume:number,kind:string){
  const data=buffers[track]!.getChannelData(0),frequency=440*2**((midi-69)/12),offset=Math.round(start*rate)
  for(let j=0;j<length*rate&&offset+j<data.length;j++){
   const t=j/rate,p=2*Math.PI*frequency*t,fade=Math.min(1,t/.015)*Math.min(1,(length-t)/.08)
   let value=0
   if(kind==='voice')value=(Math.sin(p+0.035*Math.sin(2*Math.PI*5*t))+.3*Math.sin(2*p)+.12*Math.sin(3*p))*fade*.65
   if(kind==='pluck')value=(Math.sin(p)+.35*Math.sin(2*p)+.18*Math.sin(3*p))*Math.exp(-t*5)*fade
   if(kind==='bass')value=(Math.sin(p)+.15*Math.sin(2*p))*Math.exp(-t*2)*fade
   if(kind==='kick')value=Math.sin(2*Math.PI*(48*t+8*(1-Math.exp(-t*30))))*Math.exp(-t*14)*Math.min(1,t/.003)
   if(kind==='snare')value=(noise()*.8+Math.sin(2*Math.PI*180*t)*.2)*Math.exp(-t*22)*Math.min(1,t/.002)
   if(kind==='hat')value=noise()*Math.exp(-t*75)*Math.min(1,t/.001)
   data[offset+j]!+=value*volume
  }
 }
 for(let bar=0;bar<32;bar++){
  const root=roots[bar%4]!,start=bar*4*beat,third=bar%4===2?3:4
  for(let b=0;b<4;b++){
   note(2,start+b*beat,.65,root-12,.35,'bass')
   for(const [i,interval] of [0,third,7,12].entries())note(1,start+b*beat+i*.014,.65,root+12+interval,.13,'pluck')
   note(3,start+b*beat,.32,0,b%2===0?.45:.1,'kick')
   if(b%2===1)note(3,start+b*beat,.22,0,.25,'snare')
   for(let h=0;h<2;h++)note(3,start+(b+h/2)*beat,.1,0,h?.07:.1,'hat')
  }
  if(bar%8!==7)for(let n=0;n<3;n++)note(0,start+n*beat,.60,root+24+[7,third,0][n]!, .23,'voice')
 }
 // Fade the ending of all stems together; no loop discontinuity.
 for(const buffer of buffers){const data=buffer.getChannelData(0);for(let i=0;i<rate;i++)data[data.length-rate+i]!*=1-i/rate}
 return buffers
}
