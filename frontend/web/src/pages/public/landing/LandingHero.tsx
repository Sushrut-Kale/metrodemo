import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUpRight, MapPin, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Hero3DMobilityScene } from '@/components/motion/LazyHero3DMobilityScene';
import { SplitHeadline } from '@/components/motion/StoryPrimitives';
import { Carousel } from '@/components/ui/Carousel';
import { ShimmerLink } from '@/components/ui/InteractionControls';
import { UI_COPY } from '@/lib/i18n';
import type { SupportedLocale } from '@/types/api';
import './landing.css';

const previews = [
  { id: 'street', title: 'A walk through Pune' },
  { id: 'network', title: 'Interactive mobility network' },
] as const;

const bandCount = 25;
const animationSeconds = 45;
const bandColorOrders = [
  ['purple', 'blue', 'green'],
  ['purple', 'green', 'blue'],
  ['green', 'purple', 'blue'],
  ['green', 'blue', 'purple'],
  ['blue', 'green', 'purple'],
  ['blue', 'purple', 'green'],
];
const auroraBands = Array.from({ length: bandCount }, (_, index) => {
  const band = index + 1;
  const [first, middle, last] = bandColorOrders[index % bandColorOrders.length];
  return {
    '--band-position': `${(index / (bandCount - 1)) * 100}%`,
    animationDuration: `${animationSeconds - (band * animationSeconds) / (2 * bandCount)}s`,
    animationDelay: `${(-band * animationSeconds) / bandCount}s`,
    backgroundImage: `linear-gradient(90deg, transparent, var(--aurora-${first}) 27%, var(--aurora-${middle}) 50%, var(--aurora-${last}) 73%, transparent)`,
  } as CSSProperties;
});

export function LandingHero({ locale }: { locale: SupportedLocale }) {
  const section = useRef<HTMLElement>(null);
  const [backgroundPaused, setBackgroundPaused] = useState(false);
  const copy = UI_COPY[locale];
  const backgroundAction = backgroundPaused ? 'Play background animation' : 'Pause background animation';

  useEffect(() => {
    let cancelled = false;
    let revert: (() => void) | undefined;
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      .then(([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !section.current) return;
        gsap.registerPlugin(ScrollTrigger);
        const media = gsap.matchMedia(section.current);
        media.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
          gsap.to('.landing-street-frame', {
            y: -24,
            ease: 'none',
            scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom top', scrub: true },
          });
          gsap.to('.landing-route-caption', {
            y: 18,
            ease: 'none',
            scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom top', scrub: true },
          });
        });
        revert = () => media.revert();
      })
      .catch(() => { /* The full hero is visible without animation. */ });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <section ref={section} className="landing-hero" aria-labelledby="landing-heading">
      <div className="landing-aurora" data-paused={backgroundPaused} aria-hidden="true">
        {auroraBands.map((style, index) => (
          <span key={index} className="landing-aurora-band" style={style} />
        ))}
      </div>
      <div className="landing-hero-inner">
        <div className="landing-hero-copy">
          <p className="landing-eyebrow"><span /> {copy.brandTagline}</p>
          <h1 id="landing-heading">
            <SplitHeadline text={copy.heroLine1} />
            <span className="landing-headline-accent">{copy.heroLine2}</span>
          </h1>
          <p className="landing-intro">{copy.heroSubtitle}</p>
          <div className="flex flex-wrap items-center gap-3">
            <ShimmerLink to="/demo">Try Civic Sandbox <ArrowUpRight size={19} aria-hidden="true" /></ShimmerLink>
            <Link to="/register" className="landing-secondary-link">{copy.joinCta}</Link>
          </div>
          <div className="landing-hero-controls">
            <a href="#how-it-works" className="landing-scroll-link"><ArrowDown size={15} aria-hidden="true" /> How it works</a>
            <button
              type="button"
              className="landing-aurora-control"
              aria-label={backgroundAction}
              title={backgroundAction}
              onClick={() => setBackgroundPaused((paused) => !paused)}
            >
              {backgroundPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            </button>
            <a className="landing-aurora-credit" href="https://codepen.io/sylvaingarnot" target="_blank" rel="noopener noreferrer">
              Background by @SylvainGarnot
            </a>
          </div>
        </div>

        <Carousel label="Pune preview" slides={previews} renderSlide={(preview) => (
          <div className="landing-visual" data-preview={preview.id}>
            <figure className="landing-street-frame" hidden={preview.id !== 'street'}>
              <img src="/pune-walk.webp" alt="" width={960} height={1200} fetchPriority="high" />
              <figcaption className="landing-route-caption">
                <MapPin size={20} aria-hidden="true" />
                <span><strong>Pune, Maharashtra</strong><small>Illustrative street scene</small></span>
              </figcaption>
            </figure>
            {preview.id === 'network' && <Hero3DMobilityScene heightClass="h-[250px] sm:h-[290px] xl:h-[350px]" />}
          </div>
        )} />
      </div>
    </section>
  );
}
