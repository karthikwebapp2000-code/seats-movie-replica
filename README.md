# Seats Movie — independent replica

A runnable starter monorepo inspired by the public seats.movie experience. It includes a Next.js App Router app, Prisma/SQLite data model and seed, seat scoring and hall estimation, a Three.js auditorium, a CORS-enabled seat-map ingestion endpoint, and a Manifest V3 extension for BookMyShow/TicketNew.

## Requirements
- Node.js 20.9+
- npm 10+

## Start the web app
```bash
cd web
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```
Open http://localhost:3000.

For a production build: `npm run build`.

## Load the Chrome extension
1. Start the web app at `http://localhost:3000`.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select this repository's `extension/` folder.
5. Open a BookMyShow or TicketNew show seat-selection page. The floating **View in 3D & Score Seats** control appears when a seat layout is detected.

The extension parses common DOM seat attributes/classes and includes generic fallbacks. Booking sites change their markup frequently; selectors may need maintenance. Seat selection is user-triggered and the extension never purchases tickets. Data sent to the local API contains show and seat-map metadata only.

## Architecture
- `web/lib/hallEstimator.ts`: approximate auditorium geometry from a 2D grid.
- `web/lib/scoring.ts`: deterministic 0–100 scoring and contiguous-block search.
- `web/app/api/sync/seatmap/route.ts`: normalized extension payload ingestion.
- `web/components/Auditorium3D.tsx`: React Three Fiber auditorium and seat interaction.
- `extension/content.js`: DOM extraction, floating control, sync and opt-in seat clicks.

## Important limitations
This is an independent implementation, not affiliated with seats.movie, BookMyShow, TicketNew or cinema chains. Demo showtimes and seat inventory are seeded examples, not live listings. Real-time inventory requires authorized provider integrations or a live seat map on the booking page. Hall dimensions and scores are estimates; always confirm availability and price with the ticket provider.
