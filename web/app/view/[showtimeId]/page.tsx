import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import SeatExplorer from '@/components/SeatExplorer';
export default async function ViewShowtime({params}:{params:Promise<{showtimeId:string}>}) {
 const {showtimeId}=await params;
 const show=await prisma.showtime.findUnique({where:{id:showtimeId},include:{movie:true,screen:{include:{cinema:{include:{city:true}}}},seats:true}});
 if(!show)notFound();
 const cities=await prisma.city.findMany({select:{name:true}});const movies=await prisma.movie.findMany({select:{title:true}});
 const data={id:show.id,startsAt:show.startsAt.toISOString(),sourcePlatform:show.sourcePlatform,bookingUrl:show.bookingUrl,movie:show.movie.title,screen:show.screen.name,cinema:show.screen.cinema.name,city:show.screen.cinema.city.name,format:show.screen.format,seats:show.seats.map(s=>({id:s.id,rowLabel:s.rowLabel,seatNumber:s.seatNumber,gridX:s.gridX,gridY:s.gridY,category:s.category,price:s.price,status:s.status}))};
 return <SeatExplorer cities={cities.map(c=>c.name)} movies={movies.map(m=>m.title)} shows={[data]}/>;
}
