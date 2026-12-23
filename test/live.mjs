import {b,done} from './shot.mjs'; import {open} from './shot.mjs';
const p=await open({viewport:{width:640,height:360}});
// real frame loop, real input
await p.evaluate(()=>{window.__n=0});
const q=await (async()=>{const c=await b.newContext({viewport:{width:640,height:360}});const q=await c.newPage();q.on('pageerror',e=>console.log('PAGEERR',e.stack));q.on('console',m=>m.type()=='error'&&!/ERR_/.test(m.text())&&console.log(m.text().slice(0,400)));await q.goto(p.url());await q.waitForFunction(()=>window.yutha&&!document.getElementById('load'),null,{timeout:90000});return q})();await p.close();
await q.selectOption('#fNat','TH');await q.fill('#fText','naresuan');console.log(await q.textContent('#fCount'));await q.click('[data-id=naresuan]');await q.click('#start');await q.waitForTimeout(3000);await q.keyboard.press('w');await q.keyboard.press('w');await q.keyboard.press('3');await q.keyboard.down('d');await q.waitForTimeout(4000);await q.keyboard.up('d');
const S=()=>q.evaluate(()=>({mode:yutha.mode,t:yutha.game.left.toFixed(1),sp:yutha.game.me.speed.toFixed(2),h:yutha.game.me.heading.toFixed(3),w:yutha.st.weapon,tele:yutha.game.me.tele}));console.log(await S());
await q.keyboard.press('p');await q.waitForTimeout(400);console.log('pause',await S(),await q.isVisible('#pause'));await q.click('#resume');await q.waitForTimeout(1500);console.log('resume',await S());
console.log(await q.evaluate(()=>[document.getElementById('fps').textContent,yutha.renderer.domElement.width,localStorage.getItem('yutha-tier'),yutha.pipe.samples]));await q.screenshot({path:'/home/user/yutthanavi-warships/test/live.png'});await done();
