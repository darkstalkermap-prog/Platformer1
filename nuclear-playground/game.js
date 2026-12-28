(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {World,step,limit}=Sandbox;
  const view=$('city'),c=view.getContext('2d',{alpha:false});
  const sets=[
    [['nuke','Nuke','detonate'],['meteor','Meteor','drop a meteor'],['storm','Lightning','strike'],
      ['twister','Tornado','start a tornado'],['quake','Quake','shake the ground'],['ufo','UFO','abduct']],
    [['tower','Tower','place a tower'],['block','Shops','place shops'],['house','House','place a house'],
      ['plant','Factory','place a factory'],['car','Car','add traffic'],['erase','Bulldoze','clear a lot']]
  ];
  const sizes={tower:[48,114,216],block:[42,60,114],house:[36,36,36],plant:[72,84,84]};
  const speeds=[1,.5,.25,2];
  const key='nuclear-playground.v1';
  const opts={map:0,designs:{},mute:false,steady:matchMedia('(prefers-reduced-motion: reduce)').matches};
  let storage=true;
  function readOptions(){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(!data)return;
      if(Number.isInteger(data.map)&&City.maps[data.map])opts.map=data.map;
      opts.mute=!!data.mute;opts.steady=!!data.steady;
      City.maps.forEach((_,map)=>{
        const lots=data.designs?.[map];
        if(Array.isArray(lots)&&lots.length<=24&&lots.every(l=>{
          const s=sizes[l.kind];
          return s&&l.w===s[0]&&l.h>=s[1]&&l.h<=s[2]&&l.h%6===0&&
            Number.isInteger(l.x)&&l.x>=0&&l.x+l.w<=768&&Number.isInteger(l.seed);
        }))opts.designs[map]=lots;
      });
    }catch{storage=false}
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(opts))}catch{storage=false}}
  readOptions();
  const design=i=>opts.designs[i]||City.layout(i);
  let map=opts.map,mode=0,picks=[0,0],speed=0,paused=false,tip=true;
  let world=new World(map,design(map)),record=null,live=null,stopTime=0;
  let focusX=340,point=null,drag=null,notice='',noticeUntil=0,keyboard=false;
  let dialog=null,dirty=true;
  const current=()=>sets[mode][picks[mode]];
  function tell(message,ms=1250){
    notice=message;noticeUntil=performance.now()+ms;dirty=true;
  }
  function icon(id,name){$(id).querySelector('use').setAttribute('href','#'+name)}
  function updatePause(){
    icon('pauseGame',paused?'play':'pause');
    const label=paused?'Resume':'Pause';
    $('pauseGame').setAttribute('aria-label',label);
    $('pauseGame').title=label+' (Space)';
    dirty=true;
  }
  function updateSound(){
    icon('audio',opts.mute?'silent':'sound');
    $('audio').setAttribute('aria-pressed',String(!opts.mute));
  }
  function updateReplay(){
    $('replay').disabled=!record;
    $('replay').classList.toggle('active',!!live);
    $('replay').querySelector('span').textContent=live?'Return':'Replay';
    icon('replay',live?'close':'replayIcon');
  }
  function stopReplay(){
    if(!live)return;
    world=live;live=null;paused=false;updatePause();updateReplay();dirty=true;
  }
  function replay(){
    if(live){stopReplay();return}
    if(!record)return;
    live=world;world=record.before.copy();
    stopTime=world.time+limit(live.time-world.time,6.6,12);
    world.act(...record.action);Foley.play(record.action[0]);
    notice='';paused=false;updatePause();updateReplay();
  }
  function reset(){
    live=null;record=null;paused=false;point=null;drag=null;
    world=new World(map,design(map));
    $('mapName').textContent=City.maps[map];
    tip=true;notice='';updatePause();updateReplay();dirty=true;
  }
  function buttons(){
    $('tools').replaceChildren();
    sets[mode].forEach(([kind,label,verb],n)=>{
      const button=document.createElement('button'),number=document.createElement('kbd');
      button.className='tool metal';button.title=label+' ('+(n+1)+')';
      button.setAttribute('aria-label',label);
      number.setAttribute('aria-hidden','true');number.textContent=n+1;
      button.append(number,Tools.icon(kind),document.createTextNode(label));
      button.onclick=()=>choose(n);
      $('tools').append(button);
    });
    $('build').setAttribute('aria-pressed',String(mode===1));
    $('destroy').setAttribute('aria-pressed',String(mode===0));
    choose(picks[mode]);
  }
  function choose(n){
    stopReplay();picks[mode]=n;
    [...$('tools').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
    tip=true;dirty=true;notice='';
  }
  function setMode(m){
    mode=m;buttons();
  }
  function findLot(x){return design(map).find(l=>x>=l.x&&x<l.x+l.w)}
  function placement(kind,x,y){
    if(kind==='erase')return null;
    if(kind==='car')return {kind,x};
    const [w,min,max]=sizes[kind],h=limit(Math.round((City.street-y)/6)*6,min,max);
    const pos=x<(City.west+City.east)/2?
      limit(x-w/2,0,City.west-w):limit(x-w/2,City.east,768-w);
    return {kind,x:pos,w,h,seed:(pos*23+map*47+picks[1]*79)%997};
  }
  function edit(kind,x,y){
    const spec=placement(kind,x,y);
    if(kind==='car'){
      world.place(spec);Foley.play('place');return;
    }
    if(!spec&&!findLot(x)){tell('Select a building to bulldoze');return}
    const lots=design(map).filter(l=>spec?l.x+l.w<=spec.x||l.x>=spec.x+spec.w:x<l.x||x>=l.x+l.w);
    if(spec)lots.push(spec);
    opts.designs[map]=lots;save();world.place(spec,x);
    if(!storage)tell('Layout kept for this session');
    Foley.play('place');
  }
  function use(at){
    if(dialog)return;
    stopReplay();
    const {x,y}=at,kind=current()[0];
    tip=false;dirty=true;notice='';
    if(mode)edit(kind,x,y);
    else{
      const action=[kind,x,y];
      record={before:world.copy(),action};
      world.act(...action);updateReplay();
      if(paused)tell('Queued · Resume to play');
      else Foley.play(kind);
    }
  }
  function openDialog(id){
    dialog=$(id);point=null;drag=null;dirty=true;
    if(id==='places'){
      const list=$('mapList');list.replaceChildren();
      City.maps.forEach((name,i)=>{
        const button=document.createElement('button');
        button.className='metal';
        button.setAttribute('aria-current',String(i===map));
        button.append(Renderer.thumbnail(new World(i,design(i))),document.createTextNode(name));
        button.onclick=()=>{
          map=i;opts.map=i;save();focusX=map===2?450:340;
          dialog.close();reset();resize();
        };
        list.append(button);
      });
      $('restore').disabled=!opts.designs[map];
      $('places').querySelector('p').textContent=storage?
        'Each city remembers your edits on this device. Reset repairs the damage.':
        'Storage is unavailable. Edits last until you close or reload this page.';
    }
    dialog.showModal();
  }
  for(const el of document.querySelectorAll('dialog')){
    el.querySelector('.close').onclick=()=>el.close();
    el.onclose=()=>{dialog=null;dirty=true};
    el.onclick=e=>{if(e.target===el){
      const b=el.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close();
    }};
  }
  $('restore').onclick=()=>{
    delete opts.designs[map];save();dialog.close();reset();
  };
  $('map').onclick=()=>openDialog('places');
  $('help').onclick=()=>openDialog('guide');
  $('steady').checked=opts.steady;
  $('steady').onchange=e=>{opts.steady=e.target.checked;save();dirty=true};
  $('destroy').onclick=()=>setMode(0);
  $('build').onclick=()=>setMode(1);
  $('resetGame').onclick=reset;
  $('replay').onclick=replay;
  $('pauseGame').onclick=()=>{
    paused=!paused;notice='';
    if(!paused)for(const e of world.events)if(!e.tick)Foley.play(e.kind);
    updatePause();
  };
  $('rate').onclick=()=>{
    speed=(speed+1)%speeds.length;dirty=true;
    $('rate').querySelector('span').textContent=speeds[speed]+'×';
  };
  $('audio').onclick=()=>{
    opts.mute=!opts.mute;Foley.mute(opts.mute);save();updateSound();
    if(!opts.mute)Foley.play('switch');
  };
  $('fullscreen').hidden=!document.fullscreenEnabled;
  $('fullscreen').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{tell('Fullscreen is unavailable here')}
  };
  document.onfullscreenchange=()=>icon('fullscreen',document.fullscreenElement?'reduce':'expand');
  document.addEventListener('pointerdown',()=>Foley.unlock(),true);
  document.addEventListener('click',e=>{
    if(e.target.closest('button')&&!e.target.closest('#audio,#replay'))Foley.play('switch');
  },true);
  // On tall screens pan the camera horizontally instead of shrinking the city.
  function pan(){
    c.leftX=Math.round(limit(focusX-view.width/2,0,768-view.width));
    if(view.width<768)focusX=c.leftX+view.width/2;
    dirty=true;
  }
  function resize(){
    const b=view.getBoundingClientRect(),ratio=b.width/Math.max(1,b.height);
    view.height=limit(Math.round(768/ratio),285,596);
    view.width=view.height===596?limit(Math.round(ratio*view.height),265,768):768;
    c.imageSmoothingEnabled=false;
    c.topY=384-view.height;
    point=null;pan();
  }
  function position(e){
    const b=view.getBoundingClientRect();
    return {x:limit(c.leftX+Math.floor((e.clientX-b.left)*view.width/b.width),0,767),
      y:c.topY+Math.floor((e.clientY-b.top)*view.height/b.height)};
  }
  view.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    e.preventDefault();view.classList.add('pointing');view.focus({preventScroll:true});
    keyboard=false;view.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,start:focusX,id:e.pointerId,panning:false};
    point=position(e);dirty=true;
  };
  view.onpointermove=e=>{
    if(drag&&drag.id!==e.pointerId)return;
    keyboard=false;
    if(view.width<768&&drag&&(drag.panning||Math.abs(e.clientX-drag.x)>9)){
      drag.panning=true;
      focusX=drag.start-(e.clientX-drag.x)*view.width/view.clientWidth;pan();point=null;
    }else point=position(e);
    dirty=true;
  };
  view.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.panning&&e.clientX>=0&&e.clientX<innerWidth){
      const at=position(e);
      if(at.y>=c.topY&&at.y<384)use(at);
    }
    drag=null;if(e.pointerType!=='mouse')point=null;dirty=true;
  };
  view.onpointercancel=()=>{drag=point=null;dirty=true};
  view.onpointerleave=()=>{if(!drag&&!keyboard){point=null;dirty=true}};
  new ResizeObserver(resize).observe($('game'));
  const shortcuts={KeyB:'build',KeyD:'destroy',KeyS:'audio',KeyF:'fullscreen',KeyM:'map',
    Space:'pauseGame',KeyT:'rate',KeyR:'resetGame',KeyV:'replay',Slash:'help'};
  window.addEventListener('keydown',e=>{
    view.classList.remove('pointing');
    if(dialog||e.ctrlKey||e.metaKey||e.altKey)return;
    const code=e.code;
    if(code==='Enter'&&document.activeElement.tagName==='BUTTON')return;
    if(code.startsWith('Arrow')||code==='Enter'){
      e.preventDefault();Foley.unlock();keyboard=true;
      if(!point)point={x:Math.floor(c.leftX+view.width*.47),y:262};
      view.focus({preventScroll:true});
      const jump=e.shiftKey?25:7;
      const dx=Number(code==='ArrowRight')-Number(code==='ArrowLeft');
      const dy=Number(code==='ArrowDown')-Number(code==='ArrowUp');
      point.x=limit(point.x+dx*jump,0,767);point.y=limit(point.y+dy*jump,c.topY+4,378);
      if(view.width<768&&(point.x<c.leftX+14||point.x>c.leftX+view.width-14)){
        focusX+=dx*jump;pan();
      }
      if(code==='Enter'&&!e.repeat)use(point);
      dirty=true;return;
    }
    if(code==='Escape'){stopReplay();return}
    const number=Number(e.key);
    if(shortcuts[code]||(number>=1&&number<=6)){
      e.preventDefault();if(e.repeat)return;Foley.unlock();
      if(shortcuts[code])$(shortcuts[code]).click();else choose(number-1);
    }
  });
  function text(id,value){
    if($(id).textContent!==value)$(id).textContent=value;
  }
  function render(now){
    c.setTransform(1,0,0,1,-c.leftX,-c.topY);
    Renderer.scene(c,world,opts.steady);
    const aiming=point&&!dialog;
    if(aiming&&mode)Renderer.blueprint(c,map,placement(current()[0],point.x,point.y),point.x,findLot(point.x));
    $('aim').hidden=!aiming;
    if(aiming){
      $('aim').style.left=(point.x-c.leftX)*100/view.width+'%';
      $('aim').style.top=(point.y-c.topY)*100/view.height+'%';
    }
    text('percent',world.percent+'%');
    text('cost','$'+world.cost.toLocaleString('en-US'));
    $('fill').style.width=world.percent+'%';
    const status=(now<noticeUntil&&notice)||(paused?'Paused':live?'Replaying':world.percent===100?'City flattened!':'');
    $('status').hidden=!status;text('status',status);
    $('hint').hidden=!tip||!!status;
    if(tip){
      const touch=matchMedia('(pointer: coarse)').matches;
      const message=(touch?'Tap':'Click')+' to '+current()[2]+(view.width<768?' · Drag to pan':'');
      if($('hint').lastElementChild.textContent!==message)$('hint').lastElementChild.textContent=message;
    }
    dirty=false;
  }
  let last=performance.now(),remainder=0;
  function frame(now){
    const elapsed=Math.max(0,Math.min((now-last)/1000,.1));last=now;
    if(!paused&&!dialog){
      remainder+=elapsed*speeds[speed];
      while(remainder+1e-9>=step){
        remainder-=step;world.update();dirty=true;
        if(live&&world.time>=stopTime)stopReplay();
      }
    }
    if(dirty||notice)render(now);
    if(now>=noticeUntil)notice='';
    requestAnimationFrame(frame);
  }
  if(opts.mute)Foley.mute(true);
  updateSound();buttons();reset();resize();render(last);requestAnimationFrame(frame);
})();
