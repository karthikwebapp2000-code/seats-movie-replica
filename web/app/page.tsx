import { prisma } from '@/lib/prisma';
import SeatExplorer from '@/components/SeatExplorer';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const [cities, movies, shows] = await Promise.all([
    prisma.city.findMany({ orderBy: { name: 'asc' } }),
    prisma.movie.findMany({ orderBy: { title: 'asc' } }),
    prisma.showtime.findMany({ include: { movie: true, screen: { include: { cinema: { include: { city: true } } } }, seats: true }, orderBy: { startsAt: 'asc' }, take: 30 }),
  ]);
  const serialShows = shows.map(s => ({ id: s.id, startsAt: s.startsAt.toISOString(), sourcePlatform: s.sourcePlatform, bookingUrl: s.bookingUrl, movie: s.movie.title, screen: s.screen.name, cinema: s.screen.cinema.name, city: s.screen.cinema.city.name, format: s.screen.format, seats: s.seats.map(seat => ({ id: seat.id, rowLabel: seat.rowLabel, seatNumber: seat.seatNumber, gridX: seat.gridX, gridY: seat.gridY, category: seat.category, price: seat.price, status: seat.status })) }));
  return <SeatExplorer cities={cities.map(c => c.name)} movies={movies.map(m => m.title)} shows={serialShows} />;
}
