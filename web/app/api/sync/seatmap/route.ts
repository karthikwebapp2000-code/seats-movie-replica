import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SeatStatus, SourcePlatform } from '@prisma/client';

const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: corsHeaders }); }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { city = 'Unknown city', cinema = 'Unknown cinema', screen = 'Screen 1', movie = 'Unknown movie', startsAt, sourcePlatform, bookingUrl, format = 'STANDARD', seats } = body;
    if (!Array.isArray(seats) || seats.length < 1 || seats.length > 1000) return NextResponse.json({ error: 'seats must be a non-empty array (max 1000)' }, { status: 400, headers: corsHeaders });
    if (!['BOOKMYSHOW', 'TICKETNEW'].includes(sourcePlatform)) return NextResponse.json({ error: 'Unsupported sourcePlatform' }, { status: 400, headers: corsHeaders });
    const parsedDate = startsAt ? new Date(startsAt) : new Date();
    if (Number.isNaN(parsedDate.getTime())) return NextResponse.json({ error: 'Invalid startsAt' }, { status: 400, headers: corsHeaders });
    const cityRow = await prisma.city.upsert({ where: { name: String(city).slice(0, 100) }, update: {}, create: { name: String(city).slice(0, 100) } });
    const cinemaRow = await prisma.cinema.upsert({ where: { name_cityId: { name: String(cinema).slice(0, 150), cityId: cityRow.id } }, update: {}, create: { name: String(cinema).slice(0, 150), cityId: cityRow.id } });
    const screenRow = await prisma.screen.upsert({ where: { name_cinemaId: { name: String(screen).slice(0, 100), cinemaId: cinemaRow.id } }, update: { format: String(format) }, create: { name: String(screen).slice(0, 100), cinemaId: cinemaRow.id, format: String(format).slice(0, 40) } });
    const movieRow = await prisma.movie.upsert({ where: { title: String(movie).slice(0, 180) }, update: {}, create: { title: String(movie).slice(0, 180), language: 'Unknown', durationMins: 120 } });
    const showtime = await prisma.showtime.create({ data: { startsAt: parsedDate, sourcePlatform: sourcePlatform as SourcePlatform, bookingUrl: typeof bookingUrl === 'string' && /^https:\/\//.test(bookingUrl) ? bookingUrl : sourcePlatform === 'BOOKMYSHOW' ? 'https://in.bookmyshow.com/' : 'https://ticketnew.com/', lastSyncedAt: new Date(), screenId: screenRow.id, movieId: movieRow.id } });
    const normalized = seats.map((seat: Record<string, unknown>) => ({ showtimeId: showtime.id, rowLabel: String(seat.rowLabel ?? 'A').slice(0, 8), seatNumber: Math.max(1, Math.floor(Number(seat.seatNumber) || 1)), gridX: Math.max(0, Math.floor(Number(seat.gridX) || 0)), gridY: Math.max(0, Math.floor(Number(seat.gridY) || 0)), category: String(seat.category ?? 'REGULAR').slice(0, 40), price: Math.max(0, Number(seat.price) || 0), status: (['AVAILABLE', 'SOLD', 'AISLE'].includes(String(seat.status)) ? seat.status : 'AVAILABLE') as SeatStatus }));
    await prisma.seat.createMany({ data: normalized });
    return NextResponse.json({ showtimeId: showtime.id, viewUrl: `/view/${showtime.id}` }, { status: 201, headers: corsHeaders });
  } catch (error) {
    console.error('seatmap sync failed', error);
    return NextResponse.json({ error: 'Could not sync seat map' }, { status: 500, headers: corsHeaders });
  }
}
