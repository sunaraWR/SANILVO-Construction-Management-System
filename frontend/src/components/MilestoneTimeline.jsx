import { PHASE_LABELS, PROJECT_PHASES } from '../utils/constants';

/**
 * Shared milestone tracker — amber brand tone for public + staff dark glass UI.
 */
export default function MilestoneTimeline({ currentPhase, tone = 'amber' }) {
  const currentIndex = PROJECT_PHASES.indexOf(currentPhase);
  const progressPercent = Math.round((currentIndex / (PROJECT_PHASES.length - 1)) * 100);
  const amber = tone !== 'sanilvo';

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between text-sm">
        <span className={`font-medium ${amber ? 'text-amber-400' : 'text-sanilvo-700'}`}>
          Current phase: {PHASE_LABELS[currentPhase] || currentPhase}
        </span>
        <span className={amber ? 'text-slate-400' : 'text-stone-700'}>
          Step {currentIndex + 1} of {PROJECT_PHASES.length} · {progressPercent}% complete
        </span>
      </div>
      <div className="relative flex items-center justify-between">
        <div
          className={`absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 ${
            amber ? 'bg-white/15' : 'bg-stone-200'
          }`}
        />
        <div
          className={`absolute left-0 top-1/2 h-1 -translate-y-1/2 transition-all duration-500 ${
            amber ? 'bg-amber-500' : 'bg-sanilvo-500'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
        {PROJECT_PHASES.map((phase, index) => {
          const isComplete = index <= currentIndex;
          const isCurrent = index === currentIndex;
          return (
            <div key={phase} className="relative z-10 flex flex-col items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                  isCurrent
                    ? amber
                      ? 'border-amber-400 bg-amber-500 text-slate-950 ring-4 ring-amber-500/25'
                      : 'border-sanilvo-600 bg-sanilvo-600 text-white ring-4 ring-sanilvo-200'
                    : isComplete
                      ? amber
                        ? 'border-amber-500 bg-amber-500 text-slate-950'
                        : 'border-sanilvo-500 bg-sanilvo-500 text-white'
                      : amber
                        ? 'border-white/20 bg-slate-950/60 text-slate-500'
                        : 'border-stone-300 bg-white text-stone-700'
                }`}
              >
                {index + 1}
              </div>
              <span
                className={`mt-2 hidden text-center text-xs sm:block ${
                  isCurrent
                    ? amber
                      ? 'font-bold text-amber-400'
                      : 'font-bold text-sanilvo-700'
                    : amber
                      ? 'text-slate-400'
                      : 'text-stone-700'
                }`}
              >
                {PHASE_LABELS[phase]}
              </span>
            </div>
          );
        })}
      </div>
      <p className={`mt-3 text-xs ${amber ? 'text-slate-500' : 'text-stone-700'}`}>
        Progress updates when Sanilvo staff change the project milestone — it does not auto-fill over
        time.
      </p>
    </div>
  );
}
