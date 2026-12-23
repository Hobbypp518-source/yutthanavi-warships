import {open,snap,done} from './shot.mjs'; const [m,ship,mode]=process.argv.slice(2);
const p=await open(mode=='ph'?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:mode=='pt'?{viewport:{width:390,height:800},hasTouch:true,isMobile:true}:{});
if(mode!='desk')await p.screenshot({path:'/home/user/yutthanavi-warships/test/m_'+mode+'.png'});
await p.evaluate(([m,ship])=>{const y=yutha;y.opt.mood=m;y.opt.ship=ship;y.mood();y.start();y.step(20);const g=y.game,a=g.ships[0],e=g.ships[5];a.pos.set(-300,0,1500);a.heading=-1.6;a.tele=2;e.pos.set(0,0,650);e.heading=1.2;y.look.yaw=Math.atan2(300,-850);y.step(50,.02);y.fire(true);y.step(60,.02);y.fire(false);y.game.skill(a,1);y.st.weapon=2;y.step(12,.02);y.fire(true);y.step(70,.02);},[m,ship]);await snap(p,'c1_'+mode+m);
if(mode=='desk'){await p.evaluate(()=>{const y=yutha;y.fire(false);y.st.weapon=5;y.step(4,.02);y.fire(true);y.step(170,.025);const a=y.game.me;y.look.yaw=a.heading+2.3;y.look.pitch=-.12;y.look.dist=130;y.step(30,.02)});await snap(p,'c2_'+m)}
await done();
