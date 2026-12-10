import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'چێشتخانە و کەبابی ڕێبوار | مطعم وكباب ريبوار',
  description: 'Digital Menu - Rebwar Restaurant & Kebab, Sulaymaniyah',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ckb" dir="rtl">
      <body style={{ margin: 0, padding: 0, backgroundColor: '#FAF3DC' }}>
        {children}
      </body>
    </html>
  );
}
