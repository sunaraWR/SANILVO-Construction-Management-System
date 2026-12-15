import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

import { useEffect, useId, useRef, useState } from 'react';

import { ChevronDown, Mail, Phone, MapPin } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

import ApiStatusBanner from '../ApiStatusBanner';

import SanilvoLogo from '../SanilvoLogo';

import SocialIcons from '../SocialIcons';



import StaffDashboardShell from './StaffDashboardShell';

import { DISCIPLINES, roleHome } from '../../utils/constants';



const publicLinks = [

  { to: '/', label: 'Home', end: true },

  { to: '/about', label: 'About Us' },

  { to: '/services', label: 'Services', hasDropdown: true },

  { to: '/projects', label: 'Portfolio' },

  { to: '/inquiry', label: 'Submit an Inquiry' },

  { to: '/track', label: 'Track Progress' },

  { to: '/contact', label: 'Contact' },

];



const disciplineEntries = Object.entries(DISCIPLINES);





function ServicesDropdown({ navLinkClass }) {

  const [open, setOpen] = useState(false);

  const rootRef = useRef(null);

  const menuId = useId();

  const location = useLocation();

  const servicesActive =

    location.pathname.startsWith('/services') ||

    (location.pathname.startsWith('/projects') && Boolean(new URLSearchParams(location.search).get('discipline')));



  useEffect(() => {

    setOpen(false);

  }, [location.pathname, location.search]);



  useEffect(() => {

    if (!open) return undefined;



    const onPointerDown = (event) => {

      if (rootRef.current && !rootRef.current.contains(event.target)) {

        setOpen(false);

      }

    };

    const onKeyDown = (event) => {

      if (event.key === 'Escape') setOpen(false);

    };



    document.addEventListener('pointerdown', onPointerDown);

    document.addEventListener('keydown', onKeyDown);

    return () => {

      document.removeEventListener('pointerdown', onPointerDown);

      document.removeEventListener('keydown', onKeyDown);

    };

  }, [open]);



  return (

    <div ref={rootRef} className="relative">

      <button

        type="button"

        aria-expanded={open}

        aria-haspopup="menu"

        aria-controls={menuId}

        onClick={() => setOpen((value) => !value)}

        className={`${navLinkClass({ isActive: servicesActive || open })} inline-flex items-center gap-1`}

      >

        Services

        <ChevronDown

          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}

          strokeWidth={2}

          aria-hidden

        />

      </button>



      {open && (

        <div

          id={menuId}

          role="menu"

          aria-label="Services"

          className="absolute left-0 top-full z-[60] pt-2"

        >

          <div className="min-w-[240px] overflow-hidden rounded-md border border-white/15 bg-slate-950 py-1.5 shadow-2xl shadow-black/50 ring-1 ring-black/40">

            <Link

              role="menuitem"

              to="/services"

              className="block border-b border-white/10 px-3.5 py-2.5 text-sm font-semibold text-amber-400 transition-colors hover:bg-white/5"

              onClick={() => setOpen(false)}

            >

              All Services

            </Link>

            {disciplineEntries.map(([key, label]) => (

              <Link

                key={key}

                role="menuitem"

                to={key === 'other' ? '/inquiry?discipline=other' : `/projects?discipline=${key}`}

                className="block px-3.5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-amber-500/15 hover:text-amber-300"

                onClick={() => setOpen(false)}

              >

                {label}

              </Link>

            ))}

          </div>

        </div>

      )}

    </div>

  );

}



function MobileServicesMenu({ linkClassName }) {

  const [open, setOpen] = useState(false);

  const location = useLocation();



  useEffect(() => {

    setOpen(false);

  }, [location.pathname, location.search]);



  return (

    <div className="shrink-0">

      <button

        type="button"

        aria-expanded={open}

        onClick={() => setOpen((value) => !value)}

        className={`${linkClassName} inline-flex items-center gap-0.5`}

      >

        Services

        <ChevronDown

          className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}

          aria-hidden

        />

      </button>

      {open && (

        <div className="absolute left-0 right-0 z-[60] mt-1 border-b border-white/10 bg-slate-950 px-4 py-2 shadow-xl">

          <div className="mx-auto flex max-w-7xl flex-col gap-0.5">

            <Link

              to="/services"

              className="rounded-md px-2 py-2 text-xs font-semibold text-amber-400"

              onClick={() => setOpen(false)}

            >

              All Services

            </Link>

            {disciplineEntries.map(([key, label]) => (

              <Link

                key={key}

                to={key === 'other' ? '/inquiry?discipline=other' : `/projects?discipline=${key}`}

                className="rounded-md px-2 py-2 text-xs font-medium text-slate-200 hover:bg-white/5 hover:text-amber-400"

                onClick={() => setOpen(false)}

              >

                {label}

              </Link>

            ))}

          </div>

        </div>

      )}

    </div>

  );

}



export default function PublicLayout() {

  const { isAuthenticated, user, logout } = useAuth();

  const location = useLocation();

  const isStaffPortal = location.pathname.startsWith('/dashboard');

  const isHome = location.pathname === '/';

  const dashboardHome = roleHome(user?.role);



  const headerClass = isStaffPortal
    ? 'sticky top-0 z-50 border-b border-sanilvo-300/25 bg-slate-950/55 backdrop-blur-xl'
    : 'public-nav absolute z-50';

  const navLinkClass = ({ isActive }) =>
    `whitespace-nowrap border-b-2 px-2 py-1.5 text-xs font-medium transition-colors xl:text-sm ${
      isActive
        ? 'border-amber-500 text-white'
        : 'border-transparent text-slate-200 hover:text-amber-500'
    }`;



  useEffect(() => {

    document.body.classList.toggle('staff-portal-bg', isStaffPortal);

    return () => document.body.classList.remove('staff-portal-bg');

  }, [isStaffPortal]);



  return (

    <div className="relative flex min-h-screen flex-col">

      

      <ApiStatusBanner />

      <header className={headerClass}>

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 lg:px-8">

          <Link to="/" className="relative z-10 shrink-0 overflow-hidden rounded-sm py-1">

            {isStaffPortal ? <SanilvoLogo size="sm" /> : (
              <span className="public-brand">
                <span aria-hidden="true" />
                Sanilvo Construction
              </span>
            )}

          </Link>



          <nav className="relative z-20 hidden items-center gap-0.5 lg:flex">

            {publicLinks.map((link) =>

              link.hasDropdown ? (

                <ServicesDropdown key={link.to} navLinkClass={navLinkClass} />

              ) : (

                <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>

                  {link.label}

                </NavLink>

              )

            )}

          </nav>



          <div className="flex shrink-0 items-center gap-2">

            {!isAuthenticated && (

              <Link

                to="/staff/login"

                className="staff-entry rounded-md border border-white/30 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:border-amber-500 hover:text-amber-500 lg:text-sm"

              >

                Staff Sign In

              </Link>

            )}

            {isAuthenticated && (

              <>

                {!isStaffPortal && (
                  <Link
                    to={dashboardHome}
                    className="hidden rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20 sm:inline-block lg:text-sm"
                  >
                    Dashboard
                  </Link>
                )}

                <Link
                  to={`${dashboardHome}/profile`}
                  className="hidden rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/50 hover:text-amber-300 sm:inline-block lg:text-sm"
                >
                  Profile
                </Link>

                <span className="hidden text-xs font-medium text-slate-300 sm:inline">
                  {user?.name}
                </span>

                <button
                  type="button"
                  onClick={logout}
                  className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-red-400/50 hover:text-red-300 lg:text-sm"
                >
                  Sign Out
                </button>

              </>

            )}

          </div>

        </div>



        <nav className="relative border-t border-white/10 px-4 py-1.5 lg:hidden">

          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto">

            {publicLinks.map((link) =>

              link.hasDropdown ? (

                <MobileServicesMenu

                  key={link.to}

                  linkClassName={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${

                    location.pathname.startsWith('/services') ||

                    (location.pathname.startsWith('/projects') &&

                      Boolean(new URLSearchParams(location.search).get('discipline')))

                      ? 'text-amber-500'

                      : 'text-slate-200'

                  }`}

                />

              ) : (

                <NavLink

                  key={link.to}

                  to={link.to}

                  end={link.end}

                  className={({ isActive }) =>

                    `whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${

                      isActive ? 'text-amber-500' : 'text-slate-200'

                    }`

                  }

                >

                  {link.label}

                </NavLink>

              )

            )}

            {!isAuthenticated && (

              <NavLink

                to="/staff/login"

                className="whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold text-amber-400"

              >

                Staff Sign In

              </NavLink>

            )}

            {isAuthenticated && !isStaffPortal && (

              <NavLink

                to={dashboardHome}

                className="whitespace-nowrap rounded-lg bg-amber-500/90 px-3 py-1.5 text-xs font-medium text-slate-950"

              >

                Dashboard

              </NavLink>

            )}

            {isAuthenticated && isStaffPortal && (

              <button

                type="button"

                onClick={logout}

                className="whitespace-nowrap rounded-md border border-white/20 px-2 py-1 text-xs font-medium text-slate-200"

              >

                Sign Out

              </button>

            )}

          </div>

        </nav>

      </header>



      {isStaffPortal && isAuthenticated ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <StaffDashboardShell>
            <Outlet />
          </StaffDashboardShell>
        </div>
      ) : (
        <main className={`public-content flex-1 text-slate-900 ${!isHome ? 'pt-28' : ''}`}>
          <Outlet />
        </main>
      )}

      {!(isStaffPortal && isAuthenticated) && (
      <footer className="relative z-10 border-t border-stone-800 bg-stone-950 text-stone-300">

        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">

          <div>

            <h4 className="text-xs font-bold uppercase tracking-widest text-white">

              Corporate Profile

            </h4>

            <p className="mt-4 text-sm leading-relaxed text-stone-200">

              Sanilvo Construction (Pvt) Ltd is a registered comprehensive building and design firm

              delivering custom builds, interior design, landscape architecture, and luxury pool

              installations across Sri Lanka.

            </p>

          </div>



          <div>

            <h4 className="text-xs font-bold uppercase tracking-widest text-white">

              Quick Navigation

            </h4>

            <ul className="mt-4 space-y-2.5 text-sm">

              {publicLinks.map((link) => (

                <li key={link.to}>

                  <Link

                    to={link.to}

                    className="text-stone-200 transition-colors hover:text-amber-400"

                  >

                    {link.label}

                  </Link>

                </li>

              ))}

            </ul>

          </div>



          <div>

            <h4 className="text-xs font-bold uppercase tracking-widest text-white">

              Client Portals

            </h4>

            <ul className="mt-4 space-y-3 text-sm">

              <li>

                <Link

                  to="/inquiry"

                  className="text-stone-200 transition-colors hover:text-amber-400"

                >

                  Submit an Inquiry

                </Link>

              </li>

              <li>

                <Link

                  to="/track"

                  className="text-stone-200 transition-colors hover:text-amber-400"

                >

                  Track Progress

                </Link>

              </li>

              <li>

                <Link

                  to="/staff/login"

                  className="text-stone-200 transition-colors hover:text-amber-400"

                >

                  Staff Sign In

                </Link>

              </li>

            </ul>

          </div>



          <div>

            <h4 className="text-xs font-bold uppercase tracking-widest text-white">

              Communication

            </h4>

            <ul className="mt-4 space-y-3 text-sm">

              <li className="flex items-start gap-2.5 text-stone-200">

                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" strokeWidth={1.5} />

                <span>126/7, Chithragala, Ambalanthota (Head Office)</span>

              </li>

              <li className="flex items-start gap-2.5 text-stone-200">

                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" strokeWidth={1.5} />

                <span>43/1, Navinna, Maharagama (2nd Branch)</span>

              </li>

              <li>

                <a

                  href="mailto:info@sanilvo.lk"

                  className="flex items-center gap-2.5 text-stone-200 transition-colors hover:text-amber-400"

                >

                  <Mail className="h-4 w-4 shrink-0 text-amber-500" strokeWidth={1.5} />

                  info@sanilvo.lk

                </a>

              </li>

              <li>

                <a

                  href="tel:+94773001749"

                  className="flex items-center gap-2.5 text-stone-200 transition-colors hover:text-amber-400"

                >

                  <Phone className="h-4 w-4 shrink-0 text-amber-500" strokeWidth={1.5} />

                  +94 77 3001749

                </a>

              </li>

            </ul>

            <SocialIcons

              className="mt-5"

              itemClassName="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-slate-400 transition-all hover:bg-zinc-800 hover:text-amber-500"

            />

          </div>

        </div>



        <div className="border-t border-stone-800 px-4 py-5 text-center lg:px-8">

          <p className="text-xs text-stone-300">

            © 2026 Sanilvo Construction (Pvt) Ltd. All rights reserved.

          </p>

          <p className="mt-2 text-[11px] leading-relaxed text-stone-300">

            Personal data collected through this platform is processed in accordance with the Sri

            Lanka Personal Data Protection Act No. 9 of 2022.

          </p>

        </div>

      </footer>
      )}

    </div>

  );

}


