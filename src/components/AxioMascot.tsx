import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { useMemo } from 'react';

interface AxioMascotProps {
  mood?: 'idle' | 'happy' | 'thinking' | 'surprised';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  skin?: 'default' | 'prime' | 'golden' | 'void' | 'cyber' | 'hologram' | 'chalk' | 'nebula';
  accessory?: 'none' | 'visor' | 'shards' | 'ring' | 'neon_ring' | 'neuro_visor' | 'chaos_shards' | 'crown' | 'beats' | 'shades' | 'orbit' | 'antenna';
}

export function AxioMascot({ 
  mood = 'idle', 
  size = 'md', 
  className,
  skin = 'default',
  accessory = 'none'
}: AxioMascotProps) {
  const dimensions = {
    sm: 'w-10 h-10',
    md: 'w-32 h-32',
    lg: 'w-48 h-48'
  }[size];

  const skinColors = {
    default: {
      glow: 'bg-axio-glow/20',
      orb: 'axio-orb-gradient',
      accent: 'text-axio-glow',
      eye: 'bg-axio-glow',
      eyeShadow: 'var(--color-axio-glow)'
    },
    prime: {
      glow: 'bg-white/20',
      orb: 'bg-gradient-to-br from-zinc-800 via-zinc-900 to-black',
      accent: 'text-white/40',
      eye: 'bg-white',
      eyeShadow: 'rgba(255,255,255,0.8)'
    },
    golden: {
      glow: 'bg-yellow-500/30',
      orb: 'bg-gradient-to-br from-yellow-300 via-yellow-600 to-yellow-900',
      accent: 'text-yellow-200/50',
      eye: 'bg-yellow-100',
      eyeShadow: 'rgba(250,204,21,0.8)'
    },
    void: {
      glow: 'bg-purple-900/40',
      orb: 'bg-black shadow-[inset_0_0_20px_rgba(168,85,247,0.2)]',
      accent: 'text-purple-500/30',
      eye: 'bg-purple-500',
      eyeShadow: 'rgba(168,85,247,0.8)'
    },
    cyber: {
      glow: 'bg-pink-500/30',
      orb: 'bg-gradient-to-br from-zinc-700 via-pink-900 to-black',
      accent: 'text-pink-400/40',
      eye: 'bg-cyan-400',
      eyeShadow: 'rgba(34,211,238,0.8)'
    },
    hologram: {
      glow: 'bg-cyan-500/10',
      orb: 'bg-cyan-500/5 backdrop-blur-[2px] border-cyan-500/30 shadow-[inset_0_0_30px_rgba(34,211,238,0.1)]',
      accent: 'text-cyan-400/20',
      eye: 'bg-cyan-200',
      eyeShadow: 'rgba(34,211,238,0.9)'
    },
    chalk: {
      glow: 'bg-white/5',
      orb: 'bg-zinc-900 border-2 border-white/40 border-dashed',
      accent: 'text-white/10',
      eye: 'bg-white/80',
      eyeShadow: 'rgba(255,255,255,0.4)'
    },
    nebula: {
      glow: 'bg-indigo-500/30',
      orb: 'bg-[radial-gradient(circle_at_50%_50%,_rgba(168,85,247,0.3)_0%,_rgba(0,0,0,1)_100%)] shadow-[inset_0_0_50px_rgba(79,70,229,0.3)]',
      accent: 'text-white/20',
      eye: 'bg-indigo-300',
      eyeShadow: 'rgba(165,180,252,0.8)'
    }
  }[skin];

  const eyeAnimations = useMemo(() => {
    switch (mood) {
      case 'happy':
        return { scaleY: [1, 0.4, 1], scaleX: [1, 1.2, 1] };
      case 'thinking':
        return { x: [-2, 2, -2], transition: { repeat: Infinity, duration: 2 } };
      case 'surprised':
        return { scale: [1, 1.3, 1] };
      default:
        return { scaleY: [1, 1, 0.1, 1, 1], transition: { repeat: Infinity, duration: 4, times: [0, 0.45, 0.5, 0.55, 1] } };
    }
  }, [mood]);

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Outer Glow */}
      <motion.div
        animate={{
          scale: [1, 1.05, 1],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className={cn("absolute rounded-full blur-xl", skinColors.glow, dimensions)}
      />

      {/* Ring Accessory */}
      {(accessory === 'ring' || accessory === 'neon_ring') && (
        <motion.div
           animate={{ rotate: 360 }}
           transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
           className={cn("absolute border-2 border-axio-glow/30 rounded-full", dimensions, "scale-[1.15]")}
           style={{ borderStyle: 'dashed' }}
        />
      )}

      {/* Shards Accessory */}
      {(accessory === 'shards' || accessory === 'chaos_shards') && [0, 1, 2].map(i => (
        <motion.div
          key={i}
          animate={{
            rotate: [0, 360],
            y: [-10, 10, -10],
          }}
          transition={{
            rotate: { duration: 8 + i * 2, repeat: Infinity, ease: "linear" },
            y: { duration: 3, repeat: Infinity, ease: "easeInOut", delay: i * 0.5 }
          }}
          className="absolute w-2 h-2 bg-white/40 border border-white/20 rotate-45"
          style={{
            left: `${50 + 40 * Math.cos(i * 2)}%`,
            top: `${50 + 40 * Math.sin(i * 2)}%`,
          }}
        />
      ))}

      {/* Antenna Accessory */}
      {accessory === 'antenna' && (
        <div className="absolute -top-[15%] left-1/2 -translate-x-1/2 w-0.5 h-8 bg-zinc-500 z-0">
          <motion.div 
            animate={{ scale: [1, 1.5, 1], opacity: [1, 0, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_red]"
          />
        </div>
      )}

      {/* Orbit Accessory */}
      {accessory === 'orbit' && (
        <div className="absolute inset-x-0 inset-y-0 -rotate-12 pointer-events-none">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 border border-white/10 rounded-full scale-[1.3]"
          />
          <motion.div
            animate={{ 
              top: ["0%", "100%", "0%"],
              left: ["100%", "0%", "100%"],
              zIndex: [0, 40, 0]
            }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-4 h-4 rounded-full bg-zinc-400 shadow-xl"
          />
        </div>
      )}

      {/* Main Orb */}
      <motion.div
        animate={{
          y: [-5, 5, -5],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className={cn(
          "relative rounded-full border border-white/10 flex items-center justify-center overflow-hidden",
          skinColors.orb,
          dimensions
        )}
      >
        {/* Visor Accessory */}
        {(accessory === 'visor' || accessory === 'neuro_visor') && (
          <div className="absolute top-[25%] w-full h-[15%] bg-axio-glow/20 backdrop-blur-sm border-y border-axio-glow/50 z-20" />
        )}

        {/* Shades Accessory */}
        {accessory === 'shades' && (
          <div className="absolute top-[30%] w-full flex justify-center gap-1 z-30">
            <div className="w-[35%] h-4 bg-black border border-white/20 skew-x-12" />
            <div className="w-[35%] h-4 bg-black border border-white/20 -skew-x-12" />
          </div>
        )}

        {/* Beats Accessory */}
        {accessory === 'beats' && (
          <>
            <div className="absolute top-0 left-0 w-full h-[10%] bg-zinc-800 rounded-t-full border-t border-zinc-700 z-30" />
            <div className="absolute top-1/2 -left-2 -translate-y-1/2 w-[20%] h-[40%] bg-zinc-800 rounded-lg border border-zinc-700 z-30" />
            <div className="absolute top-1/2 -right-2 -translate-y-1/2 w-[20%] h-[40%] bg-zinc-800 rounded-lg border border-zinc-700 z-30" />
          </>
        )}

        {/* Crown Accessory */}
        {accessory === 'crown' && (
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-[60%] h-6 flex justify-between items-end z-30">
            {[0, 1, 2].map(i => (
              <div key={i} className="w-1/3 h-full bg-gradient-to-t from-yellow-600 to-yellow-300 clip-path-triangle" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />
            ))}
          </div>
        )}

        {/* Geometric Accents */}
        <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden rounded-full">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="0.5" className={skinColors.accent} />
            <path d="M50 5 L50 95 M5 50 L95 50" stroke="currentColor" strokeWidth="0.2" className={skinColors.accent} />
            <motion.path
              d="M20 20 L80 80 M80 20 L20 80"
              stroke="currentColor"
              strokeWidth="0.2"
              className={skinColors.accent}
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            />
          </svg>
        </div>

        {/* Eyes */}
        <div className="flex gap-4 z-10">
          <motion.div
            animate={eyeAnimations}
            className={cn("w-2 h-6 rounded-full", skinColors.eye)}
            style={{ boxShadow: `0 0 8px ${skinColors.eyeShadow}` }}
          />
          <motion.div
            animate={eyeAnimations}
            className={cn("w-2 h-6 rounded-full", skinColors.eye)}
            style={{ boxShadow: `0 0 8px ${skinColors.eyeShadow}` }}
          />
        </div>
      </motion.div>
    </div>
  );
}
