import { useState, useEffect } from 'react';
import { ai } from '../lib/gemini';
import { MathRenderer } from './MathRenderer';
import { AxioMascot } from './AxioMascot';
import { Difficulty, MATH_TOPICS, DIFFICULTY_CONFIG } from '../lib/math';
import { auth } from '../lib/firebase';
import { addXP } from '../services/userService';
import { motion, AnimatePresence } from 'motion/react';
import { Swords, Trophy, Zap, Clock, Brain, User, Bot, ChevronRight, Play } from 'lucide-react';
import { cn, normalizeMathAnswer } from '../lib/utils';

interface Question {
  text: string;
  options: string[];
  correctAnswer: string;
}

type BotDifficulty = 'dormant' | 'novice' | 'expert' | 'master' | 'quantum' | 'omniscient';

const BOT_CONFIG = {
  dormant: { name: 'Dormant-0', speed: 30, accuracy: 0.6, color: 'text-gray-500' },
  novice: { name: 'Protocol-X', speed: 15, accuracy: 0.8, color: 'text-green-400' },
  expert: { name: 'Logic-Core', speed: 8, accuracy: 0.9, color: 'text-blue-400' },
  master: { name: 'Singularity-V', speed: 4, accuracy: 0.98, color: 'text-red-400' },
  quantum: { name: 'Pulse-Q', speed: 2, accuracy: 0.99, color: 'text-purple-400' },
  omniscient: { name: 'Omniscience-X', speed: 1, accuracy: 1.0, color: 'text-amber-400' }
};

const QUESTIONS_COUNT = 5;

export function BotMatch({ skin, accessory }: { skin?: any; accessory?: any }) {
  const [gameState, setGameState] = useState<'setup' | 'loading' | 'racing' | 'finished'>('setup');
  const [topic, setTopic] = useState(MATH_TOPICS[0].id);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('novice');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [botIndex, setBotIndex] = useState(0);
  
  const [startTime, setStartTime] = useState(0);
  const [finishTime, setFinishTime] = useState<number | null>(null);
  const [botFinishTime, setBotFinishTime] = useState<number | null>(null);
  
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function startMatch() {
    setGameState('loading');
    setQuestions([]);
    setCurrentIndex(0);
    setBotIndex(0);
    setFinishTime(null);
    setBotFinishTime(null);

    const prompt = `Generate exactly ${QUESTIONS_COUNT} multiple choice math questions for "${topic}" at ${difficulty} difficulty. 
    JSON structure: { "questions": [ { "text": "Question text here", "options": ["Option 1", "Option 2", ...], "correctAnswer": "Exact matching string" }, ... ] }
    CRITICAL: 
    1. Wrap EVERY instance of a math formula, numerical value, or variable name in $ delimiters.
    2. Ensure the "correctAnswer" matches EXACTLY one of the strings in the "options" array.
    3. DOUBLE CHECK your calculations. Order of operations (PEMDAS) must be strictly followed.`;

    try {
      const resp = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              questions: {
                type: "array",
                items: {
                  type: "object",
                   properties: {
                    text: { type: "string" },
                    options: { type: "array", items: { type: "string" } },
                    correctAnswer: { type: "string" }
                  },
                  required: ["text", "options", "correctAnswer"]
                }
              }
            },
            required: ["questions"]
          }
        }
      });

      const data = JSON.parse(resp.text);
      setQuestions(data.questions);
      setGameState('racing');
      setStartTime(Date.now());
    } catch (error) {
      console.error("Match generation error:", error);
      setGameState('setup');
    }
  }

  // Bot Logic
  useEffect(() => {
    if (gameState !== 'racing' || botFinishTime) return;

    const botConfig = BOT_CONFIG[botDifficulty];
    const interval = setInterval(() => {
      setBotIndex(prev => {
        if (prev >= QUESTIONS_COUNT - 1) {
          setBotFinishTime(Date.now());
          clearInterval(interval);
          return prev + 1;
        }
        return prev + 1;
      });
    }, botConfig.speed * 1000);

    return () => clearInterval(interval);
  }, [gameState, botDifficulty, botFinishTime]);

  // Win condition check
  useEffect(() => {
    if (finishTime && botFinishTime && gameState === 'racing') {
      setGameState('finished');
      awardXP();
    }
  }, [finishTime, botFinishTime, gameState]);

  async function awardXP() {
    if (!auth.currentUser) return;
    
    // Player wins: higher reward
    const isWinner = winner === 'player';
    const baseXP = isWinner ? 250 : 50;
    
    // Speed bonus for player
    let bonus = 0;
    if (isWinner && playerTime && parseFloat(playerTime) < 30) {
      bonus = 150;
    }

    try {
      await addXP(auth.currentUser.uid, baseXP + bonus);
    } catch (e) {
      console.error("Failed to award competition XP:", e);
    }
  }

  async function handleAnswer(answer: string) {
    if (feedback) return;
    
    const correct = normalizeMathAnswer(answer) === normalizeMathAnswer(questions[currentIndex].correctAnswer);
    setSelectedAnswer(answer);
    
    if (correct) {
      setFeedback("CORRECT");
      setTimeout(() => {
        if (currentIndex >= QUESTIONS_COUNT - 1) {
          setFinishTime(Date.now());
        } else {
          setCurrentIndex(prev => prev + 1);
        }
        setSelectedAnswer(null);
        setFeedback(null);
      }, 500);
    } else {
      setFeedback("INCORRECT");
      setTimeout(() => {
        setSelectedAnswer(null);
        setFeedback(null);
      }, 1000);
    }
  }

  const playerTime = finishTime ? ((finishTime - startTime) / 1000).toFixed(1) : null;
  const botTime = botFinishTime ? ((botFinishTime - startTime) / 1000).toFixed(1) : null;
  const winner = playerTime && botTime ? (parseFloat(playerTime) < parseFloat(botTime) ? 'player' : 'bot') : null;

  if (gameState === 'setup') {
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-white/40 text-xs uppercase tracking-[0.2em] mb-1">Competition Protocol</h2>
            <h1 className="text-3xl font-light italic math-serif text-white">Neural Synchronized Race</h1>
          </div>
          <Swords className="text-cyan-400 w-10 h-10 opacity-50" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass-card p-8 rounded-3xl space-y-6">
             <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest pl-1">Configuration</h3>
             
             <div className="space-y-4">
                <div className="space-y-2">
                   <label className="text-[10px] uppercase text-white/30 font-bold ml-1">Universal Field</label>
                   <select 
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500/50 appearance-none"
                   >
                     {MATH_TOPICS.map(t => (
                       <option key={t.id} value={t.id}>{t.name}</option>
                     ))}
                   </select>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] uppercase text-white/30 font-bold ml-1">Question Difficulty</label>
                   <div className="grid grid-cols-5 gap-1">
                      {(['cakewalk', 'easy', 'medium', 'hard', 'extreme'] as Difficulty[]).map(d => (
                        <button
                          key={d}
                          onClick={() => setDifficulty(d)}
                          className={cn(
                            "py-2 rounded-lg text-[8px] font-bold uppercase transition-all border",
                            difficulty === d 
                              ? "bg-white/10 border-white/20 text-white shadow-lg" 
                              : "bg-black/20 border-white/5 text-white/20 hover:text-white/40"
                          )}
                        >
                          {d}
                        </button>
                      ))}
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] uppercase text-white/30 font-bold ml-1">Bot Adversary</label>
                   <div className="grid grid-cols-3 gap-2">
                      {(Object.keys(BOT_CONFIG) as BotDifficulty[]).map(d => (
                        <button
                          key={d}
                          onClick={() => setBotDifficulty(d)}
                          className={cn(
                            "py-3 rounded-xl text-[10px] font-bold uppercase transition-all border",
                            botDifficulty === d 
                              ? "bg-white/10 border-white/20 text-white shadow-xl" 
                              : "bg-black/20 border-white/5 text-white/20 hover:text-white/40"
                          )}
                        >
                          {d}
                        </button>
                      ))}
                   </div>
                </div>
             </div>

             <button 
              onClick={startMatch}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-3 shadow-[0_0_40px_rgba(34,211,238,0.2)] active:scale-95 group"
             >
                Initialize Battle <Play className="w-4 h-4 fill-black group-hover:scale-110" />
             </button>
          </div>

          <div className="glass-card p-8 rounded-3xl flex flex-col items-center justify-center text-center space-y-6">
             <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center relative">
               <Bot className={cn("w-10 h-10", BOT_CONFIG[botDifficulty].color)} />
               <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-2 border-dashed border-cyan-500/20 rounded-full"
               />
             </div>
             <div className="space-y-2">
               <h3 className={cn("text-xl font-bold uppercase tracking-tighter", BOT_CONFIG[botDifficulty].color)}>
                 {BOT_CONFIG[botDifficulty].name}
               </h3>
               <p className="text-xs text-white/40 italic px-4">
                 "I operate at {BOT_CONFIG[botDifficulty].speed} seconds per calculation. My error margin is negligible."
               </p>
             </div>
          </div>
        </div>

        <div className="glass-card p-6 rounded-3xl flex items-center gap-4 opacity-40">
           <Zap className="text-yellow-400" />
           <p className="text-[10px] uppercase tracking-widest font-bold">Winning earns double XP if victory is achieved in under 60 seconds.</p>
        </div>
      </div>
    );
  }

  if (gameState === 'loading') {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-6">
        <AxioMascot mood="thinking" size="lg" skin={skin} accessory={accessory} />
        <p className="text-cyan-400 font-mono animate-pulse uppercase tracking-[0.3em] text-[10px]">Generating parallel reality match...</p>
      </div>
    );
  }

  if (gameState === 'racing' || (gameState === 'finished' && !finishTime)) {
    const currentQuestion = questions[currentIndex];
    
    return (
      <div className="max-w-4xl mx-auto space-y-12">
        {/* Race Progress Headers */}
        <div className="grid grid-cols-2 gap-4">
           {/* Player Progress */}
           <div className="glass-card p-4 rounded-2xl space-y-3 relative overflow-hidden">
              <div className="flex justify-between items-center relative z-10">
                 <div className="flex items-center gap-2">
                    <User className="w-3 h-3 text-cyan-400" />
                    <span className="text-[10px] font-black tracking-widest uppercase">You</span>
                 </div>
                 <span className="text-[10px] font-mono text-white/40">{Math.round((currentIndex/QUESTIONS_COUNT)*100)}%</span>
              </div>
              <div className="h-1.5 bg-black/40 rounded-full overflow-hidden relative z-10">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(currentIndex / QUESTIONS_COUNT) * 100}%` }}
                  className="h-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                />
              </div>
           </div>

           {/* Bot Progress */}
           <div className="glass-card p-4 rounded-2xl space-y-3 relative overflow-hidden">
              <div className="flex justify-between items-center relative z-10">
                 <div className="flex items-center gap-2">
                    <Bot className={cn("w-3 h-3", BOT_CONFIG[botDifficulty].color)} />
                    <span className="text-[10px] font-black tracking-widest uppercase">{BOT_CONFIG[botDifficulty].name}</span>
                 </div>
                 <span className="text-[10px] font-mono text-white/40">{Math.round((botIndex/QUESTIONS_COUNT)*100)}%</span>
              </div>
              <div className="h-1.5 bg-black/40 rounded-full overflow-hidden relative z-10">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(botIndex / QUESTIONS_COUNT) * 100}%` }}
                  className={cn("h-full", BOT_CONFIG[botDifficulty].color.replace('text-', 'bg-'))}
                />
              </div>
              {botFinishTime && <div className="absolute inset-0 bg-white/5 backdrop-blur-sm flex items-center justify-center text-[10px] font-black text-red-400 uppercase tracking-widest z-20">Finished</div>}
           </div>
        </div>

        {/* Current Question */}
        {!finishTime ? (
          <motion.div 
            key={currentIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card p-8 md:p-12 rounded-[40px] space-y-12 shadow-2xl border-white/5"
          >
            <div className="space-y-4">
               <div className="flex items-center gap-2 text-white/20 text-[9px] uppercase tracking-[0.3em]">
                 <Brain className="w-3 h-3" />
                 <span>Synchronizing Step {currentIndex + 1} / {QUESTIONS_COUNT}</span>
               </div>
               <h2 className="text-2xl md:text-4xl font-light italic math-serif leading-tight text-white/90">
                 <MathRenderer math={currentQuestion.text} block />
               </h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentQuestion.options.map((opt, i) => (
                <button
                  key={i}
                  disabled={!!feedback}
                  onClick={() => handleAnswer(opt)}
                  className={cn(
                    "p-6 text-left rounded-2xl border transition-all relative overflow-hidden group",
                    selectedAnswer === opt 
                      ? (feedback === 'CORRECT' ? 'bg-green-500/10 border-green-500/40 text-green-400' : 'bg-red-500/10 border-red-500/40 text-red-400')
                      : "glass-card border-white/5 hover:border-white/20 active:scale-95"
                  )}
                >
                  <div className="text-[9px] text-white/20 mb-2 uppercase tracking-widest font-bold">Vector 0{i+1}</div>
                  <div className="text-lg md:text-xl font-light"><MathRenderer math={opt} /></div>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="text-center py-20 animate-pulse">
            <h2 className="text-4xl font-light italic math-serif text-white">Match Concluded</h2>
            <p className="text-cyan-400 text-[10px] uppercase tracking-[0.3em] font-bold mt-4">Waiting for parallel compute to finish...</p>
          </div>
        )}
      </div>
    );
  }

  if (gameState === 'finished') {
    const isWinner = winner === 'player';
    
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl mx-auto glass-card p-12 rounded-[48px] text-center space-y-12 border-white/5 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-axio-glow opacity-10 pointer-events-none" />
        
        <div className="space-y-6">
           <div className="w-32 h-32 mx-auto rounded-full bg-black border-2 border-cyan-500/30 flex items-center justify-center p-4">
             <Trophy className={cn("w-16 h-16", isWinner ? "text-yellow-400" : "text-white/20")} />
           </div>
           <div>
             <h2 className="text-4xl font-light italic math-serif text-white">
               {isWinner ? "Synchronocity Achieved" : "Neural Link Compromised"}
             </h2>
             <p className="text-[11px] uppercase tracking-[0.4em] font-bold text-white/30 mt-2">
               Resolution State: {isWinner ? "DOMINANT" : "SUBMISSIVE"}
             </p>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-8 py-8 border-y border-white/5">
           <div className="space-y-1">
              <p className="text-[10px] uppercase text-white/40 font-bold tracking-widest">Your Pulse</p>
              <p className="text-3xl font-mono text-cyan-400">{playerTime}s</p>
           </div>
           <div className="space-y-1">
              <p className="text-[10px] uppercase text-white/40 font-bold tracking-widest">{BOT_CONFIG[botDifficulty].name} Pulse</p>
              <p className={cn("text-3xl font-mono", isWinner ? "text-white/40" : "text-red-400")}>{botTime}s</p>
           </div>
        </div>

        <div className="flex gap-4">
           <button 
             onClick={() => setGameState('setup')}
             className="flex-1 bg-white text-black font-bold py-4 rounded-2xl hover:bg-cyan-50 transition-all active:scale-95"
           >
             New Match
           </button>
           <button 
             onClick={() => setGameState('setup')}
             className="flex-1 border border-white/10 text-white/40 py-4 rounded-2xl hover:bg-white/5 transition-all text-sm uppercase font-bold tracking-widest"
           >
             Return
           </button>
        </div>
      </motion.div>
    );
  }

  return null;
}
