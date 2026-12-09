import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from './providers';
import { SiteHeader } from '@/components/site-header';
export const metadata: Metadata = {
  title: 'PropertySphere | Find a place that feels like yours',
  description: 'Discover homes, manage rentals and take care of every property detail in one place.'
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppProviders><SiteHeader />{children}<footer className="footer"><div className="shell" style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><span>© {new Date().getFullYear()} PropertySphere</span><span>Find well. Live well. Manage simply.</span></div></footer></AppProviders></body></html>;
}
