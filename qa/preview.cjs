const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
 const browser = await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
 try {
 const page = await browser.newPage({viewport:{width:1400,height:900},reducedMotion:'reduce',offline:true});
 page.on('pageerror',console.error);
 page.on('console',m=>console.log(m.text().slice(0,240)));
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 await page.evaluate(()=>document.fonts.ready);
 const shot = async (name,w,h) => {
   await page.setViewportSize({width:w,height:h});
   await page.screenshot({path:path.join(process.argv[2] || process.env.TEMP,'bouquet-'+name+'.png')});
 };
 await shot('desktop',1400,900);
 await shot('mobile',390,844);
 await page.click('#open');
 await shot('mobile2',390,844);
 await shot('desktop2',1360,768);
 await page.click('#tag');
 await shot('note',390,844);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.reload();
 await page.clock.install();
 await page.click('#envelope');
 for (const time of [370,860,1320,1850,2300,3750]) {
   await page.evaluate(ms => {
     for (const a of document.getAnimations()) {
       a.pause();
       a.currentTime=ms;
     }
   },time);
   await shot('frame'+time,390,844);
 }
 await page.clock.fastForward(3000);
 await page.click('#tag');
 await page.click('#replay');
 await page.clock.fastForward(1000);
 await page.clock.fastForward(4000);
 if (await page.isVisible('#intro') || !(await page.isVisible('#garden'))) throw Error('replay failed');
 console.log('PASS normal-motion open and automatic replay');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
