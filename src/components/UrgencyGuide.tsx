import { useState } from 'react';
import { URGENCY_OPTIONS, getUrgencyGuide, type UrgencyKind } from '../shared/urgency';

export function UrgencyGuide({ phoneDisplay, phoneHref, onBook }: { phoneDisplay: string; phoneHref: string; onBook: () => void }) {
  const [kind, setKind] = useState<UrgencyKind | null>(null);
  const guide = kind ? getUrgencyGuide(kind) : null;

  return (
    <section id="urgency-guide" className="py-16 sm:py-20 bg-white border-t border-slate-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold tracking-[0.14em] text-[#155D96] uppercase">Free sample</p>
        <h2 className="mt-2 font-display text-3xl font-semibold text-balance text-[#111827] sm:text-4xl">
          Plumbing Urgency &amp; Pre-Visit Prep Guide
        </h2>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#4B5563]">
          Pick what is happening. You will see immediately whether it is an emergency, how to shut the water off safely, and what the technician checks on arrival. No form required.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {URGENCY_OPTIONS.map((option) => {
            const selected = option.kind === kind;
            return (
              <button
                key={option.kind}
                type="button"
                aria-pressed={selected}
                onClick={() => setKind(option.kind)}
                className={`rounded-2xl border px-3 py-3 text-left ${
                  selected ? 'border-[#1C75BC] bg-[#F4F7FA]' : 'border-[#E6EDF3] bg-white hover:border-[#1C75BC]'
                }`}
              >
                <span className="block text-sm font-semibold text-[#111827]">{option.label}</span>
                <span className="mt-1 block text-xs leading-snug text-[#4B5563]">{option.hint}</span>
              </button>
            );
          })}
        </div>
        {guide ? (
          <div className="mt-6 grid gap-6 border-t border-[#E6EDF3] pt-6 lg:grid-cols-[0.8fr_1.1fr_1.1fr]">
            <div>
              <p
                className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
                  guide.emergency === 'yes'
                    ? 'bg-[#111827] text-white'
                    : guide.emergency === 'conditional'
                      ? 'bg-[#E8F3FB] text-[#155D96]'
                      : 'bg-[#F4F7FA] text-[#111827]'
                }`}
              >
                {guide.emergencyLabel}
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#111827]">{guide.summary}</p>
              {guide.emergency !== 'no' ? (
                <a href={phoneHref} className="mt-4 inline-flex text-sm font-semibold text-[#155D96] underline-offset-4 hover:underline">
                  Call {phoneDisplay}
                </a>
              ) : (
                <button type="button" onClick={onBook} className="mt-4 text-sm font-semibold text-[#155D96] underline-offset-4 hover:underline">
                  Book An Appointment
                </button>
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-wide text-[#111827] uppercase">Safe shut-off</h3>
              <ol className="mt-3 space-y-3 text-sm leading-relaxed text-[#374151]">
                {guide.shutoff.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-wide text-[#111827] uppercase">What the technician checks</h3>
              <ul className="mt-3 space-y-3 text-sm leading-relaxed text-[#374151]">
                {guide.technicianChecks.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
