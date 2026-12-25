import type { Metadata, Viewport } from 'next';
import {
  Amiri,
  Amiri_Quran,
  DM_Sans,
  Gulzar,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Lateef,
  Lora,
  Noto_Naskh_Arabic,
  Noto_Nastaliq_Urdu,
  Nunito,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Scheherazade_New,
  Source_Serif_4,
  Vazirmatn,
} from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers/Providers';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  variable: '--font-nunito',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-source-serif',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

const amiriQuran = Amiri_Quran({
  subsets: ['arabic'],
  weight: ['400'],
  variable: '--font-amiri-quran',
  display: 'swap',
});

const scheherazade = Scheherazade_New({
  subsets: ['arabic', 'latin'],
  weight: ['400', '600', '700'],
  variable: '--font-scheherazade',
  display: 'swap',
});

const naskh = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-naskh',
  display: 'swap',
});

const lateef = Lateef({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-lateef',
  display: 'swap',
});

const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-nastaliq',
  display: 'swap',
});

const gulzar = Gulzar({
  subsets: ['arabic', 'latin'],
  weight: ['400'],
  variable: '--font-gulzar',
  display: 'swap',
});

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'أَلِيشَا',
  description: 'Offline-first Islamic worship, Qur’an, Hadith, Adhkar, and daily discipline.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'أَلِيشَا',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#07080b',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-sky="isha"
      data-arabic-font="scheherazade"
      data-display-font="lora"
      data-body-font="jakarta"
      data-urdu-display-font="gulzar"
      data-urdu-body-font="nastaliq"
      data-font-tracking="normal"
      className={`${plusJakarta.variable} ${inter.variable} ${dmSans.variable} ${nunito.variable} ${lora.variable} ${playfair.variable} ${sourceSerif.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${amiri.variable} ${amiriQuran.variable} ${scheherazade.variable} ${naskh.variable} ${lateef.variable} ${nastaliq.variable} ${gulzar.variable} ${vazirmatn.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-[100dvh] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
