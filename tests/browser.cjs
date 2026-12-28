// Optional integration test. Chromium gets the single-file build and a deterministic
// frame clock. All game interaction goes through buttons and keyboard events.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const bundle = require('../build.cjs');
const {solve} = require('./routes.cjs');
const levels = require('../levels.js');

async function test() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const html=bundle();
    await page.route('https://paper.test/',route=>route.fulfill({contentType:'text/html',body:html}));
    await page.addInitScript(()=>{
      let time=0, scheduled=[];
      performance.now=()=>time;
      window.requestAnimationFrame=cb=>scheduled.push(cb);
      window.stepFrames=n=>{
        time+=n*(1000/60+1e-6);
        const current=scheduled;
        scheduled=[];
        for(const cb of current)cb(time);
      };
    });
    await page.goto('https://paper.test/');
    await page.evaluate(()=>{
      document.querySelector('[data-cmd=mute]').click();
      document.querySelector('[data-cmd=play]').click();
    });
    for (const [i,level] of levels.entries()){
      const route=solve(level,true);
      assert(route,level.name);
      const success=await page.evaluate(({i,route})=>{
        if(i>0) document.querySelector('[data-cmd=advance]').click();
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
        let last={dir:0,jump:false};
        for(let j=0;j<route.length;){
          const input=route[j];
          if(input.dir!==last.dir){
            if(last.dir)key(last.dir<0?'ArrowLeft':'ArrowRight',false);
            if(input.dir)key(input.dir<0?'ArrowLeft':'ArrowRight',true);
          }
          if(input.jump!==last.jump)key('Space',input.jump);
          last=input;
          let n=1;
          while(n<5&&route[j+n]?.dir===input.dir&&route[j+n].jump===input.jump)n++;
          window.stepFrames(n);
          j+=n;
        }
        for(const k of ['Space','ArrowLeft','ArrowRight'])key(k,false);
        for(let i=0;i<8;i++)window.stepFrames(5);
        return document.querySelector('.ready')?.innerText;
      },{i,route});
      assert(success?.includes('Stamp collected'),(i+1)+' '+level.name+' '+success);
      if((i+1)%10===0)console.log('Delivered through level '+(i+1));
    }
    await page.reload();
    await page.evaluate(()=>document.querySelector('[data-cmd=levels]').click());
    const text=await page.locator('.route footer').innerText();
    assert.match(text,/100 . 100 delivered/);
    assert.match(text,/100 . 100 stamps/);
    assert.deepEqual(errors,[]);
    console.log('Saved progress verified after reload.');
  } finally {await browser.close();}
}
test().catch(err=>{console.error(err);process.exitCode=1;});
