import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Geist, Geist_Mono, Pixelify_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import { ModalContainer } from '@/components/modals';
import { Web3Provider } from '@/components/providers';
import { ReferralProvider } from '@/components/providers/ReferralProvider';
import { ContractEventsProvider } from '@/components/providers/ContractEventsProvider';
import { GraphQLProvider } from '@/providers/GraphQLProvider';
import { ReferralBanner } from '@/components/ReferralBanner';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const pixelifySans = Pixelify_Sans({
  variable: '--font-pixelify',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'DotPixel - Pixel Art Game on Polkadot',
  description: 'A collaborative pixel art game built on Polkadot',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        {/* Material Icons */}
        <link
          href="https://fonts.googleapis.com/icon?family=Material+Icons"
          rel="stylesheet"
        />
        {/* Galmuri Korean Pixel Font */}
        <link
          href="https://cdn.jsdelivr.net/npm/galmuri@latest/dist/galmuri.css"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${pixelifySans.variable} ${pixelifySans.className} antialiased bg-background-light dark:bg-background-dark h-dvh flex flex-col overflow-hidden`}
      >
        <Web3Provider>
          <GraphQLProvider>
            <Suspense fallback={null}>
              <ReferralProvider />
            </Suspense>
            <Navbar />
            <ReferralBanner />
            <main className="flex-1 flex flex-col min-h-0">{children}</main>
            <ModalContainer />
            <ContractEventsProvider />
          </GraphQLProvider>
        </Web3Provider>
      </body>
    </html>
  );
}
