import { PrismaClient, SeatStatus, SourcePlatform } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const cities = ['Madurai', 'Chennai', 'Bengaluru'];
  const cityRows = await Promise.all(cities.map(name => prisma.city.upsert({ where: { name }, update: {}, create: { name } })));
  const movies = [
    { title: 'The Last Horizon', language: 'English', durationMins: 142, certificate: 'UA' },
    { title: 'Vetriyin Vaasal', language: 'Tamil', durationMins: 156, certificate: 'U' },
    { title: 'Neon Protocol', language: 'Hindi', durationMins: 131, certificate: 'UA' },
  ];
  const movieRows = await Promise.all(movies.map(m => prisma.movie.upsert({ where: { title: m.title }, update: m, create: m })));
  const venues = [
    { city: 'Madurai', name: 'Vishaal De Mall', screens: ['Screen 1', 'Screen 2'] },
    { city: 'Madurai', name: 'Vetri Cinemas', screens: ['Screen 1', 'Screen 2'] },
    { city: 'Chennai', name: 'INOX', screens: ['Audi 1', 'Audi 2'] },
    { city: 'Chennai', name: 'PVR', screens: ['PXL', 'Screen 3'] },
    { city: 'Bengaluru', name: 'PVR', screens: ['Gold', 'Screen 4'] },
    { city: 'Bengaluru', name: 'INOX', screens: ['Screen 1'] },
  ];
  for (const venue of venues) {
    const city = cityRows.find(c => c.name === venue.city)!;
    const cinema = await prisma.cinema.upsert({ where: { name_cityId: { name: venue.name, cityId: city.id } }, update: {}, create: { name: venue.name, cityId: city.id, address: `${venue.name}, ${venue.city}` } });
    for (const [screenIndex, screenName] of venue.screens.entries()) {
      const screen = await prisma.screen.upsert({ where: { name_cinemaId: { name: screenName, cinemaId: cinema.id } }, update: {}, create: { name: screenName, cinemaId: cinema.id, format: screenName === 'PXL' || screenName === 'Gold' ? 'IMAX' : 'STANDARD' } });
      for (let mi = 0; mi < movieRows.length; mi++) {
        const startsAt = new Date(); startsAt.setDate(startsAt.getDate() + 1 + mi); startsAt.setHours(11 + mi * 3 + screenIndex, 0, 0, 0);
        const sourcePlatform = (mi + screenIndex) % 2 ? SourcePlatform.TICKETNEW : SourcePlatform.BOOKMYSHOW;
        const show = await prisma.showtime.create({ data: { startsAt, sourcePlatform, bookingUrl: sourcePlatform === 'BOOKMYSHOW' ? 'https://in.bookmyshow.com/' : 'https://ticketnew.com/', screenId: screen.id, movieId: movieRows[mi].id } });
        const seatData = [];
        for (let row = 0; row < 12; row++) {
          const rowLabel = String.fromCharCode(65 + row);
          for (let col = 0; col < 18; col++) {
            if (col === 8 || col === 9) { seatData.push({ rowLabel, seatNumber: col + 1, gridX: col, gridY: row, category: 'AISLE', price: 0, status: SeatStatus.AISLE, showtimeId: show.id }); continue; }
            const sold = (row < 3 && col % 5 < 2) || (row >= 5 && row <= 7 && col >= 5 && col <= 12 && (row + col + mi) % 4 !== 0) || (row === 10 && col < 4);
            seatData.push({ rowLabel, seatNumber: col + 1, gridX: col, gridY: row, category: row >= 9 ? 'PREMIUM' : 'REGULAR', price: row >= 9 ? 260 : 190, status: sold ? SeatStatus.SOLD : SeatStatus.AVAILABLE, showtimeId: show.id });
          }
        }
        await prisma.seat.createMany({ data: seatData });
      }
    }
  }
  console.log('Seeded cities, cinemas, screens, movies, showtimes and seats.');
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
