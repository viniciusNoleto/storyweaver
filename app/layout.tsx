import type { Metadata } from 'next';
import { fontBody, fontDisplay } from '@/libs/fonts';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'Storyweaver',
  description: 'Gerenciador de mesa de RPG para o Mestre administrar personagens e fichas em tempo real.',
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${fontDisplay.variable} ${fontBody.variable} scroll-smooth`}
    >
      <body className="m-0! min-h-screen font-body! text-vg-text! bg-[radial-gradient(900px_500px_at_10%_-10%,rgba(122,36,48,.16),transparent_60%),radial-gradient(1100px_700px_at_90%_0%,rgba(201,162,39,.09),transparent_60%),linear-gradient(rgba(10,7,4,.88),rgba(10,7,4,.93)),url('/assets/mountain-bg.png')]! bg-cover! bg-top! bg-fixed!">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
