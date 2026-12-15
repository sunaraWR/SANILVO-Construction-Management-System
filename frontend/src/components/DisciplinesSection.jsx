import house from '../assets/disciplines/house.jpg';
import interior from '../assets/disciplines/interior.jpg';
import landscape from '../assets/disciplines/landscape.jpg';
import pool from '../assets/disciplines/pool.jpg';
import { Link } from 'react-router-dom';

const disciplines = [
  {
    title: 'Custom Builds',
    description: 'Complete luxury home and hotel construction',
    photo: house,
    position: '50% 50%',
    to: '/services',
  },
  {
    title: 'Interior Design',
    description: 'Modern interiors and space transformations',
    photo: interior,
    position: '50% 56%',
    to: '/services',
  },
  {
    title: 'Landscape Architecture',
    description: 'Outdoor spaces shaped around the site',
    photo: landscape,
    position: '50% 50%',
    to: '/services',
  },
  {
    title: 'Luxury Pool Installations',
    description: 'Infinity and spa pool installations',
    photo: pool,
    position: '50% 29%',
    to: '/services',
  },
];

export default function DisciplinesSection() {
  return (
    <section className="relative flex min-h-[500px] flex-col items-center justify-center overflow-hidden px-6 py-20 md:px-12 md:py-24">


      <div className="relative z-10 mb-10 w-full max-w-7xl text-center">
        <h2 className="section-title text-slate-900">Our disciplines</h2>
        <p className="page-lead text-slate-700 mx-auto text-center">
          Specialized construction services tailored to your vision
        </p>
      </div>

      <div className="relative z-10 grid w-full max-w-7xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {disciplines.map((item) => (
          <Link
            key={item.title}
            to={item.to}
            className="group relative flex flex-col overflow-hidden rounded-lg border border-white/10 bg-slate-900"
          >
            <img
              src={item.photo}
              style={{ objectPosition: item.position }}
              alt=""
              loading="lazy"
              className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="relative z-10 flex-1 border-t-2 border-amber-500 bg-slate-900 p-5 text-left">
              <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white">{item.description}</p>
            </div>
          </Link>
        ))}
      </div>
      <Link to="/inquiry?discipline=other" className="mt-8 border-b-2 border-amber-500 pb-1 font-semibold text-slate-900 hover:text-sanilvo-700">
        Other services &rarr;
      </Link>
    </section>
  );
}
