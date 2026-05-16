import { useState, useRef, useEffect } from 'react';
import { ai } from '../lib/gemini';
import { AxioMascot } from './AxioMascot';
import { MathRenderer } from './MathRenderer';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Sparkles, History as HistoryIcon, Trash2, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { saveChatMessage, getChatMessages, clearChatMessages } from '../services/userService';
import { auth } from '../lib/firebase';

interface ChatMessage {
  role: 'user' | 'axio';
  text: string;
}

export function AITutor({ skin = 'default', accessory = 'none' }: { skin?: any; accessory?: any }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const user = auth.currentUser;

  useEffect(() => {
    async function loadChat() {
      if (!user) return;
      setInitialLoading(true);
      const history = await getChatMessages(user.uid);
      if (history.length > 0) {
        setMessages(history as ChatMessage[]);
      }
      setInitialLoading(false);
    }
    loadChat();
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages, loading]);

  async function handleSend() {
    if (!input.trim() || loading || !user) return;

    const userEntry: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userEntry]);
    setInput("");
    setLoading(true);

    try {
      // Save user message
      await saveChatMessage(user.uid, userEntry);

      const resp = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...messages.map(m => ({ role: m.role === 'axio' ? 'model' : 'user', parts: [{ text: m.text }] })),
          { role: 'user', parts: [{ text: input }] }
        ],
        config: {
          systemInstruction: `You are Axio, a mysterious and intelligent black-hole math tutor.
          Use LaTeX for all math expressions. Keep your tone intelligent, futuristic, and motivating.
          You can solve equations, explain complex concepts, or help with proofs.
          Wrap LaTeX in $ for inline and $$ for block.`,
        }
      });

      const axioText = resp.text || "Connection lost to the singularity.";
      const axioEntry: ChatMessage = { role: 'axio', text: axioText };
      
      setMessages(prev => [...prev, axioEntry]);
      
      // Save AI message
      await saveChatMessage(user.uid, axioEntry);
    } catch (error: any) {
      console.error("Axio error:", error);
      let errorMsg = "Error: Paradox detected in calculation.";
      if (error?.message?.includes("API_KEY_INVALID") || error?.message?.includes("PERMISSION_DENIED")) {
        errorMsg = "Error: Neural link credentials invalid. Please check your API Key in Settings > Secrets.";
      } else if (error?.message?.includes("RESOURCE_EXHAUSTED")) {
        errorMsg = "Error: Singularity quota exceeded. Please try again later or upgrade your neural link.";
      }
      setMessages(prev => [...prev, { role: 'axio', text: errorMsg }]);
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    if (!user || messages.length === 0) return;
    if (window.confirm("Are you sure you want to erase this memory sequence?")) {
      await clearChatMessages(user.uid);
      setMessages([]);
    }
  }

  if (initialLoading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-4 opacity-40">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        <p className="text-[10px] uppercase tracking-[0.3em] font-bold">Synchronizing History...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full max-w-5xl mx-auto flex flex-col glass-card md:rounded-[32px] overflow-hidden border-x-0 md:border-x">
      <div className="bg-white/[0.03] p-4 md:p-6 border-b border-white/5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 md:gap-4">
          <AxioMascot 
            mood={loading ? "thinking" : "idle"} 
            size="sm" 
            className="w-8 h-8 md:w-10 md:h-10" 
            skin={skin}
            accessory={accessory}
          />
          <div className="space-y-0.5">
            <h2 className="font-light italic math-serif text-lg md:text-xl">Axio Singularity</h2>
            <p className="text-[8px] md:text-[9px] uppercase tracking-[0.3em] text-cyan-400 font-bold flex items-center gap-1.5 opacity-80">
              <Sparkles className="w-2.5 h-2.5" /> Neural Link Active
            </p>
          </div>
        </div>
        <button 
          onClick={handleReset} 
          className="p-2 md:p-3 hover:bg-white/5 rounded-xl text-white/20 hover:text-red-400 transition-all"
          title="Reset Consciousness"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8 scrollbar-hide">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-30 px-4">
            <AxioMascot 
              mood="idle" 
              size="lg" 
              skin={skin}
              accessory={accessory}
            />
            <p className="max-w-xs italic text-sm font-light math-serif">"Request from me the absolute truths of the mathematical dimension."</p>
          </div>
        )}
        
        {messages.map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "flex items-start gap-3 md:gap-5 max-w-[95%] md:max-w-[85%]",
              m.role === 'user' ? "ml-auto flex-row-reverse text-right" : ""
            )}
          >
            <div className={cn(
              "shrink-0 p-2 md:p-3 rounded-xl md:rounded-2xl border",
              m.role === 'axio' ? "bg-black border-cyan-500/20" : "bg-white/5 border-white/10 hidden sm:block"
            )}>
              {m.role === 'axio' ? (
                <div className="w-4 h-4 md:w-6 md:h-6 rounded-full overflow-hidden flex items-center justify-center bg-black relative">
                  <div className="absolute inset-0 bg-cyan-400/10 animate-pulse" />
                  <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full z-10" />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full flex items-center justify-center">
                   <HistoryIcon className="w-4 h-4 text-white/30" />
                </div>
              )}
            </div>
            <div className={cn(
              "p-4 md:p-6 rounded-2xl md:rounded-[24px] text-sm md:text-base leading-relaxed overflow-x-auto shadow-sm",
              m.role === 'axio' 
                ? "bg-white/[0.02] text-left border border-white/5 italic math-serif" 
                : "bg-white text-black font-semibold"
            )}>
              <MathRenderer math={m.text} />
            </div>
          </motion.div>
        ))}
        {loading && (
          <div className="flex items-center gap-3 md:gap-5">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-white/[0.02] rounded-2xl border border-white/5 animate-pulse" />
            <div className="h-10 w-24 md:h-12 md:w-32 bg-white/[0.02] rounded-3xl border border-white/5 animate-pulse" />
          </div>
        )}
      </div>

      <div className="p-4 md:p-6 bg-black/40 border-t border-white/5 backdrop-blur-2xl shrink-0">
        <div className="relative group">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Transmit query..."
            className="w-full bg-white/[0.03] border border-white/10 rounded-xl md:rounded-2xl py-3 md:py-4 pl-4 md:pl-6 pr-14 md:pr-16 focus:outline-none focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/20 transition-all resize-none h-14 md:h-16 min-h-[56px] text-sm md:text-base"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 p-2.5 md:p-3 bg-white text-black rounded-lg md:rounded-xl transition-all disabled:opacity-30 hover:scale-105 active:scale-90"
          >
            <Send className="w-4 h-4 md:w-5 md:h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
