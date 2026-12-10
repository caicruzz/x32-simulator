// Browser smoke test. Start `npm run dev` first, then run `npm run test:e2e`.
const {chromium}=require('playwright');
const URL=process.env.APP_URL||'http://localhost:5173';
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const peaks=()=>page.locator('[role=meter]').evaluateAll(ms=>ms.map(m=>Number(m.dataset.peak||0)));
 // Faders are custom sliders: focus them and use the keyboard (Home = −∞, End = +6 dB, arrows = 1 dB).
 const setFader=async(name,key,repeat=1)=>{const f=page.getByRole('slider',{name,exact:true});await f.focus();for(let i=0;i<repeat;i++)await f.press(key)};
 await page.goto(URL);await page.getByRole('button',{name:'Start training'}).click();await page.getByRole('button',{name:'Stop'}).waitFor();await page.waitForTimeout(1500);
 await page.waitForFunction(()=>{const ms=[...document.querySelectorAll('[role=meter]')];return ms.length===6&&ms.every(m=>Number(m.dataset.peak)>0)},null,{timeout:10000});console.log('All channel and stereo output meters active');
 for(const name of ['Vocal','Guitar','Bass','Drums'])await setFader(name+' fader','Home');
 await page.waitForTimeout(500);let meters=await peaks();if(meters.slice(-2).some(v=>v>0.000001)||!meters.slice(0,4).some(v=>v>0))throw Error('Channel routing failed');console.log('Channel faders silence output while input remains active');
 await setFader('Guitar fader','End');await setFader('Guitar fader','ArrowDown',6);
 if(await page.getByRole('slider',{name:'Guitar fader',exact:true}).getAttribute('aria-valuenow')!=='0')throw Error('Keyboard fader control failed');
 await page.waitForTimeout(400);meters=await peaks();if(!meters.slice(-2).every(v=>v>0))throw Error('Guitar not reaching output');
 await setFader('Master fader','Home');await page.waitForTimeout(500);meters=await peaks();if(meters.slice(-2).some(v=>v>0.000001))throw Error('Master not silent');console.log('Master silence passed');
 const knob=page.getByRole('slider',{name:'Vocal gain',exact:true});await knob.focus();await knob.press('ArrowUp');if(await knob.getAttribute('aria-valuenow')!=='1')throw Error('Gain knob keyboard failed');await knob.dblclick();if(await knob.getAttribute('aria-valuenow')!=='0')throw Error('Gain knob reset failed');console.log('Gain knob passed');
 await page.getByRole('button',{name:'Stop'}).click();await page.getByRole('button',{name:'Start training'}).click();await page.getByRole('button',{name:'Stop'}).waitFor();console.log('Restart passed');if(errors.length)throw Error(errors.join('\n'));
 await page.screenshot({path:'/tmp/first-mix.png',fullPage:true});await page.setViewportSize({width:390,height:844});if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Page overflow');console.log('Mobile page bounds passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
