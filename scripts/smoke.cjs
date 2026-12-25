// Browser smoke test. Start `npm run dev` first, then run `npm run test:e2e`.
const {chromium}=require('playwright');
const URL=process.env.APP_URL||'http://localhost:5173';
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
 const page=await browser.newPage({locale:'en-US'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // A controllable clock (it runs in real time otherwise) lets the test skip the Show me wait.
 await page.clock.install();
 const peak=name=>page.locator(`[role=meter][aria-label="${name}"]`).evaluate(m=>Number(m.dataset.peak||0));
 const out=async()=>[await peak('Main left level'),await peak('Main right level')];
 const live=['Vocal','Guitar','Bass','Drums','Piano'];
 // Meters report the peak of a short window, so poll for up to 1.5 s instead of sampling once.
 const until=async(check,ms=1500)=>{const end=Date.now()+ms;while(Date.now()<end){if(await check())return true;await page.waitForTimeout(100)}return false};
 const sounding=async()=>(await out()).every(v=>v>0.001),silent=async()=>(await out()).every(v=>v<0.000001);
 // Faders are custom sliders: focus them and use the keyboard (Home = −∞, End = +10 dB, arrows = 1 dB).
 const setFader=async(name,key,repeat=1)=>{const f=page.getByRole('slider',{name,exact:true});await f.focus();for(let i=0;i<repeat;i++)await f.press(key)};
 await page.goto(URL+'/#/free-play');await page.getByRole('button',{name:'Play the band'}).click();await page.getByRole('button',{name:'Stop'}).waitFor();await page.waitForTimeout(1500);
 const meterNames=[...live.map(n=>n+' level'),'Main left level','Main right level'];
 await page.waitForFunction(names=>names.every(n=>Number(document.querySelector(`[role=meter][aria-label="${n}"]`)?.dataset.peak)>0),meterNames,{timeout:10000});console.log('Channel and main meters active');
 if(await peak('Channel 6 level')>0)throw Error('Empty channel has signal');
 for(const name of live)await setFader(name+' fader','Home');
 if(!await until(silent)||!await until(async()=>(await Promise.all(live.map(n=>peak(n+' level')))).some(v=>v>0)))throw Error('Channel routing failed');console.log('Channel faders silence output while pre-fader meters stay active');
 await setFader('Guitar fader','End');await setFader('Guitar fader','ArrowDown',10);
 if(await page.getByRole('slider',{name:'Guitar fader',exact:true}).getAttribute('aria-valuenow')!=='0')throw Error('Keyboard fader control failed');
 if(!await until(sounding))throw Error('Guitar not reaching output');console.log('Guitar reaches main at unity');
 // Select Guitar, then turn its Main LR bus send off and on from the channel section.
 await page.getByRole('switch',{name:'Select Guitar'}).click();
 const lr=page.getByRole('switch',{name:'MAIN LR BUS'});if(await lr.getAttribute('aria-checked')!=='true')throw Error('Guitar should start assigned');
 await lr.click();if(!await until(silent))throw Error('Main LR assign did not cut output');
 await lr.click();if(!await until(sounding))throw Error('Main LR assign did not restore output');console.log('Main LR bus assign passed');
 await page.getByRole('switch',{name:'Mute Guitar',exact:true}).click();if(!await until(silent))throw Error('Mute did not silence guitar');
 if(!await until(async()=>await peak('Guitar level')>0))throw Error('Mute should be post-meter');await page.getByRole('switch',{name:'Mute Guitar',exact:true}).click();console.log('Mute passed');
 const knob=page.getByRole('slider',{name:'Gain',exact:true});const g0=Number(await knob.getAttribute('aria-valuenow'));await knob.focus();await knob.press('ArrowUp');
 if(Number(await knob.getAttribute('aria-valuenow'))!==g0+0.5)throw Error('Gain knob keyboard failed');console.log('Gain knob edits the selected channel');
 await knob.press('End');let hit=0;for(let k=0;k<15&&hit<0.95;k++){await page.waitForTimeout(100);hit=Math.max(hit,await peak('Guitar level'))}if(hit<0.95)throw Error('Max gain should hit clip');console.log('Over-gain reaches clip');
 await setFader('Main fader','Home');if(!await until(silent))throw Error('Main not silent');console.log('Main fader silence passed');
 await page.getByRole('button',{name:'Stop'}).click();await page.getByRole('button',{name:'Play the band'}).click();await page.getByRole('button',{name:'Stop'}).waitFor();console.log('Restart passed');if(errors.length)throw Error(errors.join('\n'));
 await page.screenshot({path:'/tmp/first-mix.png',fullPage:true});
 // Level 1, stage 1: silent console, then open the vocal's path to the speakers using the real controls.
 await page.goto(URL+'/#/');await page.evaluate(()=>localStorage.clear());await page.reload();
 const about=page.locator('details.about');if(!await about.evaluate(d=>d.open))throw Error('About should start open');await about.locator('summary').click();if(await about.evaluate(d=>d.open))throw Error('About should collapse');console.log('About section starts open and collapses');
 await page.getByRole('button',{name:'I’m ready'}).click();await page.getByRole('link',{name:/Start level 1/}).click();
 const objective=()=>page.locator('.coach-objective h2').textContent();
 const waitObjective=async(text,ms=8000)=>{if(!await until(async()=>(await objective()||'').includes(text),ms))throw Error(`Objective "${text}" not reached; at "${await objective()}"`)};
 await page.getByRole('button',{name:'Start the band'}).click();await page.getByRole('button',{name:'Stop band'}).waitFor();
 if(!await until(silent,3000))throw Error('Level 1 should start silent');
 await waitObjective('Turn up the Vocal channel');console.log('Level 1: signal found on a silent console');
 await page.locator('.coach').getByRole('button',{name:'Hint'}).click();if(!await page.locator('[data-control-id="ch1.fader"].cc-highlighted').count())throw Error('Hint should highlight the vocal fader');
 await page.locator('.step-callout:not(.step-callout-off)').waitFor({timeout:3000});if(!(await page.locator('.step-callout').textContent()).includes('Drag the channel 1 fader'))throw Error('Callout should name the current step');console.log('Hint adds a console callout for the current step');
 await setFader('Vocal fader','End');await setFader('Vocal fader','ArrowDown',10);await waitObjective('Send the Vocal');
 await page.getByRole('switch',{name:'Select Vocal'}).click();if(!await until(async()=>await page.locator('.coach-steps li.done').count()===1&&await page.locator('.coach-steps li.current').count()===1))throw Error('Selecting the vocal should tick step 1');console.log('Steps tick off as the learner works');await page.getByRole('switch',{name:'MAIN LR BUS'}).click();await waitObjective('Open the main speakers');
 const showMe=page.locator('.coach').getByRole('button',{name:'Show me'});
 if(await showMe.count())throw Error('Show me should stay hidden until the hint has been up a while');
 await page.locator('.coach').getByRole('button',{name:'Hint'}).click();await page.waitForTimeout(300);
 if(await showMe.count())throw Error('Show me should not appear right after the hint');
 await page.clock.fastForward(31000);await showMe.waitFor({timeout:3000});console.log('Show me appears only after the hint has been up 30 s');
 await showMe.click();
 await page.getByText('STAGE 1 COMPLETE').waitFor({timeout:8000});if(!await until(sounding))throw Error('Stage 1 should end with sound');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('first-mix:progress')||'{}'));if(!saved.levels?.['level-1']?.completedStages?.includes('singer'))throw Error('Progress not saved');
 console.log('Level 1 stage 1 completes and saves progress');
 await page.getByRole('button',{name:'Replay this stage'}).click();await page.waitForTimeout(200);
 const replayed=await page.evaluate(()=>JSON.parse(localStorage.getItem('first-mix:progress')||'{}'));if(replayed.levels?.['level-1']?.completedStages?.includes('singer'))throw Error('Replaying a stage should unmark it');console.log('Replaying a stage unmarks it in saved progress');
 await page.getByRole('button',{name:/Input level/}).click();await waitObjective('Set the Vocal input level');if(!await until(sounding))throw Error('Stage 2 should start with the vocal up');console.log('Stage 2 starts');
 // Spanish: the header switch translates the running level in place and is remembered; ?lang=es works for shared links.
 await page.getByRole('button',{name:'Español'}).click();await waitObjective('Ajusta el nivel de entrada');
 if(await page.evaluate(()=>document.documentElement.lang)!=='es'||!await page.getByRole('slider',{name:'Fader de Voz',exact:true}).count())throw Error('Spanish switch failed');
 await page.reload();await page.getByText('Pon la música para empezar.').waitFor();console.log('Language switch translates the level and is remembered');
 await page.getByRole('button',{name:'English'}).click();
 const es=await browser.newPage({locale:'en-US'});await es.goto(URL+'/?lang=es#/');await es.getByText('Del escenario.').waitFor();await es.setViewportSize({width:390,height:844});
 if(await es.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Spanish page overflow');await es.close();console.log('?lang=es link and Spanish mobile bounds passed');
 if(errors.length)throw Error(errors.join('\n'));
 // Docs page: live controls render and respond to the keyboard.
 await page.goto(URL+'/controls/');const df=page.getByRole('slider',{name:'Linear fader',exact:true});await df.focus();await df.press('Home');
 if(await df.getAttribute('aria-valuenow')!=='-60')throw Error('Docs fader not interactive');console.log('Docs page controls work');
 await page.setViewportSize({width:390,height:844});for(const h of ['/#/','/#/level/1','/#/free-play','/controls/']){await page.goto(URL+h);await page.waitForTimeout(300);if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Page overflow on '+h)}console.log('Mobile page bounds passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
