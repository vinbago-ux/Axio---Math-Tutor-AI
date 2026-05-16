import { motion, AnimatePresence } from 'motion/react';
import { Star, Zap, Trophy, Sparkles } from 'lucide-react';
import { AxioMascot } from './AxioMascot';

interface LevelUpOverlayProps {
  level: number;
  rank: string;
  onClose: () => void;
}

export function LevelUpOverlay({ level, rank, onClose }: LevelUpOverlayProps) {
  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-axio-deep/90 backdrop-blur-md"
        />
        
        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.8, opacity: 0, y: 20 }}
          className="relative glass-card p-12 rounded-[48px] max-w-lg w-full text-center space-y-8 overflow-hidden border-axio-glow/20"
        >
          {/* Background effects */}
          <div className="absolute inset-0 bg-gradient-to-b from-axio-glow/20 to-transparent pointer-events-none" />
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] border border-axio-glow/10 rounded-full border-dashed"
          />

          <div className="relative z-10 space-y-6">
            <div className="flex justify-center">
              <div className="relative">
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{ duration: 4, repeat: Infinity }}
                >
                  <AxioMascot size="lg" mood="happy" />
                </motion.div>
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: 'spring' }}
                  className="absolute -top-4 -right-4 bg-axio-glow text-axio-deep w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-[0_0_20px_rgba(34,211,238,0.5)]"
                >
                  {level}
                </motion.div>
              </div>
            </div>

            <div className="space-y-2">
              <motion.h2 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-4xl font-black italic math-serif text-white tracking-tight"
              >
                Dimensional Leap
              </motion.h2>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-axio-glow text-xs font-bold uppercase tracking-[0.4em]"
              >
                New Resonance Level Attained
              </motion.p>
            </div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 }}
              className="bg-white/5 border border-white/10 p-6 rounded-3xl space-y-4"
            >
              <div className="flex justify-around items-center">
                <div className="text-center">
                   <div className="text-white/40 text-[10px] uppercase font-bold tracking-widest mb-1">Rank Status</div>
                   <div className="text-xl font-bold flex items-center gap-2">
                      <Trophy size={18} className="text-axio-glow" />
                      {rank}
                   </div>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="text-center">
                   <div className="text-white/40 text-[10px] uppercase font-bold tracking-widest mb-1">Resonance</div>
                   <div className="text-xl font-bold flex items-center gap-2">
                      <Sparkles size={18} className="text-yellow-400" />
                      Level {level}
                   </div>
                </div>
              </div>
            </motion.div>

            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              onClick={onClose}
              className="w-full bg-white text-axio-deep font-bold py-4 rounded-2xl hover:bg-axio-glow transition-all shadow-xl active:scale-95"
            >
              Calibrate New Reality
            </motion.button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
