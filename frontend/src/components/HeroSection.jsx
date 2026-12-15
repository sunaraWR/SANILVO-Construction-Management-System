import BackgroundSlideshow from './BackgroundSlideshow';
import { Link } from 'react-router-dom';

export default function HeroSection() {
  return (
    <section className="grid bg-slate-900 text-white lg:grid-cols-[minmax(0,43fr)_minmax(0,57fr)]">
      <div className="flex items-center min-w-0 px-[6vw] pb-12 pt-36 lg:min-h-[calc(70vh+7rem)] lg:pr-10 lg:pt-40">
        <div className="space-y-6">
          <p className="border-l-4 border-amber-500 pl-3 text-sm font-semibold uppercase tracking-widest text-amber-400">
            Sanilvo Construction
          </p>

          <h1 className="font-display text-4xl font-semibold leading-[1.1] text-white md:text-5xl lg:text-6xl">
            Building excellence
            <span className="mt-1 block text-sanilvo-300">across Sri Lanka</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-stone-50 md:text-lg">
            Custom builds, interiors, landscapes, and luxury pools — with clear Project ID tracking
            for every active job.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/inquiry"
              className="rounded-md bg-amber-500 px-7 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              Submit an Inquiry
            </Link>
            <Link
              to="/projects"
              className="rounded-md border border-sanilvo-300 px-7 py-3.5 text-sm font-medium text-white transition hover:bg-sanilvo-300 hover:text-slate-950"
            >
              View Our Work
            </Link>
          </div>
        </div>
      </div>
      <BackgroundSlideshow intervalMs={5000} className="relative aspect-video w-full lg:aspect-auto lg:self-stretch" />
    </section>
  );
}
