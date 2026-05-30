import type {Metadata} from 'next';
import './globals.css'; // Global styles
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Financial Freedom Simulator',
  description: 'Visualisasikan perjalanan kebebasan finansial Anda berdasarkan dividen dan investasi.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="id" className={`${inter.variable}`}>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased text-slate-900" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
