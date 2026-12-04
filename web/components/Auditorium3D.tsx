'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { SeatScore } from '@/lib/scoring';
import type { HallGeometry } from '@/lib/hallEstimator';
function SeatMesh({seat,hall,selected,onSelect}:{seat:SeatScore;hall:HallGeometry;selected:boolean;onSelect:()=>void}) {
 const x=(seat.gridX-(hall.maxCols-1)/2)*hall.seatWidth; const z=(seat.gridY-hall.rowCount/2)*hall.rowPitch;
 const y=Math.max(0,(hall.rowCount/2-seat.gridY)*Math.sin(hall.rakeDegrees*Math.PI/180)*hall.rowPitch);
 const color=seat.status==='SOLD'?'#626b7b':seat.status==='AISLE'?'#10131b':selected?'#f4c95d':seat.score>=80?'#e5ad43':'#35b88a';
 if(seat.status==='AISLE')return null;
 return <group position={[x,y,z]} onClick={e=>{e.stopPropagation();if(seat.status==='AVAILABLE')onSelect()}}><mesh position={[0,.22,0]}><boxGeometry args={[.42,.38,.42]}/><meshStandardMaterial color={color}/></mesh><mesh position={[0,.48,-.14]}><boxGeometry args={[.42,.22,.12]}/><meshStandardMaterial color={color}/></mesh></group>;
}
function Screen({width,height}:{width:number;height:number}) { const ref=useRef<THREE.Mesh>(null);useFrame(({clock})=>{if(ref.current){const m=ref.current.material as THREE.MeshStandardMaterial;m.emissiveIntensity=0.65+Math.sin(clock.elapsedTime*1.4)*.12;}});return <mesh ref={ref} position={[0,2.8,-7]}><planeGeometry args={[width,height]}/><meshStandardMaterial color="#9bb8d9" emissive="#42658d" emissiveIntensity={.7}/></mesh>; }
export default function Auditorium3D({seats,hall,selectedId,onSelect}:{seats:SeatScore[];hall:HallGeometry;selectedId:string|null;onSelect:(id:string)=>void}) {
 const selected=seats.find(s=>s.id===selectedId); const target=useMemo(()=>selected?new THREE.Vector3((selected.gridX-(hall.maxCols-1)/2)*hall.seatWidth,1.55+(hall.rowCount/2-selected.gridY)*.25,(selected.gridY-hall.rowCount/2)*hall.rowPitch+1.5):new THREE.Vector3(0,8,12),[selected,hall]);
 return <div style={{height:520,borderRadius:14,overflow:'hidden',background:'#080d17'}}><Canvas camera={{position:[0,8,12],fov:55}}><color attach="background" args={['#080d17']}/><ambientLight intensity={1.2}/><pointLight position={[0,7,-6]} intensity={70} color="#a8cfff"/><Screen width={hall.screenWidth} height={hall.screenHeight}/><mesh position={[0,-.35,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[hall.width+4,hall.depth+8]}/><meshStandardMaterial color="#252b37"/></mesh>{seats.map(s=><SeatMesh key={s.id} seat={s} hall={hall} selected={s.id===selectedId} onSelect={()=>onSelect(s.id)}/>)}<Text position={[0,5,-6.8]} fontSize={.25} color="#e9f2ff">NOW SHOWING</Text><CameraRig target={target}/><OrbitControls enablePan={false} minDistance={3} maxDistance={32} maxPolarAngle={Math.PI*.48}/></Canvas></div>;
}
function CameraRig({target}:{target:THREE.Vector3}) { useFrame(({camera})=>{camera.position.lerp(target,.045);camera.lookAt(0,2,-6)});return null; }
