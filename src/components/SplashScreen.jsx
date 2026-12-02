import React from 'react';

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#0A5D5D] via-[#084C4C] to-[#042F2F] text-white">
      <div className="relative flex flex-col items-center animate-pulse">
        <img
          src="/logo.png"
          alt="Kalaikoodam Fibre"
          className="w-24 h-24 rounded-3xl shadow-2xl border-2 border-[#FFB703]/40 mb-5"
        />
        <h1 className="text-3xl font-extrabold tracking-tight">
          Kalaikoodam <span className="text-[#FFB703]">Fibre</span>
        </h1>
        <p className="text-xs uppercase tracking-[0.25em] text-teal-100 mt-2">
          Ecommerce · Inventory · Sales
        </p>
      </div>
      <div className="mt-10 w-44 h-1.5 bg-white/20 rounded-full overflow-hidden">
        <div className="h-full w-1/2 bg-gradient-to-r from-[#FFB703] to-[#FB8500] rounded-full animate-bounce" />
      </div>
    </div>
  );
}
