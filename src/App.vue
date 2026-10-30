<script setup lang="ts">
import {ref,watch,onBeforeUnmount} from 'vue'
import {Mixer} from './audio'
const names=['Vocal','Guitar','Bass','Drums'],colors=['#8acbbb','#e5ba83','#b9a6db','#8cb8dc']
const gains=ref([0,0,0,0]),faders=ref([-12,-12,-12,-12]),master=ref(-12),playing=ref(false),levels=ref([0,0,0,0]),out=ref([0,0])
let mixer:Mixer|undefined,frame=0
const db=(n:number)=>n===-60?'−∞':`${n>0?'+':''}${n} dB`
function sync(){if(!mixer)return;gains.value.forEach((v,i)=>mixer!.setGain(i,v));faders.value.forEach((v,i)=>mixer!.setFader(i,v));mixer.setMaster(master.value)}
watch([gains,faders,master],sync,{deep:true})
const busy=ref(false),error=ref('')
function tick(){if(!mixer)return;levels.value=mixer.channels.map(c=>mixer!.peak(c.meter));out.value=mixer.output.map(m=>mixer!.peak(m));frame=requestAnimationFrame(tick)}
async function toggle(){
 if(playing.value){stop();return}
 busy.value=true;error.value=''
 try{
  if(!mixer){mixer=new Mixer();await mixer.context.resume();await Promise.all(['vocal','guitar','bass','drums'].map(async(name,i)=>{const response=await fetch(`${import.meta.env.BASE_URL}audio/${name}.wav`);if(!response.ok)throw Error('Audio download failed');mixer!.channels[i]!.buffer=await mixer!.context.decodeAudioData(await response.arrayBuffer())}));sync()}
  await mixer.start(()=>{playing.value=false});playing.value=true;if(!frame)tick()
 }catch{mixer?.dispose();mixer=undefined;cancelAnimationFrame(frame);frame=0;error.value='Audio could not start. Please try again.'}finally{busy.value=false}
}
function stop(){mixer?.stop();playing.value=false}
onBeforeUnmount(()=>{cancelAnimationFrame(frame);mixer?.dispose()})
</script>
<template><main><header><strong>▥ &nbsp; FIRST MIX</strong><span>01 / THE BASICS</span></header><section class="intro"><div><small>FOUR CHANNELS. ONE DESTINATION.</small><h1>From the stage.<br><em>To the room.</em></h1><p>Follow the sound into the mixer. Balance your channels.<br>Bring the mix to the front of house.</p></div><aside><small>TODAY’S SIGNAL PATH</small><p>Source → Gain → Channel fader<br>→ Main L/R → Master → FOH</p></aside></section><section class="console"><div class="toolbar"><span>● &nbsp; Your first mix</span><button @click="toggle" :disabled="busy">{{busy?'Preparing audio…':playing?'■ Stop':'▶ Start training'}}</button></div><div class="strips"><article v-for="(name,i) in names" :key="name" :style="{'--accent':colors[i]}"><small>0{{i+1}} / INPUT</small><h2>{{name}}</h2><div class="gain"><label :for="'gain'+i">INPUT GAIN <b>{{db(gains[i]!)}}</b></label><input :id="'gain'+i" type="range" min="-24" max="24" v-model.number="gains[i]"><p>Level entering the channel</p></div><div class="track"><div class="scale"><span>+6</span><span>0</span><span>−12</span><span>−24</span><span>−∞</span></div><input class="fader" type="range" min="-60" max="6" v-model.number="faders[i]" :aria-label="name+' fader'"><meter min="0" max="1" high="0.9" optimum="0.3" :value="levels[i]" :aria-label="name+' input level'"></meter></div><h3>{{db(faders[i]!)}}</h3><small>CHANNEL FADER</small><div class="route">→ MAIN L/R <a :href="`audio/${name.toLowerCase()}.wav`" download :aria-label="`Download ${name} practice track`">↓ WAV</a></div></article><article class="master" style="--accent:#d8ef9a"><small>STEREO OUT</small><h2>Main L/R</h2><div class="gain"><label>FRONT OF HOUSE</label><p>All four channels combine here.<br>Control the level for the room.</p></div><div class="track"><div class="scale"><span>+6</span><span>0</span><span>−12</span><span>−24</span><span>−∞</span></div><input class="fader" type="range" min="-60" max="6" v-model.number="master" aria-label="Master fader"><meter high="0.9" optimum="0.3" v-for="(v,i) in out" :key="i" min="0" max="1" :value="v" :aria-label="i?'Right output':'Left output'"></meter></div><h3>{{db(master)}}</h3><small>MASTER FADER</small><div class="route">→ FOH SPEAKERS</div></article></div></section><p v-if="error" role="alert">{{error}}</p><section class="tip"><p>96-second original practice song · Synthetic vocal melody, guitar, bass and drums · Start with low speaker volume.</p><h3>→ Start with the signal.</h3><p>Gain sets the input level. Each channel fader controls its contribution to the mix.<br>The master fader controls the combined sound reaching your speakers.</p></section><footer>FIRST MIX / FOUNDATIONS <span>Audio stays in your browser</span></footer></main></template>
