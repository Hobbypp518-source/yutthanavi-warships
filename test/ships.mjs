import {open,snap,done} from './shot.mjs'; const p=await open({viewport:{width:1100,height:560}});
for(const [id,m] of [['bhumibol','clear'],['burke','sunset'],['nanchang','clear'],['kirov','arctic']]){await p.evaluate(([id,m])=>{yutha.opt.mood=m;yutha.mood();document.querySelector(`[data-id=${id}]`).click();document.getElementById('menu').hidden=true;yutha.step(100)},[id,m]);await snap(p,'s_'+id)}
await done();
