import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppState } from './types';
import { WORKOUT_CONFIG } from './constants';
import { AudioService } from './services/audioService';
import { generateSpeech, generatePumpUpText, generateRestText } from './services/geminiService';
import { StatusDisplay } from './components/StatusDisplay';
import { TacticalButton } from './components/TacticalButton';

const App: React.FC = () => {
  // UI State (for rendering only)
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [debugLog, setDebugLog] = useState<string[]>([]);
  
  // Logic Refs (Single Source of Truth for the Loop)
  const requestRef = useRef<number | null>(null);
  const endTimeRef = useRef<number>(0);
  const stateRef = useRef<AppState>(AppState.IDLE);
  const currentSetRef = useRef<number>(1);
  const lastSpeechSecRef = useRef<number>(-1);
  
  // Services & Assets
  const audioService = useRef(AudioService.getInstance());
  const nextPhaseAudio = useRef<AudioBuffer | null>(null);
  const isPreFetching = useRef(false);

  // --- Helpers ---
  const log = (msg: string) => {
    // console.log(msg); // Uncomment for console debugging
    setDebugLog(prev => [msg, ...prev].slice(0, 3));
  };

  const playLocalTone = useCallback(() => {
    audioService.current.playTone(800, 0.05, 'square');
  }, []);

  const playBuffer = useCallback((buffer: AudioBuffer | null) => {
    if (!buffer) return;
    audioService.current.playBuffer(buffer);
  }, []);

  const speakNative = useCallback((text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.2;
    utterance.pitch = 1.0;
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Google US English'));
    if (femaleVoice) utterance.voice = femaleVoice;
    window.speechSynthesis.speak(utterance);
  }, []);

  // --- Audio Pre-fetching ---
  const prepareNextPhaseAudio = useCallback(async (nextState: AppState, nextSetNum: number) => {
    if (isPreFetching.current) return;
    isPreFetching.current = true;
    
    try {
        let text = "";
        if (nextState === AppState.WORK) {
           text = `Round ${nextSetNum}. Position. Go!`;
        } else if (nextState === AppState.REST) {
           const restTxt = await generateRestText();
           text = restTxt;
        } else if (nextState === AppState.COMPLETE) {
           text = "Mission Accomplished. Outstanding work soldier.";
        }
    
        if (text) {
            const b64 = await generateSpeech(text);
            if (b64) {
                nextPhaseAudio.current = await audioService.current.decodeAudioData(b64);
            }
        }
    } catch (e) {
        console.error("Prefetch error", e);
    } finally {
        isPreFetching.current = false;
    }
  }, []);

  // --- Game Loop ---
  const tick = useCallback(() => {
    const now = Date.now();
    const currentState = stateRef.current;
    
    // 1. Idle/Static State check
    if (currentState === AppState.IDLE || currentState === AppState.INITIALIZING || currentState === AppState.COMPLETE) {
        requestRef.current = requestAnimationFrame(tick);
        return;
    }

    const remainingMs = endTimeRef.current - now;
    const remainingSec = Math.max(0, remainingMs / 1000);
    const ceilSec = Math.ceil(remainingSec);

    // 2. Update UI (Visual Timer)
    setTimeLeft(remainingSec);

    // 3. Phase Transition Logic
    if (remainingMs <= 0) {
        let nextState = AppState.IDLE;
        let duration = 0;
        let nextSetIndex = currentSetRef.current; // Default to current

        // Determine Next State
        if (currentState === AppState.WARMUP) {
            nextState = AppState.WORK;
            duration = WORKOUT_CONFIG.workSeconds;
        } else if (currentState === AppState.WORK) {
            if (currentSetRef.current < WORKOUT_CONFIG.totalSets) {
                nextState = AppState.REST;
                duration = WORKOUT_CONFIG.restSeconds;
            } else {
                nextState = AppState.COMPLETE;
                duration = 0;
            }
        } else if (currentState === AppState.REST) {
            nextSetIndex = currentSetRef.current + 1;
            nextState = AppState.WORK;
            duration = WORKOUT_CONFIG.workSeconds;
        }

        // Apply Logic Updates (Refs)
        stateRef.current = nextState;
        currentSetRef.current = nextSetIndex;
        endTimeRef.current = now + (duration * 1000);
        lastSpeechSecRef.current = duration; // Reset speech tracker

        // Apply UI Updates (React State)
        setState(nextState);
        setCurrentSet(nextSetIndex);

        // Play Audio for New Phase
        if (nextPhaseAudio.current) {
            playBuffer(nextPhaseAudio.current);
            nextPhaseAudio.current = null;
        }

        // Trigger Prefetch for *The Phase After Next*
        if (nextState === AppState.WORK) {
            if (nextSetIndex < WORKOUT_CONFIG.totalSets) {
                prepareNextPhaseAudio(AppState.REST, nextSetIndex); // Prefetch REST
            } else {
                prepareNextPhaseAudio(AppState.COMPLETE, 0); // Prefetch Finish
            }
        } else if (nextState === AppState.REST) {
            prepareNextPhaseAudio(AppState.WORK, nextSetIndex + 1); // Prefetch Next WORK
        }

        requestRef.current = requestAnimationFrame(tick);
        return; // Frame processed
    }

    // 4. In-Phase Audio Cues (Frame Perfect)
    if (ceilSec !== lastSpeechSecRef.current && ceilSec >= 0) {
        lastSpeechSecRef.current = ceilSec;
        
        if (currentState === AppState.WORK) {
             // Announce 10s intervals and 10-0 countdown
             if ((ceilSec % 10 === 0 && ceilSec > 0 && ceilSec < WORKOUT_CONFIG.workSeconds) || (ceilSec <= 10 && ceilSec > 0)) {
                 speakNative(ceilSec.toString());
                 if (ceilSec <= 5) playLocalTone();
             }
        } else if (currentState === AppState.WARMUP || currentState === AppState.REST) {
             // 3-2-1 countdown
             if (ceilSec <= 3 && ceilSec > 0) {
                 speakNative(ceilSec.toString());
                 playLocalTone();
             }
        }
    }

    requestRef.current = requestAnimationFrame(tick);
  }, [playBuffer, speakNative, playLocalTone, prepareNextPhaseAudio]);

  // --- Lifecycle ---
  
  // Start the Loop Once
  useEffect(() => {
    requestRef.current = requestAnimationFrame(tick);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [tick]);

  // --- Handlers ---

  const handleStart = async () => {
    audioService.current.initialize();
    
    if (!process.env.API_KEY) {
        alert("API KEY MISSING");
        return;
    }

    // Set UI to Initializing
    setState(AppState.INITIALIZING);
    stateRef.current = AppState.INITIALIZING;
    log("INITIALIZING...");
    
    try {
        const pumpText = await generatePumpUpText();
        const fullText = `Listen up! ${pumpText} Prepare for plank position.`;
        const audioB64 = await generateSpeech(fullText);
        
        // When audio is ready, start the Warmup
        if (audioB64) {
            const buffer = await audioService.current.decodeAudioData(audioB64);
            playBuffer(buffer);
        } else {
            speakNative(fullText);
        }

        // Delay slighty to let speech start, then enter Warmup
        setTimeout(() => {
             const now = Date.now();
             const duration = WORKOUT_CONFIG.warmupSeconds;
             
             stateRef.current = AppState.WARMUP;
             endTimeRef.current = now + (duration * 1000);
             currentSetRef.current = 1;
             lastSpeechSecRef.current = duration;
             
             setState(AppState.WARMUP);
             setCurrentSet(1);
             
             // Prefetch Set 1 start
             prepareNextPhaseAudio(AppState.WORK, 1);
        }, 1000);

    } catch (e) {
        console.error("Start error", e);
        setState(AppState.IDLE);
        stateRef.current = AppState.IDLE;
    }
  };

  const handleReset = () => {
      audioService.current.stopAll();
      window.speechSynthesis.cancel();
      
      // Reset Logic Refs
      stateRef.current = AppState.IDLE;
      currentSetRef.current = 1;
      endTimeRef.current = 0;
      nextPhaseAudio.current = null;
      isPreFetching.current = false;

      // Reset UI State
      setState(AppState.IDLE);
      setCurrentSet(1);
      setTimeLeft(0);
      setDebugLog([]);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#00ff41] font-mono relative overflow-hidden flex flex-col">
      {/* Background Grid */}
      <div 
        className="absolute inset-0 z-0 opacity-10 pointer-events-none"
        style={{
            backgroundImage: `linear-gradient(#00ff41 1px, transparent 1px), linear-gradient(90deg, #00ff41 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
        }}
      ></div>

      {/* Header */}
      <header className="relative z-10 p-4 border-b border-[#003b00] flex justify-between items-center bg-[#0a0a0a]">
         <div className="flex items-center gap-2">
             <div className="w-3 h-3 bg-red-500 animate-pulse rounded-full"></div>
             <h1 className="font-military text-2xl tracking-widest text-white">PLANK<span className="text-[#00ff41]">COMMANDER</span></h1>
         </div>
         <div className="text-xs text-green-800 tracking-widest">SYS.READY</div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-grow flex flex-col justify-center items-center">
          
          <StatusDisplay 
             state={state} 
             timeLeft={timeLeft} 
             currentSet={currentSet}
             config={WORKOUT_CONFIG}
          />

          {/* Controls */}
          <div className="mt-12 flex gap-6">
              {state === AppState.IDLE || state === AppState.COMPLETE || state === AppState.INITIALIZING ? (
                 <TacticalButton onClick={handleStart} disabled={state === AppState.INITIALIZING}>
                    {state === AppState.INITIALIZING ? "INITIALIZING..." : "START MISSION"}
                 </TacticalButton>
              ) : (
                  <TacticalButton variant="danger" onClick={handleReset}>
                      ABORT MISSION
                  </TacticalButton>
              )}
          </div>

          {/* Logs / Info */}
          <div className="mt-8 h-24 w-full max-w-md bg-black/50 border border-green-900 p-2 font-mono text-xs text-green-700 overflow-hidden">
              {debugLog.map((l, i) => (
                  <div key={i}>> {l}</div>
              ))}
              {state === AppState.IDLE && <div>> WAITING FOR USER INPUT...</div>}
              {state === AppState.WORK && <div>> MONITORING VITALS...</div>}
          </div>
      </main>

      <footer className="relative z-10 p-2 text-center text-[10px] text-green-900 tracking-[0.2em]">
          MILITARY GRADE TRAINING SOFTWARE v2.1
      </footer>
    </div>
  );
};

export default App;