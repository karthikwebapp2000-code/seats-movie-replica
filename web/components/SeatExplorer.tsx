'use client';
import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { estimateHall } from '@/lib/hallEstimator';
import { findBestSeatBlocks, scoreSeats, type ScorableSeat } from '@/lib/scoring';
const Auditorium3D = dynamic(() => import('./Auditorium3D'), { ssr: false, loading: () => <div className="panel" style={{height:420,display:'grid',placeItems:'center'}}>Loading 3D auditorium…</div> });
type Show = { id:string; startsAt:string; sourcePlatform:string; bookingUrl:string; movie:string; screen:string; cinema:string; city:string; format:string; seats:ScorableSeat[] & {price:number;category:string}[] };
export default function SeatExplorer({cities,movies,shows}:{cities:string[];movies:string[];shows:Show[]}) {
 const [city,setCity]=useState(cities[0]??'Madurai'),[movie,setMovie]=useState(movies[0]??''),[platform,setPlatform]=useState('ALL'),[count,setCount]=useState(2),[activeId,setActiveId]=useState(shows[0]?.id??''),[selected,setSelected]=useState<string|null>(null),[mode,setMode]=useState<'2D'|'3D'>('2D');
 const filtered=shows.filter(s=>s.city===city&&s.movie===movie&&(platform==='ALL'||s.sourcePlatform===platform));
 const active=filtered.find(s=>s.id===activeId)??filtered[0];
 const rows=active?Math.max(...active.seats.map(s=>s.gridY))+1:12,cols=active?Math.max(...active.seats.map(s=>s.gridX))+1:18;
 const hall=estimateHall({rowCount:rows,maxCols:cols,format:active?.format});
 const scored=useMemo(()=>active?scoreSeats(active.seats as ScorableSeat[],{rowCount:rows,maxCols:cols,screenWidth:hall.screenWidth,screenDistance:hall.screenDistance,rakeDegrees:hall.rakeDegrees}):[],[active,rows,cols,hall.screenWidth,hall.screenDistance,hall.rakeDegrees]);
 const blocks=useMemo(()=>findBestSeatBlocks(scored,count),[scored,count]); const best=blocks[0]??[];
 const bestIds=new Set(best.map(s=>s.id));
 const current=scored.find(s=>s.id===selected);
 return <main className="shell">
  <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,marginBottom:32}}><div><div className="gold" style={{fontWeight:800,letterSpacing:3,fontSize:12}}>SEATS / MOVIE</div><h1 style={{fontSize:34,margin:'8px 0'}}>The best seat, <span className="gold">not just a seat.</span></h1><p className="muted" style={{margin:0}}>Find the view. Pick your seats. Book with confidence.</p></div><span className="tag">Independent seat guide</span></header>
  <section className="panel" style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center',marginBottom:18}}>
   <label>City<br/><select className="select" value={city} onChange={e=>{setCity(e.target.value);setActiveId('')}}>{cities.map(c=><option key={c}>{c}</option>)}</select></label>
   <label>Movie<br/><select className="select" value={movie} onChange={e=>setMovie(e.target.value)}>{movies.map(m=><option key={m}>{m}</option>)}</select></label>
   <label>Platform<br/><select className="select" value={platform} onChange={e=>setPlatform(e.target.value)}><option value="ALL">All platforms</option><option>BOOKMYSHOW</option><option>TICKETNEW</option></select></label>
   <label>Group size<br/><select className="select" value={count} onChange={e=>setCount(Number(e.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n} {n===1?'ticket':'tickets'}</option>)}</select></label>
  </section>
  <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) 320px',gap:18}}>
   <section className="panel"><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}><div><h2 style={{margin:'0 0 4px',fontSize:20}}>Shows with seats together</h2><span className="muted" style={{fontSize:13}}>Demo inventory · availability can change</span></div><span className="tag">{filtered.length} shows</span></div>
    {filtered.length===0?<p className="muted">No seeded shows match these filters. Try another city, movie or platform.</p>:filtered.map(s=>{const b=s.id===active?.id;return <button key={s.id} onClick={()=>{setActiveId(s.id);setSelected(null)}} style={{display:'flex',width:'100%',justifyContent:'space-between',textAlign:'left',padding:13,marginBottom:8,borderRadius:12,border:b?'1px solid #f4c95d':'1px solid #343d4d',background:b?'#292a29':'#131925',color:'white'}}><span><b>{s.cinema}</b><span className="muted"> · {s.screen} · {s.format}</span><br/><small className="muted">{new Date(s.startsAt).toLocaleString('en-IN',{weekday:'short',hour:'2-digit',minute:'2-digit'})} · {s.sourcePlatform}</small></span><span className="gold" style={{fontWeight:700}}>{s.id===active?.id?`${best.length?Math.round(best.reduce((a,x)=>a+x.score,0)/best.length):0}/100`: 'View'}</span></button>})}
   </section>
   <aside className="panel"><div className="gold" style={{fontSize:12,fontWeight:800,letterSpacing:2}}>YOUR BEST BLOCK</div>{best.length?<><div style={{fontSize:30,fontWeight:800,margin:'10px 0'}}>{Math.round(best.reduce((a,s)=>a+s.score,0)/best.length)}<span className="muted" style={{fontSize:14}}>/100</span></div><p style={{margin:'0 0 12px'}}>Seats {best[0].rowLabel}{best[0].seatNumber}–{best[best.length-1].seatNumber}</p><p className="muted" style={{fontSize:13}}>A contiguous block of {count} available seats, ranked by average view score.</p></>:<p className="muted">No contiguous block of {count} seats is available in this show.</p>}
    <div style={{display:'flex',gap:8,marginTop:18}}><button onClick={()=>setMode('2D')} className="select" style={{flex:1,borderColor:mode==='2D'?'#f4c95d':''}}>2D map</button><button onClick={()=>setMode('3D')} className="select" style={{flex:1,borderColor:mode==='3D'?'#f4c95d':''}}>3D view</button></div>
    {active&&<a href={active.bookingUrl} target="_blank" rel="noreferrer" style={{display:'block',textAlign:'center',padding:13,background:'#f4c95d',color:'#171717',fontWeight:800,borderRadius:10,marginTop:12,textDecoration:'none'}}>Continue to {active.sourcePlatform==='BOOKMYSHOW'?'BookMyShow':'TicketNew'} ↗</a>}
   </aside>
  </div>
  {active&&<section className="panel" style={{marginTop:18}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18}}><div><h2 style={{margin:'0 0 4px'}}>Screen {active.screen}</h2><p className="muted" style={{margin:0,fontSize:13}}>{active.cinema} · {active.city} · {active.format}</p></div><div className="muted" style={{fontSize:12}}>Selected: {current?`${current.rowLabel}${current.seatNumber} · ${current.score}/100`:'None'}</div></div>
   {mode==='2D'?<><div style={{textAlign:'center',margin:'4px auto 24px',padding:10,maxWidth:420,borderBottom:'4px solid #8795a9',color:'#aab5c7',letterSpacing:5,fontSize:12}}>SCREEN</div><div className="seat-grid" style={{gridTemplateColumns:`repeat(${cols},29px)`,overflowX:'auto'}}>{[...active.seats].sort((a,b)=>a.gridY-b.gridY||a.gridX-b.gridX).map(seat=>{const score=scored.find(s=>s.id===seat.id);const cls=seat.status==='AISLE'?'aisle':seat.status==='SOLD'?'sold':selected===seat.id?'selected':bestIds.has(seat.id)?'best':'available';return <button key={seat.id} title={`${seat.rowLabel}${seat.seatNumber} · ${score?.score??0}/100 · ₹${seat.price}`} className={`seat ${cls}`} onClick={()=>seat.status==='AVAILABLE'&&setSelected(seat.id)}>{seat.seatNumber}</button>})}</div><div style={{display:'flex',justifyContent:'center',gap:18,flexWrap:'wrap',marginTop:24,fontSize:12}}>{[['#3dba88','Available'],['#e7ae42','Recommended'],['#596171','Sold'],['#f4c95d','Selected']].map(([c,l])=><span key={l}><i style={{display:'inline-block',width:10,height:10,background:c,borderRadius:3,marginRight:6}}/>{l}</span>)}</div></>:<Auditorium3D seats={scored} hall={hall} selectedId={selected} onSelect={setSelected}/>}
  </section>}
  <footer className="muted" style={{fontSize:12,marginTop:26,lineHeight:1.6}}>Seat scores and hall dimensions are estimates from the visible seat grid. This demo uses seeded data, not live cinema inventory. Confirm seat availability and final price on the booking provider before payment.</footer>
 </main>;
}
