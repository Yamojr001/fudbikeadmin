'use client';

export function BikeLoader({
  label = 'Loading...',
}: {
  label?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-6">
      <div className="relative w-32 h-14 overflow-hidden">
        {/* Moving road track dashes */}
        <svg
          viewBox="0 0 128 56"
          className="w-full h-full"
          fill="none"
          aria-hidden="true"
        >
          <style>{`
            @keyframes fudRoadScroll {
              0% { transform: translateX(0px); }
              100% { transform: translateX(-24px); }
            }
            @keyframes fudBikeGlide {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-2.2px); }
            }
            @keyframes fudWheelSpin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
            .fud-road-track { animation: fudRoadScroll 0.55s linear infinite; }
            .fud-bike-body { animation: fudBikeGlide 0.9s ease-in-out infinite; }
          `}</style>

          {/* Moving road dashes */}
          <g className="fud-road-track" stroke="#D1DDD5" strokeWidth="2.5" strokeLinecap="round">
            <line x1="4" y1="48" x2="18" y2="48" />
            <line x1="28" y1="48" x2="42" y2="48" />
            <line x1="52" y1="48" x2="66" y2="48" />
            <line x1="76" y1="48" x2="90" y2="48" />
            <line x1="100" y1="48" x2="114" y2="48" />
            <line x1="124" y1="48" x2="138" y2="48" />
          </g>

          {/* Animated FUD Campus Bike */}
          <g className="fud-bike-body">
            {/* Rear wheel */}
            <circle cx="42" cy="39" r="7.5" stroke="#0F4D2A" strokeWidth="2.8" />
            <circle cx="42" cy="39" r="2" fill="#F59E0B" />
            {/* Front wheel */}
            <circle cx="84" cy="39" r="7.5" stroke="#0F4D2A" strokeWidth="2.8" />
            <circle cx="84" cy="39" r="2" fill="#F59E0B" />
            {/* Chassis & frame */}
            <path
              d="M42 39 L56 26 L73 26 L84 39 M56 26 L61 39 L73 26"
              stroke="#0F4D2A"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Seat & fuel tank */}
            <path
              d="M46 25 L58 25"
              stroke="#0B3B20"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M60 24 L72 22"
              stroke="#F59E0B"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Handlebar & headlight */}
            <path
              d="M73 26 L77 17 L83 17"
              stroke="#0F4D2A"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="84" cy="22" r="2.6" fill="#F59E0B" />
          </g>
        </svg>
      </div>
      {label && (
        <p className="text-sm font-medium text-on-surface-variant">{label}</p>
      )}
    </div>
  );
}
