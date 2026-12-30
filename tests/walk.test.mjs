import test from 'node:test';
import assert from 'node:assert/strict';
import {traveler} from '../src/game3d/traveler.ts';

for (const scene of ['home','village']) {
  test(scene + ' reproduces AI Studio walking joint angles', () => {
    const hero = traveler({contactShadow:null,jeans:null,doppi:null});
    let phase = 0;
    const equal = (a,b) => assert.ok(Math.abs(a-b)<1e-9);
    for(let frame=0;frame<180;frame++){
      const speed=frame<70?1.3:1.65;
      hero.pose(frame/60,1/60,speed);
      hero.walk(scene,speed,1/60);
      phase += speed/60*(scene==='home'?2.8:1.95);
      const swing = Math.sin(phase)*(scene==='home'?.45:Math.min(.82,speed*.11));
      for(const [i,name] of ['right','left'].entries()){
        const knee = hero.root.getObjectByName(name+'-ankle').parent;
        const elbow = hero.root.getObjectByName(name+'-palm').parent;
        equal(knee.parent.rotation.x,i===0?swing:-swing);
        equal(knee.rotation.x,Math.max(.02,Math.sin(phase+i*Math.PI-.4)*.46+.16));
        equal(elbow.parent.rotation.x,(i===0?-swing:swing)*(scene==='home'?.75:.9));
        equal(elbow.rotation.x,-.28);
        equal(knee.parent.parent.position.y,.88+(scene==='home'?0:Math.abs(Math.sin(phase))*.06));
      }
    }
  });
}
