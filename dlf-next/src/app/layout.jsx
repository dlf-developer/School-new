import './globals.css'
import { headers } from 'next/headers'
import AppShell from '@/components/AppShell'
import { getPageSchemas } from '@/seo'

export const metadata = {
  title: 'DLF Public School, Ghaziabad | Redefining Education',
  description:
    'DLF Public School – 30 years of shaping minds, empowering futures. Ranked #1 in Ghaziabad. Admissions Open 2026-27.',
  icons: {
    icon: '/media/images/dlf-crest.webp',
    apple: '/media/images/dlf-crest.webp',
  },
}

export default async function RootLayout({ children }) {
  const requestHeaders = await headers()
  const host = (requestHeaders.get('host') || '').split(':')[0].toLowerCase()
  const schemas = getPageSchemas(host, requestHeaders.get('x-seo-path'))

  return (
    <html lang="en" className="scroll-smooth">
      <head>
        {schemas.map((schema, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
          />
        ))}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fira+Sans:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-brand-bg text-brand-charcoal font-sans antialiased overflow-x-hidden noise-overlay">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
