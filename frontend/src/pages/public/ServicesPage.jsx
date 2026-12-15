import { Link } from 'react-router-dom';
import ServiceReviewGallery from '../../components/ServiceReviewGallery';
import { DISCIPLINES } from '../../utils/constants';
const services = [
  {
    key: 'custom_build',
    desc: 'Complete custom builds from architectural planning through to handover. We manage every phase of your dream residence.',
    features: ['Architectural design', 'Structural engineering', 'Premium finishes', 'Smart home integration'],
  },
  {
    key: 'renovation',
    desc: 'Transform existing spaces with interior design that preserves character while adding modern functionality.',
    features: ['Interior redesign', 'Premium finishes', 'Lighting & fixtures', 'Space optimization'],
  },
  {
    key: 'landscaping',
    desc: 'Create stunning outdoor environments with native plants, water features, and hardscape design.',
    features: ['Garden design', 'Irrigation systems', 'Outdoor lighting', 'Terrace & pathways'],
  },
  {
    key: 'luxury_pool',
    desc: 'Design and build infinity pools, spa areas, and integrated pool landscapes for luxury properties.',
    features: ['Infinity edge pools', 'Spa integration', 'Pool automation', 'Landscape surrounds'],
  },
];

export default function ServicesPage() {
  return (
    <>
      <div className="page-shell space-y-12">
        <div className="max-w-2xl">
          <h1 className="section-title text-slate-900">Our Services</h1>
          <p className="page-lead text-slate-900">
            Select a discipline to explore our specialized construction capabilities.
          </p>
        </div>
        {services.map((service) => (
          <div
            key={service.key}
            id={service.key}
            className="scroll-mt-24 space-y-6 rounded-lg border border-stone-300 bg-white p-8 text-slate-900 shadow-sm md:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="section-subtitle text-slate-900">
                  {DISCIPLINES[service.key]}
                </h2>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-700">{service.desc}</p>
              </div>
              <Link to={`/projects?discipline=${service.key}`} className="rounded-md bg-amber-500 px-5 py-3 font-semibold text-slate-950 hover:bg-amber-400 text-sm">
                View Portfolio →
              </Link>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {service.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="font-bold text-amber-800">✓</span> {f}
                </li>
              ))}

            </ul>
            <ServiceReviewGallery discipline={service.key} />
          </div>
        ))}
        <section id="other" className="flex flex-wrap items-center justify-between gap-6 rounded-lg bg-sanilvo-100 p-8 md:p-10">
          <div>
            <h2 className="section-subtitle text-slate-900">{DISCIPLINES.other}</h2>
            <p className="mt-2 max-w-2xl text-slate-700">Need a service outside these categories? Tell us what you have in mind.</p>
          </div>
          <Link to="/inquiry?discipline=other" className="rounded-md bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400">
            Describe your project
          </Link>
        </section>
      </div>
    </>
  );
}