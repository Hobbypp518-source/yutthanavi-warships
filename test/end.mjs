import {open,snap,done} from './shot.mjs';const p=await open({viewport:{width:960,height:540}});
const S=t=>p.evaluate(()=>yutha.mode+' ships '+yutha.game.ships.length).then(x=>console.log(t,x));
await p.click('#start');await p.evaluate(()=>{const y=yutha;y.step(60);const g=y.game;for(const s of g.ships)if(s.team)g.hurt(s,1e7,g.me,s.pos.clone(),'asm');y.step(200)});await S('end');await p.screenshot({path:'/home/user/yutthanavi-warships/test/end.png'});
await p.click('#again');await p.evaluate(()=>yutha.step(20));await S('again');await p.click('#bPause');await S('pause');await p.click('#quit');await S('port');await done();
