import * as T from 'three';
import {CANALS_3D} from './worldLayout.ts';
import type {GameTextures} from './textures';

type Canal = typeof CANALS_3D[number];
export const villageSpeed = (boosted:boolean) => boosted ? 6.85 : 6.2;
const segments = 16;
const span = (c:Canal) => c.depth + 2.9;
const heights = Array.from({length:segments+1},(_,i)=>.42*Math.pow(1-(2*i/segments-1)**2,1.35));

export function deckAt(x:number,z:number){
 for(const c of CANALS_3D){
 const length=span(c);
 if(Math.abs(z-c.z)>length/2) continue;
 for(const bx of c.bridges){
 if(Math.abs(x-bx)>c.bridgeWidth/2)continue;
 const f=T.MathUtils.clamp(((z-c.z)/length+.5)*segments,0,segments)
 const i=Math.min(Math.floor(f),segments-1)
 const slope=(heights[i+1]-heights[i])*segments/length
 return {height:T.MathUtils.lerp(heights[i],heights[i+1],f-i),slope}
 }
 }
 return null
}

// Keep the player's centre clear of both rails; the open ends remain traversable.
export function constrainRails(previousX:number,x:number,z:number){
 for(const c of CANALS_3D){
 if(Math.abs(z-c.z)>span(c)*.5-.25)continue
 for(const bx of c.bridges){
 const side=previousX<bx?-1:1
 const rail=bx+side*(c.bridgeWidth/2-.1)
 const inside=side*(previousX-rail)<=0
 const signed=side*(x-rail)
 if(inside && signed>-.29)return rail-side*.29
 if(!inside && signed<.29)return rail+side*.29
 }
 }
 return x
}

// The top of each sloped board connects the exact same points used for foot placement.
export function crossing(c:Canal,tx:GameTextures){
 const group=new T.Group(),length=span(c),step=length/segments
 const board=new T.MeshStandardMaterial({map:tx.wood,bumpMap:tx.woodBump,bumpScale:.03,roughness:.83})
 const oak=new T.MeshStandardMaterial({color:0x86502d})
 const planks=new T.InstancedMesh(new T.BoxGeometry(),board,segments)
 const rails=new T.InstancedMesh(new T.BoxGeometry(),oak,segments*2+10)
 const dummy=new T.Object3D()
 for(let i=0;i<segments;i++){
 const dy=heights[i+1]-heights[i],y=(heights[i]+heights[i+1])/2,z=(i+.5)*step-length/2
 const angle=-Math.atan2(dy,step)
 dummy.rotation.x=angle
 dummy.position.set(0,y,z)
 dummy.translateY(-.06)
 dummy.scale.set(c.bridgeWidth,.12,Math.hypot(dy,step)-.007)
 dummy.updateMatrix();planks.setMatrixAt(i,dummy.matrix)
 for(let j=0;j<2;j++){
 dummy.position.set((2*j-1)*(c.bridgeWidth/2-.1),y+.91,z)
 dummy.scale.set(.095,.09,Math.hypot(dy,step)+.01)
 dummy.updateMatrix();rails.setMatrixAt(i*2+j,dummy.matrix)
 }
 }
 dummy.rotation.x=0
 for(let i=0;i<5;i++)for(let j=0;j<2;j++){
 dummy.position.set((2*j-1)*(c.bridgeWidth/2-.1),heights[i*4]+.44,(i/4-.5)*length)
 dummy.scale.set(.12,.97,.12);dummy.updateMatrix()
 rails.setMatrixAt(2*segments+i*2+j,dummy.matrix)
 }
 for(const m of [planks,rails]){m.castShadow=m.receiveShadow=true;group.add(m)}
 return group
}
