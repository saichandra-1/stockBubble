'use client';

import StockBubbles from '@/components/StockBubbles';
import { useState } from 'react';

export default function Home() {
  const [isLiveData, setIsLiveData] = useState(true);

  return (
    <div className="w-full h-screen overflow-hidden">
      <header className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-gray-950 via-gray-900/80 to-transparent p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* App logo - bubble style */}
            <div className="relative h-10 w-10 rounded-full bg-gradient-to-br from-emerald-400 via-sky-500 to-blue-600 flex items-center justify-center shadow-lg shadow-emerald-500/40 ring-2 ring-emerald-300/60">
              <span className="text-xs font-bold text-white tracking-wide">N50</span>
              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-400 shadow-md shadow-emerald-400/60" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Nifty 50 Bubbles</h1>
              <p className={`text-xs mt-1 flex items-center gap-1 ${isLiveData ? 'text-emerald-400' : 'text-amber-400'}`}>
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isLiveData ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${isLiveData ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                </span>
                {isLiveData ? 'Live data from Yahoo Finance' : 'Demo data (Yahoo Finance unavailable)'}
              </p>
            </div>
          </div>
          <div className="flex gap-4 text-sm text-gray-300">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
              <span>Positive</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span>Negative</span>
            </div>
          </div>
        </div>
        <p className="text-gray-400 text-sm mt-3">Drag bubbles to move the market • Hover for details • Size = Market Cap</p>
      </header>
      <StockBubbles onDataSourceChange={setIsLiveData} />
    </div>
  );
}
