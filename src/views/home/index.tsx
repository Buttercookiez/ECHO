// Next, React
import { FC, useState, useEffect, useRef, useCallback } from 'react';
import pkg from '../../../package.json';

// ❌ DO NOT EDIT ANYTHING ABOVE THIS LINE

export const HomeView: FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-black text-white font-sans">
      {/* EXTERNAL HEADER (Standard Scaffold) */}
      <header className="flex items-center justify-center border-b border-white/10 py-3 shrink-0 z-30 bg-black/50 backdrop-blur-md">
        <div className="flex items-center gap-2 rounded-full bg-white/5 px-2 py-1 text-[11px]">
          <button className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-white">
            Feed
          </button>
          <button className="rounded-full px-3 py-1 text-slate-400">
            Casino
          </button>
          <button className="rounded-full px-3 py-1 text-slate-400">
            Kids
          </button>
        </div>
      </header>

      {/* MAIN GAME AREA */}
      <main className="flex flex-1 items-center justify-center p-4 w-full">
        {/* PHONE FRAME */}
        <div className="relative aspect-[9/16] w-full max-w-sm h-[80vh] max-h-[850px] flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0a] shadow-[0_0_50px_rgba(56,189,248,0.25)]">
          
          {/* TOP HEADER BAR */}
          <div className="flex w-full items-center justify-between bg-[#111111] px-4 py-3 shrink-0 border-b border-white/5 z-20">
             <span className="rounded-full bg-[#1a1a1a] border border-white/5 px-3 py-1 text-[9px] font-bold text-slate-300 uppercase tracking-wide">
               SCROLLY GAME
             </span>
             <span className="text-[10px] text-slate-500 font-medium">
               #NoCodeJam
             </span>
          </div>

          {/* GAME CONTAINER */}
          <div className="relative flex-1 w-full h-full overflow-hidden flex flex-col items-center justify-center bg-[#0a0a0a]">
             <GameSandbox />
          </div>

        </div>
      </main>

      {/* FOOTER */}
      <footer className="flex h-6 items-center justify-center border-t border-white/10 bg-black z-30 text-[9px] text-slate-500 shrink-0">
        <span>Echo · v{pkg.version}</span>
      </footer>
    </div>
  );
};

// ✅ REPLACED GAME COMPONENT: MODERN SIMON SAYS
const GameSandbox: FC = () => {
  // --- AUDIO SETUP ---
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initAudio = () => {
    if (!audioCtxRef.current) {
        // @ts-ignore
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume();
    }
  };

  const playTone = useCallback((freq: number, type: OscillatorType = 'square', duration = 0.25) => {
    if (!audioCtxRef.current) initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.value = freq;
    osc.type = type;

    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }, []);

  const FREQUENCIES = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5

  // --- STATE ---
  const [gameState, setGameState] = useState<'MENU' | 'SHOWING' | 'PLAYING' | 'GAMEOVER'>('MENU');
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerStep, setPlayerStep] = useState(0);
  const [round, setRound] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [activeBtn, setActiveBtn] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  // Load High Score
  useEffect(() => {
    const stored = localStorage.getItem('simonHighScore');
    if (stored) setHighScore(parseInt(stored));
  }, []);

  // --- LOGIC ---
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const startGame = async () => {
    initAudio();
    setSequence([]);
    setPlayerStep(0);
    setRound(0);
    setIsError(false);
    setGameState('SHOWING');
    setMessage('Watch carefully...');
    
    // Start first round
    await delay(500);
    nextRound([]);
  };

  const nextRound = async (currentSeq: number[]) => {
    setGameState('SHOWING');
    setMessage('Watch carefully...');
    setPlayerStep(0);
    
    const newSeq = [...currentSeq, Math.floor(Math.random() * 4)];
    setSequence(newSeq);
    setRound(newSeq.length);

    await delay(600);

    // Play Sequence
    for (let i = 0; i < newSeq.length; i++) {
        await flashButton(newSeq[i]);
        await delay(150);
    }

    setGameState('PLAYING');
    setMessage('Repeat the sequence');
  };

  const flashButton = async (index: number) => {
    setActiveBtn(index);
    playTone(FREQUENCIES[index]);
    if (navigator.vibrate) navigator.vibrate(40);
    await delay(350);
    setActiveBtn(null);
  };

  const handlePlayerClick = async (index: number) => {
    if (gameState !== 'PLAYING') return;

    initAudio(); 

    // Visual feedback immediately
    setActiveBtn(index);
    playTone(FREQUENCIES[index]);
    
    const expected = sequence[playerStep];
    
    if (index === expected) {
        const nextStep = playerStep + 1;
        setPlayerStep(nextStep);
        
        setTimeout(() => setActiveBtn(null), 300);

        if (nextStep === sequence.length) {
            setGameState('SHOWING');
            setMessage('Perfect!');
            setTimeout(() => nextRound(sequence), 800);
        }
    } else {
        setGameState('GAMEOVER');
        setIsError(true);
        setActiveBtn(index);
        
        playTone(120, 'sawtooth', 0.5);
        if (navigator.vibrate) navigator.vibrate([80, 40, 80]);

        if (round > highScore) {
            setHighScore(round);
            localStorage.setItem('simonHighScore', round.toString());
            setMessage(`New Record: ${round}!`);
        } else {
            setMessage(`Game Over: ${round}`);
        }
    }
  };

  const retry = () => {
    setIsError(false);
    setActiveBtn(null);
    setGameState('MENU');
    setMessage('');
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-between p-6 font-mono select-none relative"
         style={{ fontFamily: '"JetBrains Mono", monospace', color: '#fff' }}>
      
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&display=swap');
        
        .game-grid-container {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
            width: 100%;
            max-width: 300px;
            aspect-ratio: 1;
            padding: 24px;
            background: #111111;
            border: 2px solid #333333;
            position: relative;
            border-radius: 4px;
        }
        .game-grid-container::before {
            content: '';
            position: absolute;
            top: 50%; left: 0; right: 0; height: 2px;
            background: #1a1a1a; pointer-events: none; z-index: 1;
        }
        .game-grid-container::after {
            content: '';
            position: absolute;
            left: 50%; top: 0; bottom: 0; width: 2px;
            background: #1a1a1a; pointer-events: none; z-index: 1;
        }

        .game-btn {
            background: #000;
            color: #fff;
            border: 2px solid #333;
            font-size: 32px;
            display: flex; align-items: center; justify-content: center;
            cursor: pointer;
            transition: all 0.1s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative; z-index: 2;
        }
        
        .game-btn.active {
            background: #fff; color: #000;
            border-color: #fff;
            box-shadow: 0 0 20px rgba(255, 255, 255, 0.3);
            transform: scale(1.02);
        }
        .game-btn.error {
            background: #ff0000; color: #fff;
            border-color: #ff0000;
            box-shadow: 0 0 20px rgba(255, 0, 0, 0.3);
            animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both;
        }

        @keyframes shake {
            10%, 90% { transform: translate3d(-1px, 0, 0); }
            20%, 80% { transform: translate3d(2px, 0, 0); }
            30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
            40%, 60% { transform: translate3d(4px, 0, 0); }
        }
      `}</style>

      {/* START SCREEN OVERLAY */}
      {gameState === 'MENU' && (
         <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0a0a0a]/95 backdrop-blur-sm text-center">
             <h1 className="text-5xl font-light mb-8 tracking-[0.5em] mr-[-0.5em] opacity-90" style={{ fontFamily: 'Courier New, monospace' }}>
                 ECHO
             </h1>
             <button 
                onClick={startGame}
                className="px-12 py-4 border border-white/30 text-white uppercase tracking-[0.2em] hover:bg-white/10 hover:border-white/60 transition-all active:scale-95 text-lg"
                style={{ fontFamily: 'Courier New, monospace' }}
             >
                 Start
             </button>
             <div className="mt-8 text-white/50 text-xs font-light leading-relaxed tracking-wider" style={{ fontFamily: 'Courier New, monospace' }}>
                 Watch and remember<br/>
                 Repeat the pattern
             </div>
         </div>
      )}

      {/* GAME OVER MODAL */}
      {gameState === 'GAMEOVER' && (
          <div className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
             <div className="bg-[#111] border border-red-500/50 p-8 flex flex-col items-center max-w-[80%] text-center shadow-[0_0_30px_rgba(239,68,68,0.2)]">
                <h2 className="text-red-500 text-xs uppercase tracking-[0.3em] mb-2 font-bold">Sequence Broken</h2>
                <div className="text-4xl font-bold mb-1">{round}</div>
                <div className="text-[10px] uppercase tracking-widest opacity-40 mb-6">Final Round</div>
                
                <button 
                    onClick={retry}
                    className="w-full py-3 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors"
                >
                    Restart Game
                </button>
             </div>
          </div>
      )}

      {/* GAME UI */}
      <div className="w-full flex flex-col items-center gap-6 mt-4">
          <div className="text-2xl font-bold tracking-[2px] opacity-90">ECHO</div>

          <div className="game-grid-container">
             {['◆', '▲', '●', '◼'].map((symbol, idx) => {
                 let classes = "game-btn rounded-sm w-full h-full";
                 if (activeBtn === idx) {
                     classes += isError ? " error" : " active";
                 }
                 return (
                    <button 
                        key={idx}
                        className={classes}
                        onClick={() => handlePlayerClick(idx)}
                        disabled={gameState !== 'PLAYING'}
                        style={{ opacity: (gameState === 'SHOWING' || gameState === 'PLAYING' || activeBtn === idx) ? 1 : 0.6 }}
                    >
                        {symbol}
                    </button>
                 )
             })}
          </div>

          <div className="flex w-full justify-center gap-4">
              <div className="bg-[#111] border border-[#333] px-6 py-4 flex flex-col items-center flex-1">
                  <span className="text-[9px] uppercase tracking-widest opacity-50 mb-1">Score</span>
                  <span className="text-2xl font-bold leading-none">{round}</span>
              </div>
              <div className="bg-[#111] border border-[#333] px-6 py-4 flex flex-col items-center flex-1">
                  <span className="text-[9px] uppercase tracking-widest opacity-50 mb-1">Best</span>
                  <span className="text-2xl font-bold leading-none">{highScore}</span>
              </div>
          </div>

          <div className="h-10 flex items-center justify-center text-xs tracking-[0.15em] uppercase opacity-60 text-center px-4">
              {message}
          </div>
      </div>

      <div className="pb-4 text-[10px] opacity-20 uppercase tracking-[0.2em]">
         Memory Phase
      </div>
    </div>
  );
};