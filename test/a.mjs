import {open,snap,done} from './shot.mjs';
const p=await open();console.time('step');await p.evaluate(()=>yutha.step(120));console.timeEnd('step');await snap(p,'menu');
await p.evaluate(()=>{yutha.start();yutha.look.yaw=Math.PI+1.4;yutha.game.me.tele=3;yutha.step(300)});await snap(p,'play');console.log(await p.evaluate(()=>JSON.stringify(yutha.renderer.info.render)));
await done();
