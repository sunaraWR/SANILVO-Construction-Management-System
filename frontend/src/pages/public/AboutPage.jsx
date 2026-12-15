import { useEffect, useState } from 'react';
import api from '../../services/api';

const FALLBACK = {
  yearsExperience: 20,
  projectsCompleted: 2500,
  buildingDisciplines: 4,
};

function formatStat(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `${Number(value).toLocaleString()}+`;
}

export default function AboutPage() {
  const [stats, setStats] = useState(FALLBACK);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      api
        .getAboutStats()
        .then((data) => {
          if (cancelled) return;
          setStats({
            yearsExperience: data.yearsExperience ?? FALLBACK.yearsExperience,
            projectsCompleted: data.projectsCompleted ?? FALLBACK.projectsCompleted,
            buildingDisciplines: data.buildingDisciplines ?? FALLBACK.buildingDisciplines,
          });
          setLive(true);
        })
        .catch(() => {
          if (!cancelled) setLive(false);
        });
    };

    load();
    const timer = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 lg:px-8">
      <h1 className="section-title text-slate-900 text-slate-900">Company Overview</h1>

      <p className="mt-6 text-lg leading-relaxed text-slate-900">
        Founded in 2006, Sanilvo Construction (Pvt) Ltd is a registered comprehensive building and
        design firm managed by Mr. K.P. Nishantha Kumara and his expert leadership team. We
        specialize in full-scale construction across custom builds, interior renovations, landscape
        architecture, and luxury pool installations among other premium turnkey solutions. We have
        grown into one of Sri Lanka&apos;s most trusted construction partners, delivering a vast
        portfolio of robust residential, commercial, and hospitality projects built to endure.
        Nearly two decades of hands-on experience underpin every structure we raise, from bespoke
        homes to landmark developments across the island.
      </p>

      <div className="relative mt-10 rounded-lg border border-stone-300 bg-sanilvo-300 p-6 md:p-8">
        <div
          className="absolute top-4 right-4 flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-900"
          role="status"
          aria-live="polite"
        >
          <span className="relative flex h-1.5 w-1.5">
            {live && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
          Live
        </div>
        <div className="grid w-full grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-6">
          <div className="flex w-full flex-col gap-2">
            <p className="font-display text-5xl font-extrabold leading-none text-amber-800 md:text-6xl">
              {formatStat(stats.yearsExperience)}
            </p>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-900">
              Years of Experience
            </p>
          </div>

          <div className="flex w-full flex-col gap-2">
            <p className="font-display text-5xl font-extrabold leading-none text-amber-800 md:text-6xl">
              {formatStat(stats.projectsCompleted)}
            </p>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-900">
              Projects Completed
            </p>
          </div>

          <div className="flex w-full flex-col gap-2">
            <p className="font-display text-5xl font-extrabold leading-none text-amber-800 md:text-6xl">
              {formatStat(stats.buildingDisciplines)}
            </p>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-900">
              Building Disciplines
            </p>
          </div>
        </div>
      </div>

      <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-2">
        <div className="relative flex h-full flex-col overflow-hidden rounded-lg border border-stone-300 bg-white p-6 md:p-8">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-500/40 to-transparent" />
          <h2 className="font-display text-xl font-bold text-slate-900">Our Mission</h2>
          <p className="mt-4 flex-1 leading-relaxed text-slate-900">
            To deliver exceptional construction quality while maintaining transparent communication
            with every client. Our digital lifecycle management platform ensures real-time project
            visibility, structured accountability, and lasting confidence from foundation through
            final handover and beyond. We build with precision, trust, and innovation at every
            milestone.
          </p>
        </div>

        <div className="relative flex h-full flex-col overflow-hidden rounded-lg border border-stone-300 bg-white p-6 md:p-8">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-500/40 to-transparent" />
          <h2 className="font-display text-xl font-bold text-slate-900">Our Vision</h2>
          <p className="mt-4 flex-1 leading-relaxed text-slate-900">
            To be the premier benchmark of construction excellence and technological innovation
            across the industry. We envision luxury architecture and structural integrity uniting
            with cutting-edge lifecycle tracking to deliver absolute client confidence,
            transparency, and peace of mind at every stage of each project&apos;s evolution.
          </p>
        </div>
      </div>
    </div>
  );
}
