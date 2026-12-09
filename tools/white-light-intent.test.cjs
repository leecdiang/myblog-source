'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
function runCases(source, equal) {
  function env({home=true, bottom=true, about=false, entry=false, restored=false, referrer='https://site.test/', navigationType='navigate'}={}) {
    let now=0, clicks=0, backs=0, next=0;
    const timers=new Map(), win=new Map(), doc=new Map();
    const root={dataset:{},hasAttribute:()=>false,setAttribute(){},removeAttribute(){}};
    const body={nodeType:1,parentElement:root,closest:()=>null,classList:{contains:name=>about && name==='studio-about'}};
    const scroller={scrollHeight:1600,clientHeight:800,scrollTop:about?(bottom?0:200):(bottom?800:200)};
    const target={nodeType:1,parentElement:body,closest:()=>null};
    const document={querySelector:()=>home?{click:()=>{clicks++;}}:null,documentElement:root,body,scrollingElement:scroller,hidden:false,referrer,addEventListener:(k,f)=>doc.set(k,f)};
    const pending=new Map(entry?[['studio-edge-about',String(Date.now())]]:[]);
    const history={state:restored?{studioEdgeAbout:true}:null,replaceState(state){this.state=state;},back(){backs++;}};
    const sessionStorage={getItem:key=>pending.get(key)??null,removeItem:key=>pending.delete(key)};
    const window={visualViewport:{scale:1},location:{origin:'https://site.test',hash:''},history,sessionStorage,addEventListener:(k,f)=>win.set(k,f)};
    const setTimeout=(f,delay)=>{const id=++next;timers.set(id,{at:now+delay,f});return id;};
    const clearTimeout=id=>timers.delete(id);
    new Function('document','window','performance','setTimeout','clearTimeout','getComputedStyle','innerWidth','innerHeight',source)(document,window,{now:()=>now,getEntriesByType:()=>[{type:navigationType}]},setTimeout,clearTimeout,el=>el.style||{overflowX:'visible',overflowY:'visible'},390,800);
    function tick(ms){const end=now+ms;while(true){const job=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!job||job[1].at>end)break;now=job[1].at;timers.delete(job[0]);job[1].f();}now=end;}
    function event(kind,props={},isDoc=false){(isDoc?doc:win).get(kind)?.({target,isTrusted:true,deltaY:0,deltaX:0,deltaMode:0,touches:[],changedTouches:[],...props});}
    function wheel(y,props={}){event('wheel',{deltaY:y,...props});}
    function strong(){wheel(90);tick(45);wheel(100);tick(260);}
    function swipe(x=190,dy=150,after=260){const start={identifier:1,clientX:x,clientY:500};const end={...start,clientY:500-dy};event('touchstart',{touches:[start]});tick(100);event('touchmove',{touches:[end]});event('touchend',{changedTouches:[end]});tick(after);}
    return {tick,event,wheel,strong,swipe,scroller,document,window,body,clicks:()=>clicks,backs:()=>backs,win};
  }
  function upward(e){e.wheel(-65);e.tick(50);e.wheel(-70);e.tick(260);}
  const cases=[
    ['direct About keeps ordinary scrolling',()=>{const e=env({home:false,about:true});equal(e.win.size,0);}],
    ['unrelated referrer cannot claim gesture entry',()=>{const e=env({home:false,about:true,entry:true,referrer:'https://site.test/archives/'});equal(e.win.size,0);}],
    ['gesture entry is consumed and marked on this history item',()=>{const e=env({home:false,about:true,entry:true});equal(e.window.sessionStorage.getItem('studio-edge-about'),null);equal(e.window.history.state.studioEdgeAbout,true);e.tick(1000);upward(e);equal(e.backs(),1);}],
    ['a restored About history item still allows return',()=>{const e=env({home:false,about:true,restored:true,navigationType:'back_forward'});e.tick(1000);upward(e);equal(e.backs(),1);}],
    ['pending entry cannot mark a reload',()=>{const e=env({home:false,about:true,entry:true,navigationType:'reload'});equal(e.win.size,0);}],
    ['ongoing scroll reaching About top cannot return',()=>{const e=env({home:false,about:true,entry:true,bottom:false});e.tick(1000);e.wheel(-230);e.scroller.scrollTop=0;e.event('scroll');e.tick(50);e.wheel(-75);e.tick(300);equal(e.backs(),0);upward(e);equal(e.backs(),1);}],
    ['compositor arrival at About top cannot arm a wheel burst',()=>{const e=env({home:false,about:true,entry:true,bottom:false});e.tick(1000);e.scroller.scrollTop=0;e.wheel(-230);e.event('scroll');e.tick(50);e.wheel(-75);e.tick(50);e.wheel(-75);e.tick(300);equal(e.backs(),0);upward(e);equal(e.backs(),1);}],
    ['About top rebound must settle',()=>{const e=env({home:false,about:true,entry:true});e.tick(1000);e.wheel(-65);e.tick(50);e.scroller.scrollTop=-18;e.event('scroll');e.wheel(-75);e.tick(390);equal(e.backs(),0);e.scroller.scrollTop=0;e.event('scroll');e.tick(240);equal(e.backs(),1);}],
    ['downward touch at About top goes back',()=>{const e=env({home:false,about:true,entry:true});e.tick(1000);e.swipe(190,-150);equal(e.backs(),1);}],
    ['light motion and content anchors stay on About',()=>{const e=env({home:false,about:true,entry:true});e.tick(1000);e.wheel(-15);e.tick(45);e.wheel(-15);e.tick(300);equal(e.backs(),0);e.window.location.hash='#research';upward(e);equal(e.backs(),0);}],
    ['non-home installs no listeners',()=>{const e=env({home:false});equal(e.win.size,0);}],
    ['initial activation guard',()=>{const e=env();e.strong();equal(e.clicks(),0);}],
    ['strong pixel burst',()=>{const e=env();e.tick(1000);e.strong();equal(e.clicks(),1);}],
    ['settling before navigation',()=>{const e=env();e.tick(1000);e.wheel(90);e.tick(40);e.wheel(100);e.tick(239);equal(e.clicks(),0);e.tick(1);equal(e.clicks(),1);}],
    ['three ordinary mouse detents qualify',()=>{const e=env();e.tick(1000);for(let i=0;i<3;i++){e.wheel(40);e.tick(55);}e.tick(300);equal(e.clicks(),1);}],
    ['small burst',()=>{const e=env();e.tick(1000);e.wheel(20);e.tick(40);e.wheel(15);e.tick(300);equal(e.clicks(),0);}],
    ['long weak momentum tail',()=>{const e=env();e.tick(1000);for(let i=0;i<20;i++){e.wheel(12);e.tick(35);}e.tick(400);equal(e.clicks(),0);}],
    ['pre-bottom gesture never reclassified',()=>{const e=env({bottom:false});e.tick(1000);e.wheel(120);e.scroller.scrollTop=800;e.event('scroll');e.tick(30);e.wheel(120);e.tick(300);equal(e.clicks(),0);e.strong();equal(e.clicks(),1);}],
    ['reverse cancels armed intent',()=>{const e=env();e.tick(1000);e.wheel(100);e.tick(40);e.wheel(100);e.tick(40);e.wheel(-20);e.tick(300);equal(e.clicks(),0);}],
    ['horizontal gesture excluded',()=>{const e=env();e.tick(1000);e.wheel(200,{deltaX:190});e.tick(40);e.wheel(200,{deltaX:190});e.tick(300);equal(e.clicks(),0);}],
    ['zoom modifier excluded',()=>{const e=env();e.tick(1000);e.wheel(200,{ctrlKey:true});e.tick(40);e.wheel(200,{ctrlKey:true});e.tick(300);equal(e.clicks(),0);}],
    ['zoomed viewport excluded',()=>{const e=env();e.tick(1000);e.window.visualViewport.scale=2;e.strong();equal(e.clicks(),0);}],
    ['interactive target excluded',()=>{const e=env();e.tick(1000);const target={closest:()=>true};e.wheel(200,{target});e.tick(40);e.wheel(200,{target});e.tick(300);equal(e.clicks(),0);}],
    ['nested scroller excluded',()=>{const e=env();e.tick(1000);const target={closest:()=>null,nodeType:1,parentElement:e.body,style:{overflowY:'auto'},scrollHeight:400,clientHeight:200};e.wheel(200,{target});e.tick(40);e.wheel(200,{target});e.tick(300);equal(e.clicks(),0);}],
    ['line wheel normalized',()=>{const e=env();e.tick(1000);for(let i=0;i<3;i++){e.wheel(3,{deltaMode:1});e.tick(50);}e.tick(300);equal(e.clicks(),1);}],
    ['page wheel normalized',()=>{const e=env();e.tick(1000);e.wheel(1,{deltaMode:2});e.tick(300);equal(e.clicks(),1);}],
    ['synthetic wheel excluded',()=>{const e=env();e.tick(1000);e.wheel(200,{isTrusted:false});e.tick(50);e.wheel(200,{isTrusted:false});e.tick(300);equal(e.clicks(),0);}],
    ['one navigation per page lifecycle',()=>{const e=env();e.tick(1000);e.strong();e.strong();equal(e.clicks(),1);}],
    ['history restoration guard',()=>{const e=env();e.tick(1000);e.strong();e.event('pageshow',{persisted:true});e.strong();equal(e.clicks(),1);e.tick(1000);e.strong();equal(e.clicks(),2);}],
    ['visibility resets armed gesture',()=>{const e=env();e.tick(1000);e.wheel(100);e.tick(40);e.wheel(100);e.document.hidden=true;e.event('visibilitychange',{},true);e.tick(300);equal(e.clicks(),0);}],
    ['explicit bottom touch swipe',()=>{const e=env();e.tick(1000);e.swipe();equal(e.clicks(),1);}],
    ['small touch swipe',()=>{const e=env();e.tick(1000);e.swipe(190,40);equal(e.clicks(),0);}],
    ['edge swipe excluded',()=>{const e=env();e.tick(1000);e.swipe(8);equal(e.clicks(),0);}],
    ['touch swipe before bottom excluded',()=>{const e=env({bottom:false});e.tick(1000);e.swipe();equal(e.clicks(),0);}],
    ['a wheel burst at bottom survives rebound and waits',()=>{const e=env();e.tick(1000);e.wheel(65);e.tick(50);e.scroller.scrollTop=814;e.event('scroll');e.wheel(70);e.tick(390);equal(e.clicks(),0);e.scroller.scrollTop=800;e.event('scroll');e.tick(240);equal(e.clicks(),1);}],
    ['post-swipe rebound must settle',()=>{const e=env();e.tick(1000);e.swipe(190,150,0);e.tick(210);e.scroller.scrollTop=820;e.event('scroll');e.tick(100);equal(e.clicks(),0);e.scroller.scrollTop=800;e.event('scroll');e.tick(250);equal(e.clicks(),1);}],
    ['prolonged overscroll expires intent',()=>{const e=env();e.tick(1000);e.swipe(190,150,0);e.scroller.scrollTop=820;e.tick(1400);e.scroller.scrollTop=800;e.event('scroll');e.tick(250);equal(e.clicks(),0);}],
    ['leaving the bottom cancels touch settlement',()=>{const e=env();e.tick(1000);e.swipe(190,150,0);e.scroller.scrollTop=750;e.event('scroll');e.tick(260);equal(e.clicks(),0);}],
    ['recent scroll blocks bounce gesture',()=>{const e=env();e.tick(1000);e.event('scroll');e.swipe();equal(e.clicks(),0);}],
    ['keyboard cancels armed intent',()=>{const e=env();e.tick(1000);e.wheel(100);e.tick(40);e.wheel(100);e.event('keydown',{key:'PageDown'},true);e.tick(300);equal(e.clicks(),0);}]
  ];
  return cases.map(([name,run])=>{run();return name;});
}
 test('home intent: deterministic event-state model (not hardware validation)',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../source/js/studio-home-intent.js'),'utf8');
  assert.equal(runCases(source,assert.equal).length,40);
});
