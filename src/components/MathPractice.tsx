import { useState, useEffect } from 'react';
import { ai } from '../lib/gemini';
import { MathRenderer } from './MathRenderer';
import { AxioMascot } from './AxioMascot';
import { Difficulty, MATH_TOPICS, DIFFICULTY_CONFIG } from '../lib/math';
import { addXP } from '../services/userService';
import { auth } from '../lib/firebase';
import { calculateLevel } from '../lib/math';
import { LevelUpOverlay } from './LevelUpOverlay';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, Brain, Zap, Clock } from 'lucide-react';
import { cn, normalizeMathAnswer } from '../lib/utils';

interface Question {
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export function MathPractice({ skin = 'default', accessory = 'none' }: { skin?: any; accessory?: any }) {
  const [topic, setTopic] = useState(MATH_TOPICS[0].id);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState("");
  const [timer, setTimer] = useState(0);
  const [mode, setMode] = useState<'practice' | 'flashcards'>('practice');
  const [levelUpData, setLevelUpData] = useState<{ level: number; rank: string } | null>(null);

  async function generateQuestion() {
    setLoading(true);
    setQuestion(null);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setFeedback("");
    
    const prompt = mode === 'practice' 
      ? `Generate a multiple choice math question for "${topic}" at ${difficulty} difficulty. 
         JSON structure: { "text": "Question text here", "options": ["Option 1", "Option 2", ...], "correctAnswer": "Exact matching string", "explanation": "Explanation here" }
         CRITICAL: 
         1. Wrap EVERY instance of a math formula, numerical value, or variable name in $ delimiters.
         2. Ensure the "correctAnswer" matches EXACTLY one of the strings in the "options" array.
         3. DOUBLE CHECK your calculations. Use PEMDAS correctly. (e.g. 12/3 + 2*(8-5)^2 = 4 + 18 = 22).`
      : `Generate a math flashcard for "${topic}" at ${difficulty} difficulty. 
         JSON structure: { "front": "Question/Formula", "back": "Solution/Explanation" }
         CRITICAL: Wrap EVERY instance of a math formula, numerical value, or variable name in $ delimiters.`;

    try {
      const resp = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: mode === 'practice' ? {
              text: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctAnswer: { type: "string" },
              explanation: { type: "string" },
            } : {
              front: { type: "string" },
              back: { type: "string" },
            },
            required: mode === 'practice' ? ["text", "options", "correctAnswer", "explanation"] : ["front", "back"]
          }
        }
      });

      const q = JSON.parse(resp.text);
      setQuestion(q);
      setTimer(DIFFICULTY_CONFIG[difficulty].duration);
    } catch (error: any) {
      console.error("Error generating question:", error);
      setFeedback("Error: Translation failed in the mathematical void.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let interval: any;
    if (question && timer > 0 && isCorrect === null) {
      interval = setInterval(() => setTimer(t => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [question, timer, isCorrect]);

  async function handleAnswer(answer: string) {
    if (isCorrect !== null) return;
    
    const correct = normalizeMathAnswer(answer) === normalizeMathAnswer(question?.correctAnswer || "");
    setSelectedAnswer(answer);
    setIsCorrect(correct);
    setFeedback(correct ? "Excellent! Axio is impressed." : "Not quite. Stay curious.");

    if (correct && auth.currentUser) {
      const config = DIFFICULTY_CONFIG[difficulty];
      const result = await addXP(auth.currentUser.uid, config.xp);
      
      if (result) {
        const oldLevel = calculateLevel(result.newXP - config.xp);
        if (result.newLevel > oldLevel) {
          setLevelUpData({ level: result.newLevel, rank: result.newTier });
        }
      }
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-0 sm:p-4 space-y-6 md:space-y-8 pb-32 md:pb-20">
      <AnimatePresence>
        {levelUpData && (
          <LevelUpOverlay 
            level={levelUpData.level} 
            rank={levelUpData.rank} 
            onClose={() => setLevelUpData(null)} 
          />
        )}
      </AnimatePresence>

      <div className="flex bg-white/5 rounded-2xl p-1 w-full sm:w-fit mx-auto border border-white/10 backdrop-blur-xl">
        <button 
          onClick={() => setMode('practice')}
          className={cn("flex-1 sm:flex-none px-4 sm:px-8 py-2.5 rounded-xl transition-all text-[10px] sm:text-xs font-bold uppercase tracking-widest", mode === 'practice' ? "bg-white text-black shadow-lg" : "text-white/40 hover:text-white")}
        >
          Study Path
        </button>
        <button 
          onClick={() => setMode('flashcards')}
          className={cn("flex-1 sm:flex-none px-4 sm:px-8 py-2.5 rounded-xl transition-all text-[10px] sm:text-xs font-bold uppercase tracking-widest", mode === 'flashcards' ? "bg-white text-black shadow-lg" : "text-white/40 hover:text-white")}
        >
          Axiom Cards
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-end glass-card p-4 sm:p-6 rounded-2xl sm:rounded-3xl">
        <div className="flex-1 space-y-2">
          <label className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold ml-1">Universal Field</label>
          <select 
            value={topic} 
            onChange={(e) => setTopic(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500/50 appearance-none"
          >
            {MATH_TOPICS.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 space-y-2">
          <label className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold ml-1">Cognitive Depth</label>
          <div className="flex gap-1.5 p-1 bg-black/40 rounded-xl border border-white/5">
            {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map(d => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={cn(
                  "flex-1 py-2 text-[10px] rounded-lg transition-all truncate uppercase font-bold tracking-tighter px-2",
                  difficulty === d ? "bg-white/10 text-white shadow-sm border border-white/10" : "text-white/20 hover:text-white/40"
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <button 
          onClick={generateQuestion}
          disabled={loading}
          className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold px-10 py-3.5 rounded-xl transition-all shadow-[0_0_30px_rgba(34,211,238,0.2)] disabled:opacity-50 text-sm active:scale-95"
        >
          {loading ? "Aligning..." : "Materialize"}
        </button>
      </div>

      <div className="min-h-[500px] flex items-center justify-center">
        {loading ? (
          <div className="text-center space-y-6 py-12">
            <AxioMascot mood="thinking" size="md" className="md:w-48 md:h-48" skin={skin} accessory={accessory} />
            <p className="text-cyan-400/60 animate-pulse font-mono text-[10px] uppercase tracking-[0.3em]">Axio is parsing the mathematical void...</p>
          </div>
        ) : question ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full"
          >
            {mode === 'practice' ? (
              <div className="glass-card p-5 sm:p-10 rounded-2xl sm:rounded-[32px] space-y-8 sm:space-y-12 relative overflow-hidden">
                <div className="flex justify-between items-start">
                   <div className="flex items-center gap-2 text-white/30 text-[10px] uppercase tracking-[0.3em]">
                      <Brain className="w-3 h-3" />
                      <span>{topic.replace('-', ' ')}</span>
                   </div>
                   <div className={cn(
                    "px-3 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-widest",
                    difficulty === 'extreme' ? "border-red-500/30 bg-red-500/5 text-red-400" : "border-cyan-500/30 bg-cyan-500/5 text-cyan-400"
                  )}>
                    {difficulty}
                  </div>
                </div>

                <div className="space-y-4">
                   <h2 className="text-xl sm:text-3xl md:text-4xl font-light italic math-serif text-white/90 leading-tight">
                     <MathRenderer math={question.text} block />
                   </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {(question as any).options.map((opt: string, i: number) => (
                    <button
                      key={i}
                      disabled={isCorrect !== null}
                      onClick={() => handleAnswer(opt)}
                      className={cn(
                        "p-4 sm:p-6 text-left rounded-xl sm:rounded-2xl border transition-all relative overflow-hidden group",
                        selectedAnswer === opt 
                          ? (isCorrect ? "bg-green-500/10 border-green-500/50" : "bg-red-500/10 border-red-500/50")
                          : "bg-white/[0.03] border-white/5 hover:border-white/20 active:scale-[0.98]"
                      )}
                    >
                      <div className="text-[9px] text-white/20 mb-2 sm:mb-3 uppercase tracking-widest font-bold">Option 0{i+1}</div>
                      <div className="text-base sm:text-lg md:text-xl font-light"><MathRenderer math={opt} /></div>
                      {selectedAnswer === opt && (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2">
                          {isCorrect ? <CheckCircle2 className="text-green-500/50 w-5 h-5" /> : <XCircle className="text-red-500/50 w-5 h-5" />}
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                <AnimatePresence>
                  {isCorrect !== null && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="pt-8 sm:pt-10 border-t border-white/5 space-y-6"
                    >
                      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 p-6 sm:p-8 bg-white/[0.02] rounded-2xl sm:rounded-3xl border border-white/5">
                        <AxioMascot mood={isCorrect ? "happy" : "idle"} size="sm" className="w-12 h-12 sm:w-16 sm:h-16 shrink-0" skin={skin} accessory={accessory} />
                        <div className="space-y-2 text-center sm:text-left">
                          <p className="text-cyan-400 text-[10px] font-bold uppercase tracking-widest">{feedback}</p>
                          <MathRenderer 
                            math={(question as any).explanation} 
                            className="text-white/60 text-xs sm:text-base leading-relaxed italic math-serif"
                          />
                        </div>
                      </div>
                      <button 
                        onClick={generateQuestion}
                        className="w-full bg-white text-black py-3 sm:py-4 rounded-xl sm:rounded-2xl font-bold transition-all flex items-center justify-center gap-3 hover:bg-cyan-50 group active:scale-[0.98] shadow-lg text-sm sm:text-base"
                      >
                        Advance Study Path <Zap className="w-4 h-4 fill-black group-hover:scale-125 transition-transform" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="space-y-8 max-w-2xl mx-auto px-4">
                <motion.div 
                  className="bg-transparent perspective-2000 w-full min-h-[350px] cursor-pointer group"
                  onClick={() => setIsCorrect(!isCorrect)} 
                >
                  <motion.div 
                    animate={{ rotateX: isCorrect ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 100, damping: 15 }}
                    className="relative w-full h-full min-h-[350px] preserve-3d"
                  >
                    {/* Front */}
                    <div className="absolute inset-0 backface-hidden glass-card rounded-[32px] sm:rounded-[40px] border-white/10 p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-6 shadow-2xl">
                       <span className="text-[9px] font-mono text-cyan-400 uppercase tracking-[0.3em] mb-4 opacity-70">Axiom Card // {difficulty}</span>
                       <div className="text-xl sm:text-3xl font-light math-serif italic text-white/90 leading-relaxed"><MathRenderer math={(question as any).front} block /></div>
                       <div className="pt-8 border-t border-white/5 w-16 opacity-10" />
                       <p className="text-white/20 text-[9px] uppercase tracking-widest font-bold">Touch to synthesize truth</p>
                    </div>
                    {/* Back */}
                    <div className="absolute inset-0 backface-hidden glass-card border-cyan-500/20 rounded-[32px] sm:rounded-[40px] p-8 sm:p-12 flex flex-col items-center justify-center text-center [transform:rotateX(180deg)] shadow-2xl overflow-hidden">
                       <div className="absolute inset-0 bg-cyan-500/[0.02] pointer-events-none" />
                       <div className="text-lg sm:text-2xl text-white/90 math-serif italic leading-relaxed"><MathRenderer math={(question as any).back} block /></div>
                       <button 
                        onClick={(e) => { e.stopPropagation(); generateQuestion(); }}
                        className="mt-10 bg-white text-black px-8 py-2.5 rounded-xl font-bold hover:scale-105 active:scale-95 transition-all text-[11px] uppercase tracking-widest"
                       >
                         Next Card
                       </button>
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            )}
          </motion.div>
        ) : (
          <div className="text-center space-y-8 py-12">
            <AxioMascot size="lg" className="mx-auto" skin={skin} accessory={accessory} />
            <div className="space-y-4 px-6">
              <h2 className="text-2xl sm:text-4xl font-light italic math-serif">Cognitive Portal Ready</h2>
              <p className="text-white/30 text-[10px] sm:text-xs max-w-[280px] mx-auto uppercase tracking-[0.2em] leading-loose">Synchronize with a mathematical dimension to catalyze evolution.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
