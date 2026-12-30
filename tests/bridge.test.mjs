import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {CANALS_3D} from '../src/game3d/worldLayout.ts'
import {crossing,deckAt,constrainRails,villageSpeed} from '../src/game3d/bridge.ts'

test('Original normal and boosted movement from the first input',()=>{
 assert.equal(villageSpeed(false),6.2)
 assert.equal(villageSpeed(true),6.85)
})
for(const c of CANALS_3D) {
 test('All lanes at z='+c.z+' match rendered wood, including both approaches',()=>{
 const bridge=crossing(c,{wood:null,woodBump:null})
 const deck=bridge.children[0], matrix=new Matrix4()
 for(const x of c.bridges){
 assert.equal(deckAt(x,c.z).height,.42)
 assert.equal(deckAt(x,c.z+c.depth+2),null)
 assert.equal(deckAt(x+3,c.z),null)
 for(const side of [-1,1]){
 assert.ok(deckAt(x,c.z+side*(c.depth/2+.25)).height>.16)
 assert.ok(Math.abs(constrainRails(x+side*1.32,x+side*1.8,c.z)-x)<1.5)
 }
 for(let i=0;i<deck.count;i++){
 deck.getMatrixAt(i,matrix)
 for(const z of [-.49,0,.49]){
 const surface=new Vector3(0,.5,z).applyMatrix4(matrix)
 assert.ok(Math.abs(surface.y-deckAt(x,c.z+surface.z).height)<1e-6)
 }
 }
 }
 })
}
