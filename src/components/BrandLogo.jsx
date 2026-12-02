import React from 'react';

export default function BrandLogo({ size = 40, showTitle = true, subtitle = '', lightText = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/logo.png"
        alt="Kalaikoodam Fibre Logo"
        style={{ width: size, height: size }}
        className="rounded-xl object-contain shadow-sm shrink-0 bg-[#0A5D5D]"
      />
      {showTitle && (
        <div className="leading-tight">
          <div
            className={`font-bold tracking-tight ${
              lightText ? 'text-white' : 'text-[#0A5D5D] dark:text-white'
            }`}
            style={{ fontSize: size >= 48 ? '1.25rem' : '1.05rem' }}
          >
            Kalaikoodam <span className="text-[#FFB703]">Fibre</span>
          </div>
          {subtitle && (
            <div className={`text-[11px] font-medium ${lightText ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'}`}>
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
