import { createFileRoute } from '@tanstack/react-router';
import { Suspense } from 'react';
import { SiteLayout, PageHeader, AdmissionsCTA, meta } from '@/components/SiteLayout';
import { PublicEvents } from '@/components/PublicEvents';
import { PublicNews } from '@/components/PublicNews';
export const Route = createFileRoute('/news')({staticData:{sitemap:true},head:()=>meta('News & Events','Confirmed upcoming events and updates from His Grace Academy, Penkwase, Sunyani.'),component:News});
function News(){return <SiteLayout><PageHeader eyebrow="News & Events" title="Stay close to school life." intro="The latest from our community, with confirmed dates for your calendar."/><section className="container-page grid gap-14 py-16 lg:grid-cols-2"><div><h2 className="mb-7 text-3xl">School news</h2><Suspense fallback={<p role="status">Loading school news…</p>}><PublicNews/></Suspense></div><div><h2 className="mb-7 text-3xl">Upcoming events</h2><Suspense fallback={<p role="status">Loading school events…</p>}><PublicEvents/></Suspense></div></section><AdmissionsCTA/></SiteLayout>}
