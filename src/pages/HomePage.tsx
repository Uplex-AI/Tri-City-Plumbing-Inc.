import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Droplets,
  Flame,
  Home,
  Pause,
  Phone,
  Play,
  ShieldCheck,
  Snowflake,
  Users,
  Zap,
} from 'lucide-react';
import type { FaqItem, ServiceItem, SiteSettings } from '../shared/types';
import { IMAGE_ASSETS } from '../shared/routesCatalog';
import { sanitizeHref } from '../shared/validators';
import { trackPhoneClick } from '../lib/analytics';
import { useBookingModal } from '../components/BookingModalContext';
import { UrgencyGuide } from '../components/UrgencyGuide';
import { IntroVideoEmbed } from '../components/IntroVideoEmbed';
import { HeroEntrance, ScrollReveal, StaggerGroup, StaggerItem } from '../components/MotionPrimitives';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

interface HomePageProps {
  settings: SiteSettings;
  services: ServiceItem[];
  faqs: FaqItem[];
}

const CATEGORY_META = {
  plumbing: {
    icon: Droplets,
    iconBg: 'bg-sky-50 text-[#1C75BC]',
    fallbackTitle: 'Plumbing',
  },
  heating: {
    icon: Flame,
    iconBg: 'bg-orange-50 text-[#1C75BC]',
    fallbackTitle: 'Heating',
  },
  cooling: {
    icon: Snowflake,
    iconBg: 'bg-cyan-50 text-[#1C75BC]',
    fallbackTitle: 'Cooling',
  },
  electrical: {
    icon: Zap,
    iconBg: 'bg-amber-50 text-[#1C75BC]',
    fallbackTitle: 'Electrical',
  },
} as const;

export function HomePage({ settings, services, faqs }: HomePageProps) {
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoToggleSignal, setVideoToggleSignal] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const { openBookingModal } = useBookingModal();

  const coreServices = services.filter((service) => service.isFeatured).slice(0, 4);

  const homeFaqs = faqs.filter((f) => f.targetPage === 'home' || f.targetPage === 'all').slice(0, 6);

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: settings.legalName,
    url: typeof window !== 'undefined' ? window.location.origin : '',
    telephone: settings.phoneDisplay,
    email: settings.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '251 Arnold St',
      addressLocality: 'Kitchener',
      addressRegion: 'ON',
      postalCode: 'N2H 6E8',
      addressCountry: 'CA',
    },
    areaServed: ['Kitchener', 'Waterloo', 'Cambridge', 'Guelph'],
    sameAs: [settings.facebookUrl, settings.instagramUrl, settings.youtubeUrl, settings.yelpUrl].filter(Boolean),
  };

  return (
    <>
      <SeoHead
        title={`${settings.brandName} | 24/7 Plumbing in Kitchener, Waterloo, Cambridge & Guelph`}
        description={`${settings.foundedStatement}. ${settings.heroSupportingText} Call ${settings.phoneDisplay}.`}
        path="/"
        jsonLd={homeJsonLd}
      />

      {/* Section 1: Hero */}
      <section className="relative bg-[#111827] text-white overflow-hidden">
        <HeroLoop poster={settings.heroImageUrl || IMAGE_ASSETS.heroPoster} />
        <div className="absolute inset-0 home-hero-scrim" aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <HeroEntrance className="max-w-2xl space-y-6">
            <h1
              className="font-display font-bold tracking-tight leading-[1.08] text-balance"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.6rem)' }}
            >
              <span className="block text-white">{settings.heroHeadline}</span>
              <span className="block text-[#1C75BC] mt-1">{settings.heroHeadlineAccent}</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {settings.heroSupportingText}
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 pt-2 max-w-md sm:max-w-none">
              <a
                href={sanitizeHref(settings.phoneHref, 'tel:+18889818811')}
                onClick={() => trackPhoneClick('hero_primary_cta')}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2.5 min-h-[42px] px-3 sm:px-7 py-2.5 sm:py-3.5 rounded-lg bg-[#1C75BC] hover:bg-white text-white hover:text-[#155D96] font-semibold text-xs sm:text-base shadow-md transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{settings.heroPrimaryCtaLabel}</span>
              </a>

              <button
                type="button"
                onClick={() => openBookingModal({ source: 'hero_secondary_cta' })}
                className="group inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] px-3 sm:px-7 py-2.5 sm:py-3.5 rounded-lg bg-transparent border-2 border-[#7EB6E0] hover:border-[#1C75BC] hover:bg-[#1C75BC]/10 text-white font-semibold text-xs sm:text-base transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7EB6E0] group-hover:text-[#1C75BC] transition-colors duration-200 shrink-0" aria-hidden="true" />
                <span>{settings.heroSecondaryCtaLabel}</span>
              </button>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-200">
              <span className="inline-flex items-center gap-2">
                <Home className="w-4 h-4 text-[#1C75BC]" aria-hidden="true" />
                <span>{settings.foundedStatement}</span>
              </span>
              <span className="hidden sm:inline text-slate-500" aria-hidden="true">|</span>
              <span>{settings.openingHoursNote}</span>
              <span className="hidden sm:inline text-slate-500" aria-hidden="true">|</span>
              <span>NOVO Certified ProAdvantage Dealer</span>
            </div>
          </HeroEntrance>
        </div>
      </section>

      {/* Section 2: Company Introduction Video (Directly below Hero) */}
      <section className="py-14 sm:py-18 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <ScrollReveal className="lg:col-span-6">
              {settings.introYoutubeId ? (
                <IntroVideoEmbed
                  videoId={settings.introYoutubeId}
                  title={settings.introVideoTitle}
                  toggleSignal={videoToggleSignal}
                  onPlayingChange={setVideoPlaying}
                />
              ) : (
                <figure>
                  <img src={IMAGE_ASSETS.heroTeam} alt={settings.introVideoTitle} className="aspect-[4/5] w-full max-w-md rounded-2xl object-cover" />
                </figure>
              )}
            </ScrollReveal>

            <ScrollReveal delay={0.08} className="lg:col-span-6">
              <div className="rounded-2xl bg-[#F4F7FA] border border-slate-200/90 p-7 sm:p-9 space-y-5 shadow-xs">
                <div className="space-y-3">
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight leading-[1.15]">
                    {settings.introHeading}
                  </h2>
                  <p className="text-base sm:text-lg text-[#43464d] leading-relaxed">{settings.introBody}</p>
                </div>

                <ul className="space-y-3 pt-1">
                  <li className="flex items-center gap-3 text-base font-medium text-[#111827]">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>Division of Tri City Heating and Cooling Inc.</span>
                  </li>
                  <li className="flex items-center gap-3 text-base font-medium text-[#111827]">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>{settings.foundedStatement}</span>
                  </li>
                  <li className="flex items-center gap-3 text-base font-medium text-[#111827]">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>Available 24/7</span>
                  </li>
                </ul>

                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <Link
                    to="/about-us"
                    className="inline-flex items-center gap-1.5 text-base font-semibold text-[#155D96] hover:text-[#155D96] transition-colors group"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setVideoToggleSignal((n) => n + 1)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#43464d] hover:text-[#1C75BC] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white border border-slate-200 text-[#1C75BC]">
                      {videoPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                      )}
                    </span>
                    <span>{videoPlaying ? 'Pause video' : 'Watch intro video'}</span>
                  </button>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Section 3: Core Services */}
      <section className="py-16 sm:py-20 bg-gradient-to-br from-[#155D96] via-[#1C75BC] to-[#111827] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Plumbing for the house and the building
            </h2>
            <div className="home-section-rule home-section-rule--on-dark" aria-hidden="true" />
            <p className="mt-4 text-base text-blue-100">
              Drains, leaks, water heaters, and sump pumps from the Arnold St shop. The visit is quoted from what is failing.
            </p>
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {coreServices.map((svc) => {
              const meta = CATEGORY_META[svc.category];
              const Icon = meta.icon;
              return (
                <StaggerItem key={svc.id} className="h-full">
                  <Link
                    to={svc.slug}
                    className="home-card home-card--on-dark group h-full flex flex-col bg-white border border-white/15 shadow-lg overflow-hidden hover:border-[#1C75BC] hover:shadow-xl hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 ease-out"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                      <ResilientImage
                        src={svc.imageUrl}
                        alt={svc.name}
                        fallbackTitle={svc.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex items-center justify-center w-9 h-9 rounded-lg ${meta.iconBg}`}>
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <h3 className="font-display text-xl font-bold text-[#111827] group-hover:text-[#1C75BC] transition-colors">
                            {svc.name}
                          </h3>
                        </div>
                        <p className="text-sm text-[#43464d] leading-relaxed">{svc.shortDescription}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#155D96] group-hover:text-[#1C75BC] transition-colors">
                        <span>Explore</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>

      {/* Contained work panel: same footage as the hero, presented as a designed feature */}
      <section className="home-work-feature" aria-label="Residential plumbing work">
        <div className="home-work-feature__inner">
          <div className="home-work-feature__stage">
            <div className="home-work-feature__offset" aria-hidden="true" />
            <div className="home-cinematic home-work-feature__panel">
              <HeroLoop poster={IMAGE_ASSETS.heroPoster} />
              <div className="absolute inset-0 home-cinematic-scrim" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Customer Trust & Google Reviews */}
      <UrgencyGuide phoneDisplay={settings.phoneDisplay} phoneHref={settings.phoneHref} onBook={() => openBookingModal({ source: 'urgency_guide' })} />

      {/* Section 5: Featured Home Comfort Solutions */}
      <section className="py-16 sm:py-20 bg-gradient-to-br from-[#155D96] via-[#1C75BC] to-[#111827] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              More of the work
            </h2>
            <div className="home-section-rule home-section-rule--on-dark" aria-hidden="true" />
            <p className="mt-4 text-base text-blue-100">
              Water heaters, sump pumps, and NOVO water treatment. Same crew, same phone line.
            </p>
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StaggerItem>
              <Link
                to="/water-heaters"
                className="home-card home-card--on-dark group h-full block relative overflow-hidden border border-white/15 bg-white shadow-lg hover:border-[#1C75BC] hover:shadow-xl hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 ease-out"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <ResilientImage
                    src={IMAGE_ASSETS.cooling}
                    alt="Under-sink supply and drain work"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-display text-xl font-bold text-[#111827] group-hover:text-[#1C75BC] transition-colors">
                    Water Heaters
                  </h3>
                  <p className="text-sm text-[#43464d]">
                    Tank and tankless repair or replacement. Gas odour means leave and call the utility.
                  </p>
                </div>
              </Link>
            </StaggerItem>

            <StaggerItem>
              <Link
                to="/sump-pumps"
                className="home-card home-card--on-dark group h-full block relative overflow-hidden border border-white/15 bg-white shadow-lg hover:border-[#1C75BC] hover:shadow-xl hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 ease-out"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <ResilientImage
                    src={IMAGE_ASSETS.heroTeam}
                    alt="A technician arriving at a residence with a toolbox"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-display text-xl font-bold text-[#111827] group-hover:text-[#1C75BC] transition-colors">
                    Sump Pumps
                  </h3>
                  <p className="text-sm text-[#43464d]">
                    A rising pit is an emergency. A noisy pump that is still keeping up can be booked.
                  </p>
                </div>
              </Link>
            </StaggerItem>

            <StaggerItem>
              <Link
                to="/water-treatment"
                className="home-card home-card--on-dark group h-full block relative overflow-hidden border border-white/15 bg-white shadow-lg hover:border-[#1C75BC] hover:shadow-xl hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 ease-out"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <ResilientImage
                    src={IMAGE_ASSETS.heating}
                    alt="Under-sink plumbing used on the water-treatment card"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-display text-xl font-bold text-[#111827] group-hover:text-[#1C75BC] transition-colors">
                    NOVO Water Treatment
                  </h3>
                  <p className="text-sm text-[#43464d]">
                    Certified ProAdvantage Dealer. Softeners and filters are recommended after a visit, not from this page.
                  </p>
                </div>
              </Link>
            </StaggerItem>
          </StaggerGroup>
        </div>
      </section>

      {/* Section 6: Why call this shop */}
      <section className="py-16 sm:py-20 bg-[#F4F7FA] border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
              Why people call this shop
            </h2>
            <div className="home-section-rule" aria-hidden="true" />
          </ScrollReveal>

          <ScrollReveal className="mb-10 overflow-hidden rounded-lg border border-slate-200">
            <ResilientImage
              src={IMAGE_ASSETS.teamVan}
              alt="A technician arriving at a residence with a toolbox"
              className="w-full h-44 sm:h-56 lg:h-64 object-cover object-[center_42%]"
            />
          </ScrollReveal>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
            <StaggerItem className="h-full">
              <div className="home-card h-full bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-[#155D96]/45 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-md transition-all duration-300 ease-out">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#155D96] flex items-center justify-center">
                      <Users className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">01</span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-lg font-bold text-[#111827]">Locally owned</h3>
                    <p className="text-sm text-[#43464d] leading-relaxed">
                      Nick DiLello owns and operates the company from 251 Arnold St in Kitchener.
                    </p>
                  </div>
                </div>
                <p className="pt-3.5 border-t border-slate-100 text-xs font-semibold text-[#155D96]">
                  Arnold St shop
                </p>
              </div>
            </StaggerItem>

            <StaggerItem className="h-full">
              <div className="home-card h-full bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-[#155D96]/45 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-md transition-all duration-300 ease-out">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#155D96] flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">02</span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-lg font-bold text-[#111827]">24/7 emergency line</h3>
                    <p className="text-sm text-[#43464d] leading-relaxed">
                      Active leaks and sewage backups should be a phone call, not only a form.
                    </p>
                  </div>
                </div>
                <p className="pt-3.5 border-t border-slate-100 text-xs font-semibold text-[#155D96]">
                  1-888-981-8811
                </p>
              </div>
            </StaggerItem>

            <StaggerItem className="h-full">
              <div className="home-card h-full bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-[#155D96]/45 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-md transition-all duration-300 ease-out">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#155D96] flex items-center justify-center">
                      <Award className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">03</span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-lg font-bold text-[#111827]">NOVO dealer</h3>
                    <p className="text-sm text-[#43464d] leading-relaxed">
                      Certified ProAdvantage Dealer for softeners and filtration. No lab result is invented here.
                    </p>
                  </div>
                </div>
                <p className="pt-3.5 border-t border-slate-100 text-xs font-semibold text-[#155D96]">
                  Water treatment
                </p>
              </div>
            </StaggerItem>

            <StaggerItem className="h-full">
              <div className="home-card h-full bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-[#155D96]/45 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-md transition-all duration-300 ease-out">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#155D96] flex items-center justify-center">
                      <Zap className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400">04</span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-lg font-bold text-[#111827]">Four cities</h3>
                    <p className="text-sm text-[#43464d] leading-relaxed">
                      Kitchener, Waterloo, Cambridge, and Guelph. Houses and commercial buildings.
                    </p>
                  </div>
                </div>
                <p className="pt-3.5 border-t border-slate-100 text-xs font-semibold text-[#155D96]">
                  Waterloo &amp; Wellington
                </p>
              </div>
            </StaggerItem>
          </StaggerGroup>
        </div>
      </section>

      {/* Section 7: Service Areas Banner */}
      <section className="relative bg-[#141a22] text-white overflow-hidden">
        <ResilientImage
          src={settings.serviceAreasImageUrl || IMAGE_ASSETS.serviceAreas}
          alt="A technician arriving for a residential plumbing call"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#11161d]/92 via-[#11161d]/80 to-[#11161d]/65"
          aria-hidden="true"
        />
        <ScrollReveal className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-2 max-w-3xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {settings.serviceAreasHeadline}
            </h2>
            <p className="text-sm sm:text-base text-slate-200">{settings.serviceAreasSubheadline}</p>
          </div>
          <Link
            to="/service-areas"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#1C75BC] hover:bg-[#155D96] text-white font-semibold text-sm shadow-md transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            <span>Explore all service areas</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </ScrollReveal>
      </section>

      {/* Section 8: Frequently Asked Questions */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
              Frequently Asked Questions
            </h2>
            <div className="home-section-rule" aria-hidden="true" />
          </ScrollReveal>

          <ScrollReveal delay={0.05}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {homeFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="rounded-lg border border-slate-200 border-l-[3px] border-l-[#1C75BC] bg-[#fafafa] overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#111827] hover:bg-slate-100/70 transition-colors cursor-pointer"
                    >
                      <span className="text-base">{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#43464d] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden border-t border-slate-200/70 bg-white"
                        >
                          <div className="px-6 pb-5 pt-3 text-sm text-[#43464d] leading-relaxed">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Section 9: Final Call to Action */}
      <section className="relative bg-[#141a22] text-white overflow-hidden border-t border-slate-800">
        <ResilientImage
          src={IMAGE_ASSETS.cooling}
          alt="Call Tri City Plumbing today"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#11161d]/95 via-[#11161d]/85 to-[#11161d]/90"
          aria-hidden="true"
        />
        <ScrollReveal className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {settings.finalCtaHeadline}
            </h2>
            <p className="text-lg font-semibold text-[#1C75BC]">{settings.finalCtaSubheadline}</p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 w-full md:w-auto shrink-0">
            <a
              href={sanitizeHref(settings.phoneHref, 'tel:+18889818811')}
              onClick={() => trackPhoneClick('bottom_cta')}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] px-3 sm:px-7 py-2.5 sm:py-3.5 rounded-lg bg-[#1C75BC] hover:bg-white text-white hover:text-[#155D96] font-semibold text-xs sm:text-base transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>Call {settings.phoneDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => openBookingModal({ source: 'bottom_cta' })}
              className="group inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] px-3 sm:px-6 py-2.5 sm:py-3.5 rounded-lg bg-transparent border-2 border-[#7EB6E0] hover:border-[#1C75BC] hover:bg-[#1C75BC]/10 text-white font-semibold text-xs sm:text-base transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7EB6E0] group-hover:text-[#1C75BC] transition-colors duration-200 shrink-0" aria-hidden="true" />
              <span>Book An Appointment</span>
            </button>
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}

function HeroLoop({ poster }: { poster: string }) {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduce(media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, []);

  return (
    <>
      <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {reduce ? null : (
        <video
          className="hero-motion-video absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          poster={poster}
          aria-hidden="true"
        >
          <source src={IMAGE_ASSETS.heroVideo} type="video/mp4" />
        </video>
      )}
    </>
  );
}
