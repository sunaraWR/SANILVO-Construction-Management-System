import { Link } from 'react-router-dom';

export default function TrackProgressCTA() {
  return (
    <section className="relative flex min-h-[360px] items-center justify-center overflow-hidden px-6 py-20 md:px-12 md:py-24">
      <div className="absolute inset-0 z-0 bg-sanilvo-300" />

      <div className="relative z-10 mx-auto w-full max-w-3xl space-y-5  p-8 text-center md:p-12">
        <h2 className="section-title text-slate-900">
          Track your build in real time
        </h2>

        <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-800">
          Active clients can enter their inquiry reference ID to view live milestone progress, site
          updates, and photo feeds — no account registration required.
        </p>

        <div className="pt-2">
          <Link
            to="/track"
            className="inline-block rounded-md border border-amber-600 bg-amber-500 px-7 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            Track My Project
          </Link>
        </div>
      </div>
    </section>
  );
}
