import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Seats — Find your best cinema seat', description: 'Compare cinema seats, preview the auditorium in 3D and book with your ticket provider.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
