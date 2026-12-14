// Run with Node and Playwright on Windows. Chrome opens only offline file URLs.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname,'..');
  const temp = fs.mkdtempSync(path.join(tmpdir(),'Flower [test] & Love '));
  const file = 'index.html';
  const photos = path.join(temp,'photos');
  fs.cpSync(path.join(root,'source'),path.join(temp,'source'),{recursive:true});
  for (const item of ['Letter.txt','Build For You.cmd']) fs.copyFileSync(path.join(root,item),path.join(temp,item));
  const runBuild = () => {
    const out = execFileSync('cmd.exe', ['/d','/c','call "Build For You.cmd"'], {
      cwd:temp, input:'\r\n', timeout:30000, windowsHide:true, windowsVerbatimArguments:true, encoding:'utf8'
    });
    assert.match(out,/letter is ready/);
  };
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
  try {
    const page = await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', e=>errors.push(String(e)));
    page.on('console', m=>{if(m.type()==='error') errors.push(m.text().slice(0,140))});
    page.on('request', r=>{ if (!/^(data:|file:)/.test(r.url())) errors.push('Nonlocal request') });
    const load = async (dir=temp) => {
      await page.goto(pathToFileURL(path.join(dir,file)).href);
      await page.evaluate(()=>document.fonts.ready);
      assert(await page.isVisible('#envelope'));
      assert(await page.evaluate(()=>document.fonts.check('32px Love')));
    };
    const shot = async name => {
      if (process.argv[2]) await page.screenshot({path:path.join(process.argv[2],'bouquet-'+name+'.png')});
    };
    const open = async (target='#open') => {
      await page.tap(target);
      assert(await page.isVisible('#garden'));
      assert(await page.isHidden('#intro'));
    };
    const checkFit = async selector => {
      const r = await page.locator(selector).boundingBox();
      const {width,height} = page.viewportSize();
      assert(r && r.x>=-1 && r.y>=-1 && r.x+r.width<=width+1 && r.y+r.height<=height+1,
        selector+' outside '+width+'x'+height+' '+JSON.stringify(r));
    };
    const getImage = async () => page.locator('#photo').evaluate(async el=>{
      await el.decode();
      if (getComputedStyle(el).objectFit!=='contain' || !el.naturalWidth || el.hidden) throw Error('Picture failed');
      return el.src;
    });
    const slide = async () => {
      const cdp = await page.context().newCDPSession(page);
      for (const [type,x] of [['touchStart',272],['touchMove',164],['touchMove',93],['touchEnd',0]]) {
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:336}]:[]});
      }
      await cdp.detach();
    };

    runBuild();
    await load();
    await open('#envelope');
    const flowers = page.locator('.flower');
    const n = await flowers.count();
    assert(n>=8);
    await page.tap('#hint');
    assert(await page.isVisible('#drawing'));
    assert(await page.isHidden('#photo'));
    await shot('empty');
    const first = await page.textContent('#caption');
    assert.equal(first,"Oh, there's my favorite smile");
    await slide();
    await page.waitForFunction(()=>document.querySelector('#caption').textContent==='How are you this cute?');
    await page.tap('#prev');
    assert.equal(await page.textContent('#caption'),first);
    await page.tap('#back');
    await page.tap('#tag');
    const expectedNote = fs.readFileSync(path.join(temp,'Letter.txt'),'utf8')
      .split('[Final note]')[1].split('[Compliments]')[0].trim().replace(/\s*\r?\n\s*/g,' ');
    assert.equal([await page.textContent('#message'),await page.textContent('#ending')].join(' ').trim(),expectedNote);
    await page.tap('#replay');
    assert(await page.isVisible('#open'));
    console.log('PASS empty, illustrated fallback, touch swipe, captions, note, reduced-motion replay');
    const fixture = async (id,type,wide=false) => page.evaluate(([id,type,wide])=>{
      const c = document.createElement('canvas');
      c.width = wide ? 960:540;
      c.height = wide ? 540:960;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ecc4b6'; ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle = '#508675'; ctx.fillRect(10,10,c.width-20,c.height-20);
      ctx.fillStyle='white'; ctx.font='75px Georgia'; ctx.fillText('Photo '+id,55,120);
      return c.toDataURL('image/'+type,.87);
    },[id,type,wide]);
    const files = new Map();
    const addPhoto = async (name,id,type,wide=false)=>{
      const src=await fixture(id,type,wide);
      files.set(name,src);
      fs.writeFileSync(path.join(photos,name), Buffer.from(src.split(',')[1],'base64'));
    };
    await addPhoto("love 1 [#] ' ♡.JpEg",1,'jpeg');
    fs.writeFileSync(path.join(photos,'ignore.txt'),'not a picture');
    runBuild();
    await load();
    await open();
    const captions = new Set();
    for (let i=0;i<n;i++) {
      await flowers.nth(i).tap();
      assert.equal(await getImage(),Array.from(files.values())[0]);
      captions.add(await page.textContent('#caption'));
      await checkFit('#polaroid');
      if (!i) await shot('single');
      await page.tap('#back');
    }
    assert.equal(captions.size,n);
    console.log('PASS one photo, '+n+' tappable flowers with distinct compliments, full portrait shown');
    for (let i=16;i>=2;i--) {
      const [ext,type]=[['.JpG','jpeg'],['.WEBp','webp'],['.jfIF','jpeg'],['.PnG','png']][i%4];
      await addPhoto('love '+i+ext,i,type,i%2===0);
    }
    const expected = [...files.values()].slice(1).reverse();
    expected.unshift([...files.values()][0]);
    fs.appendFileSync(path.join(temp,'Letter.txt'),'\n[To]\nR & <Rose>\n[From]\nMy </script> ♡\n');
    runBuild();
    await load();
    await open();
    await page.tap('#hint');
    for (const [i,src] of expected.entries()) {
      assert((await getImage())===src, 'Wrong order for image '+i);
      await checkFit('#polaroid');
      if (i===1) await shot('wide');
      await page.tap('#next');
    }
    assert((await getImage())===expected[0]);
    await page.keyboard.press('ArrowLeft');
    assert((await getImage())===expected.at(-1));
    await page.keyboard.press('Escape');
    await page.tap('#tag');
    assert.equal(await page.textContent('#recipient'),'Dear R & <Rose>,');
    assert.equal(await page.textContent('#sender'),'With love, My </script> ♡');
    for (const [name,src] of files) assert(fs.readFileSync(path.join(photos,name)).equals(Buffer.from(src.split(',')[1],'base64')));
    console.log('PASS 16 naturally ordered images, all five extensions, wrap, keyboard and name escaping, original bytes unchanged');
    for (const [width,height] of [[320,568],[375,667],[430,932],[768,1024],[844,390],[1366,768]]) {
      await page.setViewportSize({width,height});
      await load();
      for (const id of ['#open','#envelope']) await checkFit(id);
      await open();
      for (const id of ['#bouquetLine','#tag','#hint','.arrangement']) await checkFit(id);
      await page.tap('#hint');
      await getImage();
      await checkFit('#back');
      await checkFit('#polaroid');
    }
    console.log('PASS small and large phones, tablet and landscape layouts');
    await page.setViewportSize({width:390,height:844});
    await load(root);
    await open();
    await page.tap('#hint');
    const srcs = new Set();
    const count = fs.readdirSync(path.join(root,'photos')).filter(n=>/\.(?:jpe?g|jfif|webp|png)$/i.test(n)).length;
    for (let i=0;i<count;i++) {
      srcs.add(await getImage());
      await page.tap('#next');
    }
    console.log('PASS actual letter, '+count+' pictures decoded offline, '+srcs.size+' unique');
    assert.deepEqual(errors,[]);
  } finally { await browser.close() }
})().catch(e=>{console.error(e.message.slice(0,400),e.stack.split('\n').slice(-3));process.exitCode=1});
