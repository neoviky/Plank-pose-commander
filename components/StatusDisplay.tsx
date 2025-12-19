import React from 'react';
import { AppState, TimerConfig } from '../types';

interface StatusDisplayProps {
  state: AppState;
  timeLeft: number;
  currentSet: number;
  config: TimerConfig;
}

export const StatusDisplay: React.FC<StatusDisplayProps> = ({ state, timeLeft, currentSet, config }) => {
  const getLabel = () => {
    switch(state) {
      case AppState.IDLE: return "AWAITING ORDERS";
      case AppState.INITIALIZING: return "ESTABLISHING UPLINK...";
      case AppState.WARMUP: return "PREPARE TO ENGAGE";
      case AppState.WORK: return `MAINTAIN POSITION`;
      case AppState.REST: return "RECOVER";
      case AppState.COMPLETE: return "MISSION COMPLETE";
      default: return "";
    }
  };

  const getSubLabel = () => {
    if (state === AppState.WORK) return `ROUND ${currentSet} OF ${config.totalSets}`;
    if (state === AppState.REST) return `PREPARE FOR ROUND ${currentSet + 1}`;
    return "";
  };

  // Calculate percentage for progress circle
  let maxTime = 1;
  if (state === AppState.WARMUP) maxTime = config.warmupSeconds;
  if (state === AppState.WORK) maxTime = config.workSeconds;
  if (state === AppState.REST) maxTime = config.restSeconds;
  
  // Ensure we don't divide by zero and clamp values
  const safeTimeLeft = Math.max(0, timeLeft);
  const percentage = Math.min(100, Math.max(0, (safeTimeLeft / maxTime) * 100));
  
  const strokeDash = 2 * Math.PI * 120; // 120 is radius
  const strokeOffset = strokeDash - (percentage / 100) * strokeDash;

  const isWarning = safeTimeLeft <= 10 && state !== AppState.IDLE && state !== AppState.COMPLETE;

  return (
    <div className="relative flex flex-col items-center justify-center p-8 w-full max-w-md mx-auto select-none">
      {/* HUD Circle */}
      <div className="relative w-80 h-80 flex items-center justify-center">
        {/* Outer Ring */}
        <div className="absolute inset-0 border-4 border-[#003b00] rounded-full opacity-50 border-dashed animate-[spin_12s_linear_infinite]"></div>
        
        {/* Progress SVG */}
        <svg className="absolute inset-0 w-full h-full -rotate-90 transform" viewBox="0 0 260 260">
           {/* Background Track */}
           <circle
            cx="130"
            cy="130"
            r="120"
            fill="transparent"
            stroke="#002200"
            strokeWidth="8"
          />
          {/* Active Progress - Removed transition for instant sync */}
          <circle
            cx="130"
            cy="130"
            r="120"
            fill="transparent"
            stroke={isWarning ? "#ff3333" : "#00ff41"}
            strokeWidth="8"
            strokeDasharray={strokeDash}
            strokeDashoffset={strokeOffset}
            strokeLinecap="butt" 
          />
        </svg>

        {/* Center Text */}
        <div className="absolute flex flex-col items-center z-10">
            <span className={`text-8xl font-military tabular-nums leading-none tracking-tighter ${isWarning ? 'text-red-500' : 'text-[#00ff41]'}`}>
              {Math.ceil(safeTimeLeft)}
            </span>
            <span className="text-xs tracking-[0.3em] mt-2 text-green-700">SECONDS</span>
        </div>
      </div>

      {/* Text Info */}
      <div className="mt-8 text-center space-y-2 h-20">
        <h2 className={`text-3xl font-bold tracking-widest ${state === AppState.WORK ? 'text-[#00ff41]' : 'text-gray-400'}`}>
          {getLabel()}
        </h2>
        {getSubLabel() && (
          <p className="text-sm text-green-800 tracking-[0.5em] font-bold border-t border-green-900 pt-2 inline-block">
            {getSubLabel()}
          </p>
        )}
      </div>
    </div>
  );
};