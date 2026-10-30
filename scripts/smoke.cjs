const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:5173');await page.getByRole('button',{name:'Start training'}).click();await page.getByRole('button',{name:'Stop'}).waitFor();await page.waitForTimeout(1500);
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('meter')).length===6 && Array.from(document.querySelectorAll('meter')).every(m=>m.value>0),null,{timeout:10000});console.log('All channel and stereo output meters active');
 for(const name of ['Vocal','Guitar','Bass','Drums'])await page.getByLabel(name+' fader',{exact:true}).fill('-60');
 await page.waitForTimeout(500);let meters=await page.locator('meter').evaluateAll(ms=>ms.map(m=>m.value));if(meters.slice(-2).some(v=>v>0.000001)||!meters.slice(0,4).some(v=>v>0))throw Error('Channel routing failed');console.log('Channel faders silence output while input remains active');
 await page.getByLabel('Guitar fader',{exact:true}).fill('0');await page.getByLabel('Master fader',{exact:true}).fill('-60');await page.waitForTimeout(500);meters=await page.locator('meter').evaluateAll(ms=>ms.map(m=>m.value));if(meters.slice(-2).some(v=>v>0.000001))throw Error('Master not silent');console.log('Master silence passed');
 await page.getByRole('button',{name:'Stop'}).click();await page.getByRole('button',{name:'Start training'}).click();await page.getByRole('button',{name:'Stop'}).waitFor();console.log('Restart passed');if(errors.length)throw Error(errors.join('\n'));
 await page.screenshot({path:'/tmp/first-mix.png',fullPage:true});await page.setViewportSize({width:390,height:844});if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Page overflow');console.log('Mobile page bounds passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
