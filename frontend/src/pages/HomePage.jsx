import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import LandingStory from '../landing/LandingStory';
import SunsetBackdrop from '../landing/SunsetBackdrop';
import Approach from '../landing/sections/Approach';
import ClosingCta from '../landing/sections/ClosingCta';
import DemoAccess from '../landing/sections/DemoAccess';
import DemoStudio from '../landing/sections/DemoStudio';
import Features from '../landing/sections/Features';
import Workflow from '../landing/sections/Workflow';

export default function HomePage() {
  const pageRef = useRef(null);

  // Reveal the light sections as they scroll into view.
  useEffect(() => {
    const targets = pageRef.current.querySelectorAll('[data-sunset-reveal]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.03, rootMargin: '0px 0px -20px 0px' }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <LandingStory />
      <div ref={pageRef} className="relative isolate">
        <SunsetBackdrop />
        <div
          id="after-story"
          className="mx-auto max-w-7xl scroll-mt-[74px] space-y-24 py-20 sm:space-y-32 sm:py-28"
        >
          <DemoAccess />
          <DemoStudio />
          <Workflow />
          <Approach />
          <Features />
          <ClosingCta />
        </div>
        <footer className="-mx-4 -mb-8 flex flex-col items-center justify-between gap-4 bg-brand-obsidian px-8 py-6 text-sm text-slate-300 sm:-mx-8 sm:-mb-12 sm:flex-row lg:-mx-12">
          <p>
            <span className="font-extrabold text-white">BrandCheck</span> •
            Polished before Published
          </p>
          <nav className="flex items-center gap-6" aria-label="Footer">
            <NavLink
              to="/?login=true"
              className="focus-ring rounded hover:text-white"
            >
              Sign in
            </NavLink>
            <NavLink
              to="/signup"
              className="focus-ring rounded hover:text-white"
            >
              Create workspace
            </NavLink>
          </nav>
        </footer>
      </div>
    </>
  );
}
