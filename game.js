(() => {
  'use strict';
  const view = document.querySelector('#view'), ctx = view.getContext('2d', {alpha:false});
  const ui = document.querySelector('#ui'), root = document.documentElement;
  const layer = document.createElement('canvas');
  layer.width = 480; layer.height = 270;
  const world = layer.getContext('2d', {alpha:false});
  const districts = ['Bell Square', 'Old Market', 'Glass Gardens', 'Harbour Row', 'Windmill Hill',
                     'Fairground', 'Grand Station', 'Moonlit Canal', 'Observatory', 'Sunrise Heights'];
  const key = 'paper-route.v1';
  const save = {done:[], stamps:[], next:0, music:true, effects:true, muted:false, slow:false,
                reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
  // Deliveries and stamps are additive, even when another tab finishes a level.
  function loadProgress(useNext=true, useOptions=true) {
    let data;
    try { data=JSON.parse(localStorage.getItem(key)); } catch { return; }
    if(!data)return;
    for(const prop of ['done','stamps']) if(Array.isArray(data[prop])){
      const ids=data[prop].filter(i=>Number.isInteger(i)&&Levels[i]);
      save[prop]=[...new Set([...save[prop],...ids])];
    }
    if(useNext&&Number.isInteger(data.next)&&Levels[data.next])save.next=data.next;
    if(useOptions)for(const prop of ['music','effects','slow','reduced','muted']){
      if(typeof data[prop]==='boolean')save[prop]=data[prop];
    }
  }
  loadProgress();
  let noticeTimer, storageFailed = false;
  function notice(msg) {
    const n = document.querySelector('#notice');
    n.textContent=msg;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{n.textContent=''},2500);
  }
  function persist(settingsOnly=false){
    loadProgress(settingsOnly,false);
    try {localStorage.setItem(key,JSON.stringify(save));}
    catch {if(!storageFailed) notice('Progress lasts for this session only'); storageFailed=true;}
  }
  const fmt=n=>String(n).padStart(2,'0');
  let mode='title', from='title', level=save.next, page=Math.floor(level/10);
  let state=null, delay=0, anim=0, last=performance.now(), accumulated=0;
  let touching=matchMedia('(any-pointer:coarse)').matches, hintTime=0;
  const held=new Set(), fingers=new Map(), particles=[];
  let jumpTap=false, touchInset=0;
  const controls={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump',KeyZ:'jump'};
  const gfx={
    play:'M3 1h2v1h2v1h2v1h2v1h2v1h2v4h-2v1h-2v1H9v1H7v1H5v1H3z',
    pause:'M3 2h4v12H3zM9 2h4v12H9z',
    grid:'M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z',
    x:'M2 1h2v2h2v2h4V3h2V1h2v2h2v2h-2v2h-2v2h2v2h2v2h-2v2h-2v-2h-2v-2H6v2H4v2H2v-2H0v-2h2V9h2V7H2V5H0V3h2z',
    left:'M2 7h2V5h2V3h2V1h3v3H9v2H7v4h2v2h2v3H8v-2H6v-2H4V9H2z',
    home:'M0 7h2V5h2V3h2V1h4v2h2v2h2v2h2v2h-2v6h-4v-5H6v5H2V9H0z',
    fullscreen:'M1 1h6v2H3v4H1zM9 1h6v6h-2V3H9zM1 9h2v4h4v2H1zM9 13h4V9h2v6H9z',
    shrink:'M1 5h4V1h2v6H1zM9 1h2v4h4v2H9zM1 9h6v6H5v-4H1zM9 9h6v2h-4v4H9z',
    restart:'M1 2h2v2h1V3h2V2h6v2h2v2h1v6h-2v2h-2v1H5v-2H3v-2h3v1h5v-1h1V7h-1V5H7v1H5v1h2v2H1z',
    sound:'M0 6h3V5h1V4h1V3h2v10H5v-1H4v-1H3v-1H0zM9 5h2v2h1v2h-1v2H9zM12 2h2v2h1v2h1v4h-1v2h-1v2h-2v-3h1V5h-1z',
    mute:'M0 6h3V5h1V4h1V3h2v10H5v-1H4v-1H3v-1H0zM9 5h2v2h2V5h2v2h-1v2h1v2h-2V9h-2v2H9V9h1V7H9z',
    gear:'M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5z',
    check:'M1 7h3v2h2v2h1V9h2V7h2V5h2V3h3v4h-2v2h-2v2h-2v2H8v2H5v-2H3v-2H1z',
    jump:'M7 1h2v2h2v2h2v2h2v3h-3V8h-2v7H6V8H4v2H1V7h2V5h2V3h2z'
  };
  function icon(name,cls=''){
    const mirror = name==='right';
    return `<svg aria-hidden="true" class="${cls}" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" ${mirror?'transform="translate(16,0) scale(-1,1)"':''} d="${gfx[mirror?'left':name]}"/></svg>`;
  }
  function stamp(faded=false,d=Math.floor(level/10)){
    return `<canvas aria-hidden="true" data-district="${d}" class="token${faded?' empty':''}" width="15" height="14"></canvas>`;
  }
  const btn=(cmd,label,symbol='',cls='')=>`<button class="pixel ${cls}" data-cmd="${cmd}">${symbol?icon(symbol):''}${label}</button>`;
  const tool=(cmd,label,symbol,cls='')=>`<button class="pixel icon ${cls}" data-cmd="${cmd}" aria-label="${label}" title="${label}">${icon(symbol)}</button>`;
  const close=()=>tool('back','Back','x','close');
  const dialog=(html,cls='')=>`<div class="veil"><section class="panel ${cls}" role="dialog" aria-modal="true" aria-labelledby="heading">${html}</section></div>`;
  const wide=(cmd,name,symbol,primary=false)=>btn(cmd,name,symbol,'wide'+(primary?' primary':''));
  const textBtn=(cmd,name)=>`<button class="text" data-cmd="${cmd}">${name}</button>`;
  function resize(){
    // The playfield always shows all forty tiles. Menus scale independently in portrait.
    const w=innerWidth,h=innerHeight;
    touchInset=mode==='game'&&touching&&w/h>=1.2?Math.max(24,Math.ceil(46*270/Math.max(140,h-46)-18)):0;
    root.style.setProperty('--inset',touchInset/2+'rem');
    const scale=mode==='game'?Math.min(w/480,h/(270+touchInset)):Math.min(w/310,h/270,Math.max(w/480,h/475));
    root.style.fontSize=scale+'px';
    view.width=Math.round(w/scale);
    view.height=Math.round(h/scale);
    ctx.imageSmoothingEnabled=false;
    world.imageSmoothingEnabled=false;
    paint();
  }
  function renderUI(){
    let html='';
    const name=Levels[level].name;
    if(mode==='title'){
      const muted=save.muted||(!save.effects&&!save.music);
      const resume=save.done.length>0||save.next!==0;
      html=`<div class="bar"><button class="badge" data-cmd="book" title="Stamp Book" aria-label="Stamp Book, ${save.stamps.length} of 100 stamps">${stamp(false,0)} ${save.stamps.length} <span>/</span> 100</button>
        <div class="tools">${tool('mute',muted?'Unmute':'Mute',muted?'mute':'sound')}${tool('options','Settings','gear')}
        ${document.fullscreenEnabled?tool('full',document.fullscreenElement?'Exit fullscreen':'Fullscreen',document.fullscreenElement?'shrink':'fullscreen'):''}</div></div>
        <h1 id="brand" aria-label="Paper Route"><canvas aria-hidden="true" width="366" height="104"></canvas></h1>
        <div class="start">${btn('play',resume?'CONTINUE':'PLAY','play','primary play'+(resume?' resume':''))}${btn('levels','Level Select','grid','pick')}</div>`;
    }
    if(mode==='game'){
      const hint=level===0?(touching?'Hold Jump to glide to the mailbox':'Reach the red mailbox'):(state.level.hint || '');
      html=`<div class="hud"><div class="bar">
        <div class="badge"><small>${fmt(level+1)}</small>${name}${stamp(!save.stamps.includes(level)&&!state.stamp)}</div>
        <div class="tools">${tool('retry','Restart (R)','restart')}${tool('pause','Pause (Esc)','pause')}</div></div>
        ${hint&&hintTime>0?`<div class="hint">${hint}</div>`:''}
        ${level===0&&!touching&&hintTime>0?'<div class="keys"><kbd>←</kbd><kbd>→</kbd> Move &nbsp; <kbd>SPACE</kbd> Jump &nbsp;·&nbsp; Hold to glide</div>':''}</div>
        ${touching?`<div class="touch"><button class="pixel" data-input="left" aria-label="Move left">${icon('left')}</button>
        <button class="pixel" data-input="right" aria-label="Move right">${icon('right')}</button>
        <button class="pixel primary" data-input="jump" aria-label="Jump">${icon('jump')} Jump</button></div>`:''}`;
    }
    if(mode==='book'){
      html=dialog(`${close()}<h2 id="heading">Stamp Book</h2>
        <div class="bookGrid">${districts.map((name,d)=>{
          const count=save.stamps.filter(i=>Math.floor(i/10)===d).length;
          return `<button class="district" data-cmd="district-${d}" aria-label="${name}, ${count} stamps">
            ${stamp(count===0,d)}<div>${name}<div class="track">${Array.from({length:10},(_,i)=>`<i class="${save.stamps.includes(10*d+i)?'filled':''}"></i>`).join('')}</div></div>
            <small>${count}/10</small></button>`;
        }).join('')}</div>
        <p class="caption">${save.stamps.length===100?'Complete collection!':'Pick a district to replay its levels.'}</p>`, 'book');
    }
    if(mode==='levels'){
      const start=page*10;
      html=dialog(`${close()}<h2 id="heading">Level Select</h2>
        <div class="strip">${tool('prev','Previous district','left')}<div><small>District ${fmt(page+1)} / 10</small><strong>${districts[page]}</strong></div>${tool('next','Next district','right')}</div>
        <div class="grid">${Levels.slice(start,start+10).map((l,i)=>{
          const id=i+start, win=save.done.includes(id), collected=save.stamps.includes(id);
          return `<button class="pixel ${win?'done':id===save.next?'active':''}" title="${l.name}" aria-label="${id+1}. ${l.name}${win?', delivered':''}${collected?', stamp collected':''}" data-cmd="level-${id}">${fmt(id+1)}${win?icon('check','complete'):''}${collected?stamp(false,page):''}</button>`;
        }).join('')}</div><footer><div class="row">${icon('check')} ${save.done.length} / 100 delivered</div><div class="row">${stamp(false,page)} ${save.stamps.length} / 100 stamps</div></footer>`,'route');
    }
    if(mode==='pause'){
      html=dialog(`<p class="over">${districts[Math.floor(level/10)]}</p><h2 id="heading">Paused</h2><p class="name">${fmt(level+1)} · ${name}</p>
        ${wide('resume','Resume','play',true)}${wide('retry','Restart','restart')}${wide('levels','Level Select','grid')}${wide('options','Settings','gear')}${textBtn('home','Main Menu')}`,'pause');
    }
    if(mode==='options'){
      const setting=(k,label)=>{
        const on=save[k]&&(!(k==='music'||k==='effects')||!save.muted);
        return `<button class="settingsLine" data-cmd="set-${k}" aria-pressed="${on}">${label}<em data-on="${on}">${on?'On':'Off'}</em></button>`;
      };
      html=dialog(`${close()}<h2 id="heading">Settings</h2>
        ${setting('music','Music')}${setting('effects','Sound effects')}${setting('slow','Slow mode · 75%')}${setting('reduced','Reduce motion')}
        <div class="help"><b>Move</b> &nbsp; A / D or ← / → &nbsp; &nbsp; <b>Jump</b> &nbsp; Space or ↑<br>Hold jump to glide. Release to fold.<br>R restarts &nbsp; · &nbsp; Esc pauses</div>${wide('back','Done','check',true)}`);
    }
    if(mode==='win'){
      const all=save.done.length===100, end=level===99;
      html=dialog(`<p class="over">${fmt(level+1)} · ${name}</p>
        <h2 id="heading">${all?'All 100 delivered!':end?'Final delivery!':'Delivered!'}</h2>
        <div class="row ready">${stamp(!state.stamp)}${state.stamp?'Stamp collected!':save.stamps.includes(level)?'Stamp already saved':'Stamp missed'} &nbsp; · &nbsp; ${save.stamps.length} / 100</div>
        ${btn(all||end?'levels':'advance',all||end?'Level Select':'Next Level',all||end?'grid':'play','wide primary go')}
        <div class="pair">${btn('retry','Replay','restart')}${btn(all||end?'home':'levels',all||end?'Menu':'Levels',all||end?'home':'grid')}</div>
        ${all||end?'':textBtn('home','Main Menu')}`);
    }
    ui.innerHTML=html;
    for(const cv of ui.querySelectorAll('.token'))Art.stampIcon(cv);
    if(mode==='title')Art.logo(ui.querySelector('#brand canvas'));
  }

  function clearControls(preserveKeys=false){
    if(!preserveKeys)held.clear();
    fingers.clear(); jumpTap=false;
    ui.querySelectorAll('.pressed').forEach(btn=>btn.classList.remove('pressed'));
  }
  function screen(next,district){
    if(next==='levels'||next==='options'){
      from=mode==='book'?'book':mode==='win'?'win':mode==='pause'?'pause':'title';
      page=district??Math.floor(level/10);
    }
    if(next==='title'){state=null;particles.length=0;level=save.next;}
    mode=next;
    clearControls(state&&!state.won&&!state.dead);
    accumulated=0;
    renderUI();resize();
    AudioPost.scene(mode==='game'?'game':mode==='win'?'win':state?'pause':'title',Math.floor(level/10));
  }
  function start(id){
    if(!Levels[id])return;
    level=id;
    save.next=id; persist();
    reset();
    screen('game');
    AudioPost.play('start');
  }
  function reset(){
    state=Physics.create(Levels[level]);
    particles.length=0;
    hintTime=level===0?9:5;
    delay=0;
    clearControls();
  }
  function sound(){AudioPost.configure(save.music&&!save.muted,save.effects&&!save.muted);}
  function act(cmd){
    if(!cmd)return;
    AudioPost.unlock();
    if(cmd.startsWith('district-')){
      screen('levels',Number(cmd.slice(9)));AudioPost.play('select');return;
    }
    if(cmd.startsWith('level-'))return start(Number(cmd.slice(6)));
    if(cmd.startsWith('set-')){
      const name=cmd.slice(4);
      if(save.muted&&(name==='music'||name==='effects')){
        save.muted=save.effects=save.music=false;
      }
      save[name]=!save[name];sound();persist(true);renderUI();
      ui.querySelector('[data-cmd="'+cmd+'"]').focus({preventScroll:true});
      AudioPost.play('select');
      return;
    }
    switch(cmd){
      case 'play':return start(save.next);
      case 'retry':return start(level);
      case 'advance':return start(level+1);
      case 'home':screen('title');break;
      case 'pause':if(mode==='game'&&!state.won)screen('pause');break;
      case 'resume':screen('game');break;
      case 'back':screen(mode==='pause'?'game':mode==='win'||mode==='book'?'title':from);break;
      case 'book':case 'options':case 'levels':screen(cmd);break;
      case 'prev':case 'next':
        page=(10+page+(cmd==='next'?1:-1))%10;renderUI();break;
      case 'mute':
        if(!save.music&&!save.effects){
          save.music=save.effects=true;save.muted=false;
        }else save.muted=!save.muted;
        sound();persist(true);renderUI();break;
      case 'full':
        (document.fullscreenElement?document.exitFullscreen():root.requestFullscreen()).catch(()=>notice('Fullscreen unavailable'));
        break;
    }
    AudioPost.play(cmd==='back'?'back':'select');
  }
  function burst(x,y,count,palette,force=1) {
    if(save.reduced)return;
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2, r=(.2+Math.random())*force;
      particles.push({x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r-force*.75,
        n:12+Math.random()*17,tint:palette[i%palette.length],spark:i%5===0});
    }
  }
  const sparks=['#fffbed','#ffcb32','#ff6c29','#fff675'],puffs=['#f3f6ff','#d1e0ff'];
  function step(){
    for(let j=particles.length-1;j>=0;j--){
      const p=particles[j];p.x+=p.vx;p.y+=p.vy;p.vy+=.055;
      if(--p.n<0)particles.splice(j,1);
    }
    if(delay>0){
      if(--delay===0){
        if(state.won)screen('win');
        else {reset();renderUI();}
      }
      return;
    }
    const buttons = new Set([...held].map(k=>controls[k]));
    for (const b of fingers.values())buttons.add(b);
    const dir=Number(buttons.has('right'))-Number(buttons.has('left'));
    const gliding=state.gliding;
    Physics.step(state,{dir,jump:jumpTap||buttons.has('jump')});
    jumpTap=false;
    if(hintTime>0&&(state.tick>150||dir||!state.grounded)){
      hintTime-=1/60;
      if(hintTime<=0)ui.querySelectorAll('.keys,.hint').forEach(node=>node.remove());
    }
    const x=state.x*12,y=state.y*12;
    if(state.gliding&&state.tick%4===0)burst(x-10*state.facing,y-6,1,puffs,.25);
    if(gliding&&!state.gliding&&!state.grounded&&!state.dead)AudioPost.play('fold');
    for(const event of state.events){
      if(event!=='win')AudioPost.play(event);
      switch(event){
        case 'stamp':
          burst(x,y-8,19,sparks,1.5);
          ui.querySelector('.hud .token')?.classList.remove('empty'); break;
        case 'die':
          delay=24;clearControls();burst(x,Math.min(y,264),16,puffs,2);break;
        case 'win':{
          burst(x,y-12,45,[...sparks,'#ff4461','#6bffff'],2.6);
          delay=save.reduced?9:32;
          if(!save.done.includes(level))save.done.push(level);
          if(state.stamp&&!save.stamps.includes(level))save.stamps.push(level);
          const missing=Levels.findIndex((_,i)=>!save.done.includes(i));
          save.next=level<99?level+1:Math.max(missing,0);
          persist();
          AudioPost.play(level===99||missing===-1?'finish':'win');
          clearControls();
          break;
        }
        case 'spring':burst(x,y,10,sparks,1);break;
        case 'break':burst(x,y,8,['#ffe3fa','#fa99ca'],.8);break;
        case 'glide':burst(x,y-6,4,puffs,.7);break;
        case 'jump':case 'land':burst(x,y,4,puffs,.6);break;
      }
    }
  }
  function paint(){
    const w=view.width,h=view.height;
    const t=save.reduced?0:anim;
    if(!state) {
      const district=mode==='levels'?page:0;
      Scenery.draw(world,district,t,true);
      const sh=Math.min(h,Math.round(w*1.48)),sw=Math.max(w,Math.round(sh*1.22));
      if(h>sh)ctx.drawImage(layer,0,0,480,1,0,0,w,h-sh);
      ctx.drawImage(layer,Math.round((w-sw)/2),h-sh,sw,sh);
      if(mode!=='levels')Art.title(ctx,w,h,t);
    }else{
      const d=Math.floor(level/10);
      Scenery.draw(world,d,t);
      Art.scene(world,state,d,t,save.stamps.includes(level));
      for(const p of particles){
        if(p.spark)Art.sparkle(world,p.x,p.y,p.n>9?2:1,p.tint);
        else{world.fillStyle=p.tint;world.fillRect(Math.round(p.x),Math.round(p.y),p.n>10?2:1,2);}
      }
      const zoom=Math.min(w/480,(h-touchInset)/270),fw=Math.round(480*zoom),fh=Math.round(270*zoom);
      const left=Math.floor((w-fw)/2), top=Math.floor((h-fh-touchInset)/2);
      ctx.fillStyle='#1b2545';ctx.fillRect(0,0,w,h);
      if(h>fh+10||w>fw+10){
        ctx.fillStyle='#202c4e';
        for(let i=0;i<w+h;i+=19)for(let j=0;j<h;j+=3)ctx.fillRect(i-j,j,7,3);
        ctx.fillStyle='#0e1733';ctx.fillRect(left-3,top-3,fw+6,fh+6);
      }
      ctx.drawImage(layer,left,top,fw,fh);
    }
  }
  function loop(now){
    const dt=Math.max(0,Math.min((now-last)/1000,.1));last=now;
    if(!state||mode==='game')anim+=dt;
    if(mode==='game'){
      accumulated+=dt*60*(save.slow?.75:1);
      while(accumulated>=1&&mode==='game'){
        accumulated--;step();
      }
    }
    if(!state||mode==='game')paint();
    requestAnimationFrame(loop);
  }
  ui.addEventListener('click',e=>{
    const target=e.target.closest('[data-cmd]');
    if(target)act(target.dataset.cmd);
  });
  ui.addEventListener('pointerdown',e=>{
    AudioPost.unlock();
    const btn=e.target.closest('[data-input]');
    if(!btn||mode!=='game')return;
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,btn.dataset.input);
    if(btn.dataset.input==='jump')jumpTap=true;
    btn.classList.add('pressed');
  });
  function release(e){
    const input=fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if(input&&![...fingers.values()].includes(input)){
      ui.querySelector('[data-input="'+input+'"]')?.classList.remove('pressed');
    }
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(ev,release);
  window.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'&&!touching){
      touching=true;
      if(mode==='game'&&!e.target.closest('button')){renderUI();resize();}
    }
  },true);
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(!e.repeat)AudioPost.unlock();
    if(mode==='game'&&controls[k]){
      e.preventDefault();
      if(!e.repeat&&controls[k]==='jump')jumpTap=true;
      if(!e.repeat)held.add(k);
      return;
    }
    if(e.repeat)return;
    if(k==='Escape'||k==='KeyP'){
      if(mode==='game')act('pause');
      else if(mode!=='title')act('back');
      return;
    }
    if(k==='KeyR'&&['game','pause','win'].includes(mode))return act('retry');
    if(mode==='levels'&&(k==='ArrowLeft'||k==='ArrowRight'))return act(k==='ArrowLeft'?'prev':'next');
    if(['Enter','Space'].includes(k)&&!e.target.closest?.('button')){
      e.preventDefault();
      if(mode==='title')act('play');
      else if(mode==='win')act(level===99||save.done.length===100?'levels':'advance');
      else if(mode==='pause')act('resume');
    }
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  function autoPause(){
    clearControls();
    if(mode==='game'&&!state.won)screen('pause');
  }
  window.addEventListener('blur',autoPause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
  document.addEventListener('fullscreenchange',()=>{if(mode==='title')renderUI();resize()});
  window.addEventListener('storage',ev=>{
    if(ev.key!==key)return;
    loadProgress();sound();
    if(mode==='title')level=save.next;
    if(mode==='title'||mode==='levels'||mode==='options'||mode==='book')renderUI();
  });
  window.addEventListener('resize',resize);
  window.addEventListener('contextmenu',e=>e.preventDefault());
  sound();screen('title');requestAnimationFrame(loop);
})();
