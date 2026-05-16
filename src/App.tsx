import { useEffect, useState, ReactNode } from 'react';
import { 
  getProfile, 
  createProfile, 
  UserProfile, 
  INITIAL_PROFILE,
  getLeaderboard, 
  updateUsername,
  updateCosmetics,
  updatePhotoURL,
  addXP,
  devModifyStats,
  purchaseItem,
} from './services/userService';
import { calculateLevel, getXPForLevel } from './lib/math';
import { auth, signInWithGoogle } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AxioMascot } from './components/AxioMascot';
import { MathPractice } from './components/MathPractice';
import { BotMatch } from './components/BotMatch';
import { AITutor } from './components/AITutor';
import { LevelUpOverlay } from './components/LevelUpOverlay';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, 
  BookOpen, 
  Users, 
  ShoppingBag, 
  Settings, 
  Trophy, 
  LogOut, 
  Zap, 
  Coins, 
  Star,
  UserCircle,
  History as HistoryIcon,
  Terminal,
  Ghost,
  Camera,
  Swords
} from 'lucide-react';
import { cn } from './lib/utils';

interface ShopItem {
  id: string;
  name: string;
  price: number;
  type: string;
  preview: { 
    skin?: 'default' | 'prime' | 'golden' | 'void' | 'cyber' | 'hologram' | 'chalk' | 'nebula'; 
    accessory?: 'none' | 'visor' | 'shards' | 'ring' | 'neon_ring' | 'neuro_visor' | 'chaos_shards' | 'crown' | 'beats' | 'shades' | 'orbit' | 'antenna';
  };
  description: string;
}

const SHOP_ITEMS: ShopItem[] = [
  { 
    id: 'axio_prime', 
    name: 'Axio Prime Skin', 
    price: 2500, 
    type: 'Mascot Skin', 
    preview: { skin: 'prime' },
    description: 'The ultimate evolution of Axio. Sleek, powerful, and ascended.'
  },
  { 
    id: 'neon_ring_item', 
    name: 'Neon Plasma Ring', 
    price: 500, 
    type: 'PFP Ring', 
    preview: { accessory: 'neon_ring' },
    description: 'A glowing halo of pure mathematical energy for your profile.'
  },
  { 
    id: 'void_theme', 
    name: 'Infinite Void Theme', 
    price: 1500, 
    type: 'Theme', 
    preview: { skin: 'void' },
    description: 'Drown your UI in the silence of the absolute zero code.'
  },
  { 
    id: 'gold_singularity', 
    name: 'Golden Singularity', 
    price: 5000, 
    type: 'Mythic Skin', 
    preview: { skin: 'golden' },
    description: 'A skin that commands the very fabric of the golden ratio.'
  },
  { 
    id: 'chaos_shards', 
    name: 'Chaos Shards', 
    price: 600, 
    type: 'Accessory', 
    preview: { accessory: 'chaos_shards' },
    description: 'Fragmented geometric shards that orbit your digital presence.'
  },
  { 
    id: 'neuro_visor', 
    name: 'Neuro Visor', 
    price: 300, 
    type: 'Accessory', 
    preview: { accessory: 'neuro_visor' },
    description: 'Advanced tactical optics for high-speed calculation.'
  },
  { 
    id: 'cyber_skin', 
    name: 'Cyberpunk Shell', 
    price: 3000, 
    type: 'Mascot Skin', 
    preview: { skin: 'cyber' },
    description: 'High-contrast neon plating for the digital rebel.'
  },
  { 
    id: 'hologram_skin', 
    name: 'Holographic Projection', 
    price: 2000, 
    type: 'Mascot Skin', 
    preview: { skin: 'hologram' },
    description: 'A shimmering, semi-transparent existence.'
  },
  { 
    id: 'nebula_skin', 
    name: 'Nebula Core', 
    price: 4500, 
    type: 'Mythic Skin', 
    preview: { skin: 'nebula' },
    description: 'Contains the remnants of a collapsed supercluster.'
  },
  { 
    id: 'chalk_skin', 
    name: 'Concept Sketch', 
    price: 800, 
    type: 'Mascot Skin', 
    preview: { skin: 'chalk' },
    description: 'The original blueprint, hand-drawn in the void.'
  },
  { 
    id: 'royal_crown', 
    name: 'Monarchs Axiom', 
    price: 1200, 
    type: 'Accessory', 
    preview: { accessory: 'crown' },
    description: 'The crown of a thousand solved equations.'
  },
  { 
    id: 'beats_audio', 
    name: 'Neural Beats', 
    price: 700, 
    type: 'Accessory', 
    preview: { accessory: 'beats' },
    description: 'Listen to the harmony of the cosmic background radiation.'
  },
  { 
    id: 'cool_shades', 
    name: 'Void Blockers', 
    price: 400, 
    type: 'Accessory', 
    preview: { accessory: 'shades' },
    description: 'Protect your sensors from the glare of singularity.'
  },
  { 
    id: 'solar_orbit', 
    name: 'Planetary Orbit', 
    price: 1500, 
    type: 'Accessory', 
    preview: { accessory: 'orbit' },
    description: 'A miniature celestial system that revolves around you.'
  },
  { 
    id: 'deep_antenna', 
    name: 'Deep Probe', 
    price: 300, 
    type: 'Accessory', 
    preview: { accessory: 'antenna' },
    description: 'Detect subtle fluctuations in the mathematical fabric.'
  },
  { 
    id: 'solar_flare_ring', 
    name: 'Solar Flare Ring', 
    price: 1100, 
    type: 'PFP Ring', 
    preview: { accessory: 'neon_ring' },
    description: 'A ring of intense solar energy to scorch your enemies.'
  },
];

function UserAvatar({ profile, size = "md", className }: { profile: UserProfile | null; size?: "sm" | "md" | "lg"; className?: string }) {
  const dimensions = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-32 h-32"
  }[size];

  const hasRing = (profile?.pfpRingId && profile.pfpRingId !== 'none') || 
                  profile?.accessoryId === 'ring' || 
                  profile?.accessoryId === 'neon_ring' ||
                  profile?.pfpRingId === 'solar_flare_ring';

  const ringColor = profile?.pfpRingId === 'solar_flare_ring' ? 'border-orange-500' : 'border-cyan-400';
  const glowColor = profile?.pfpRingId === 'solar_flare_ring' ? 'bg-orange-500/10' : 'bg-cyan-400/10';

  return (
    <div className={cn("relative flex items-center justify-center shrink-0", dimensions, className)}>
      {hasRing && (
        <>
          <motion.div
             animate={{ rotate: 360 }}
             transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
             className={cn(
               "absolute border-2 border-dashed opacity-60 z-10 rounded-full",
               ringColor,
               size === "lg" ? "-inset-3" : "-inset-2"
             )}
          />
          <motion.div
             animate={{ opacity: [0.2, 0.5, 0.2] }}
             transition={{ duration: 4, repeat: Infinity }}
             className={cn(
               "absolute blur-xl rounded-full z-0",
               glowColor,
               size === "lg" ? "-inset-6" : "-inset-4"
             )}
          />
        </>
      )}
      
      <div className={cn(
        "w-full h-full rounded-full border border-axio-border overflow-hidden bg-black/40 relative z-20",
        size === "lg" ? "p-1.5 border-2" : "p-0.5"
      )}>
        {profile?.photoURL ? (
          <img src={profile.photoURL} alt="" className="w-full h-full rounded-full object-cover" />
        ) : (
          <div className="w-full h-full rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center">
            <UserCircle className={cn("text-white/20", size === "lg" ? "w-16 h-16" : "w-5 h-5")} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<UserProfile[]>([]);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        let p = await getProfile(u.uid);
        if (!p) {
          p = await createProfile(u.uid, u.displayName || `Stargazer_${u.uid.slice(0, 4)}`, u.email || '');
        }
        setProfile(p);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  const refreshProfile = async () => {
    if (user) {
      const p = await getProfile(user.uid);
      setProfile(p);
    }
  };

  const loadLeaderboard = async () => {
    const lb = await getLeaderboard(5);
    const hydratedLb = lb.map(user => ({
      ...INITIAL_PROFILE,
      ...user
    })) as UserProfile[];
    setLeaderboard(hydratedLb);
  };

  useEffect(() => {
    if (activeTab === 'social') loadLeaderboard();
  }, [activeTab]);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center space-y-4">
      <AxioMascot mood="thinking" size="lg" skin="default" />
      <p className="animate-pulse text-cyan-400 font-mono">Initializing Axio Core...</p>
    </div>
  );

  if (!user) return <LoginScreen />;

  return (
    <div className={cn(
      "flex flex-col md:flex-row h-screen bg-axio-deep text-[#E0E0E0] font-sans overflow-hidden transition-colors duration-700",
      profile?.themeId ? `theme-${profile.themeId}` : ""
    )}>
      {/* Sidebar Navigation (Desktop) */}
      <aside className="hidden md:flex w-64 border-r border-white/10 flex-col p-6 overflow-y-auto shrink-0">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-full border border-axio-border bg-white/[0.03] flex items-center justify-center overflow-hidden">
            <AxioMascot mood="idle" size="sm" className="scale-75" skin={profile?.skinId} accessory={profile?.accessoryId} />
          </div>
          <span className="text-2xl font-bold tracking-tighter">AXIO</span>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Home size={20} />} label="Study Lab" />
          <NavItem active={activeTab === 'study'} onClick={() => setActiveTab('study')} icon={<Zap size={20} className="text-cyan-400" />} label="AI Tutor" />
          <NavItem active={activeTab === 'competition'} onClick={() => setActiveTab('competition')} icon={<Swords size={20} className="text-red-400" />} label="Bot Match" />
          <NavItem active={activeTab === 'practice'} onClick={() => setActiveTab('practice')} icon={<BookOpen size={20} />} label="Practice" />
          <NavItem active={activeTab === 'social'} onClick={() => setActiveTab('social')} icon={<Users size={20} />} label="Social" />
          <NavItem active={activeTab === 'avatar'} onClick={() => setActiveTab('avatar')} icon={<Ghost size={20} />} label="Avatar" />
          <NavItem active={activeTab === 'shop'} onClick={() => setActiveTab('shop')} icon={<ShoppingBag size={20} />} label="Replicator" />
          <NavItem active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<Settings size={20} />} label="Settings" />
        </nav>

        {profile && (() => {
          const currentLevelXP = getXPForLevel(profile.level);
          const nextLevelXP = getXPForLevel(profile.level + 1);
          const progressXP = profile.xp - currentLevelXP;
          const targetXP = nextLevelXP - currentLevelXP;
          const progressPercent = targetXP > 0 ? Math.min(100, Math.max(0, (progressXP / targetXP) * 100)) : 0;

          return (
            <div className="mt-auto p-4 glass-card rounded-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-2">
                <span className="text-[10px] text-cyan-400 font-bold tracking-widest uppercase">{profile.rankTier} Tier</span>
              </div>
              <div className="text-xs text-white/40 mb-1">Level {profile.level}</div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mb-2">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                />
              </div>
              <div className="flex justify-between text-[11px] font-medium">
                <span className="text-white/60">{profile.xp.toLocaleString()} XP</span>
                <span className="text-white">{nextLevelXP.toLocaleString()} XP</span>
              </div>
            </div>
          );
        })()}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden h-full">
        {/* Top Header Bar */}
        <header className="h-16 glass-header flex items-center justify-between px-4 md:px-8">
          <div className="flex md:hidden items-center gap-2">
             <div className="w-8 h-8 rounded-full border border-axio-border bg-white/[0.03] flex items-center justify-center overflow-hidden">
                <AxioMascot size="sm" className="scale-75" skin={profile?.skinId} accessory={profile?.accessoryId} />
             </div>
             <span className="font-bold tracking-tighter">AXIO</span>
          </div>
          <div className="flex gap-4 md:gap-6 items-center">
            <div className="flex items-center gap-1.5 md:gap-2">
              <span className="text-orange-500 font-bold text-sm md:text-lg">🔥 {profile?.dailyStreak || 0}</span>
              <span className="text-white/40 text-[10px] uppercase tracking-wider hidden sm:inline">Streak</span>
            </div>
            <div className="h-4 w-px bg-white/10"></div>
            <div className="flex items-center gap-1.5 md:gap-2">
              <Coins size={16} className="text-yellow-400" />
              <span className="text-yellow-400 font-bold text-sm md:text-lg">{profile?.coins.toLocaleString() || 0}</span>
              <span className="text-white/40 text-[10px] uppercase tracking-wider hidden sm:inline">Coins</span>
            </div>
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold truncate max-w-[100px]">{profile?.username}</span>
              <span className={cn("text-[8px] md:text-[10px] uppercase font-bold", profile?.rankTier === 'Singularity' ? "text-cyan-400" : "text-white/40")}>
                {profile?.rankTier}
              </span>
            </div>
            <UserAvatar profile={profile} size="sm" className="hidden xs:flex md:w-10 md:h-10" />
            <div className="xs:hidden">
               <UserAvatar profile={profile} size="sm" />
            </div>
            <button onClick={() => auth.signOut()} className="p-1.5 text-white/40 hover:text-red-400 transition-colors">
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Content View */}
        <div className={cn(
          "flex-1 relative scroll-smooth",
          activeTab === 'study' ? "overflow-hidden" : "overflow-y-auto p-4 md:p-8"
        )}>
          <AnimatePresence mode="wait">

            {activeTab === 'home' && (
              <motion.div key="home" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8 max-w-5xl">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-white/40 text-xs uppercase tracking-[0.2em] mb-1">Status Report</h2>
                    <h1 className="text-3xl font-light italic math-serif">Multiverse Sequence Initiated</h1>
                  </div>
                  <div className="px-4 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 text-xs font-bold uppercase">
                    System Stable
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2 glass-card p-8 rounded-3xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform pointer-events-none">
                      <AxioMascot size="lg" mood="happy" skin={profile?.skinId} accessory={profile?.accessoryId} />
                    </div>
                    <div className="relative z-10 space-y-6">
                      <div className="space-y-2">
                         <h3 className="text-xs font-mono text-cyan-400 uppercase tracking-widest">Active Objective</h3>
                         <h2 className="text-2xl font-light math-serif italic text-white/90">Transcend common logic for bonus Axioms</h2>
                      </div>
                      <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                         <div className="bg-cyan-500 h-full w-[45%] shadow-[0_0_10px_rgba(34,211,238,0.5)]" />
                      </div>
                      <button onClick={() => setActiveTab('practice')} className="bg-white text-black px-8 py-3 rounded-xl font-bold hover:bg-cyan-100 transition-all hover:scale-105">
                        Deep Study Path
                      </button>
                    </div>
                  </div>

                  <div className="glass-card p-8 rounded-3xl flex flex-col justify-center items-center text-center space-y-4">
                     <div className="w-24 h-24 rounded-full bg-black border-2 border-cyan-500 flex items-center justify-center shadow-[0_0_30px_rgba(34,211,238,0.2)]">
                        <Trophy className={cn("w-12 h-12", profile?.rankTier === 'Singularity' ? "text-cyan-200" : "text-cyan-500")} />
                     </div>
                     <div>
                       <p className="text-xs font-mono text-cyan-400 uppercase tracking-widest">{profile?.rankTier}</p>
                       <p className="text-sm italic text-white/50">"The void acknowledges your growth."</p>
                     </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="glass-card p-6 rounded-3xl space-y-4">
                    <h3 className="text-xs uppercase tracking-widest text-white/40">Leaderboard Snapshot</h3>
                    <div className="space-y-4">
                      {leaderboard.slice(0, 3).map((lbUser, i) => (
                        <div key={lbUser.uid} className="flex items-center gap-3">
                          <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", i === 0 ? "bg-yellow-400 text-black" : "bg-white/5")}>
                            {i + 1}
                          </div>
                          <div className="flex-1">
                            <div className="text-sm font-medium">{lbUser.username}</div>
                            <div className="text-[10px] text-white/40 uppercase">{lbUser.rankTier}</div>
                          </div>
                          <div className="text-xs font-mono text-cyan-400">{(lbUser.xp/1000).toFixed(1)}k</div>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => setActiveTab('social')} className="w-full py-2 border border-white/10 rounded-xl text-xs font-bold hover:bg-white/5 transition-all uppercase tracking-widest">
                      Full Rankings
                    </button>
                  </div>

                  <div className="glass-card p-6 rounded-3xl flex flex-col items-center justify-center text-center gap-4 opacity-70">
                    <HistoryIcon size={32} className="text-white/20" />
                    <div>
                      <h4 className="text-xs uppercase font-bold tracking-widest mb-1">Archived Sessions</h4>
                      <p className="text-[10px] text-white/40 italic">Calculating past performance metrics...</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'study' && <AITutor skin={profile?.skinId} accessory={profile?.accessoryId} />}
            {activeTab === 'competition' && <BotMatch skin={profile?.skinId} accessory={profile?.accessoryId} />}
            {activeTab === 'practice' && <MathPractice skin={profile?.skinId} accessory={profile?.accessoryId} />}
            {activeTab === 'social' && <SocialView leaderboard={leaderboard} />}
            {activeTab === 'avatar' && <AvatarView profile={profile} onUpdate={refreshProfile} />}
            {activeTab === 'shop' && <ShopView profile={profile} onPurchase={refreshProfile} />}
            {activeTab === 'profile' && <ProfileView profile={profile} onUpdate={refreshProfile} user={user} setTab={setActiveTab} />}
            {activeTab === 'dev' && <DevView profile={profile} onUpdate={refreshProfile} />}
          </AnimatePresence>
        </div>

        {/* Bottom UI Decorations (Desktop Only) */}
        <div className="hidden md:flex absolute bottom-6 left-8 gap-4 pointer-events-none items-center">
          <div className="h-px w-24 bg-gradient-to-r from-cyan-500/50 to-transparent"></div>
          <div className="text-[9px] uppercase tracking-[0.4em] text-white/20 font-mono">Axio Singular Link v3.1 • Optimal Linkage</div>
        </div>

        {/* Bottom Navigation (Mobile) */}
        <nav className="md:hidden h-20 glass-header flex items-center justify-around px-2 shrink-0 border-t border-white/10 z-50">
           <MobileNavItem active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Home size={20} />} />
           <MobileNavItem active={activeTab === 'competition'} onClick={() => setActiveTab('competition')} icon={<Swords size={20} className="text-red-400" />} />
           <MobileNavItem active={activeTab === 'study'} onClick={() => setActiveTab('study')} icon={<Zap size={20} className="text-cyan-400" />} />
           <MobileNavItem active={activeTab === 'practice'} onClick={() => setActiveTab('practice')} icon={<BookOpen size={20} />} />
           <MobileNavItem active={activeTab === 'social'} onClick={() => setActiveTab('social')} icon={<Users size={20} />} />
           <MobileNavItem active={activeTab === 'avatar'} onClick={() => setActiveTab('avatar')} icon={<Ghost size={20} />} />
           <MobileNavItem active={activeTab === 'shop'} onClick={() => setActiveTab('shop')} icon={<ShoppingBag size={20} />} />
           <MobileNavItem active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<Settings size={20} />} />
        </nav>
      </main>
    </div>
  );
}

function DevView({ profile, onUpdate }: { profile: UserProfile | null; onUpdate: () => void }) {
  const [xpAmount, setXpAmount] = useState(1000);
  const [coinAmount, setCoinAmount] = useState(1000);
  const [levelUpData, setLevelUpData] = useState<{ level: number; rank: string } | null>(null);

  const handleModify = async (type: 'xp' | 'coins') => {
    if (!profile) return;
    const currentVal = profile[type];
    const change = type === 'xp' ? xpAmount : coinAmount;
    const result = await devModifyStats(profile.uid, { [type]: currentVal + change });
    
    if (type === 'xp' && result) {
      if (result.newLevel > profile.level) {
        setLevelUpData({ level: result.newLevel, rank: result.newTier });
      }
    }
    
    onUpdate();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 max-w-4xl font-mono">
       <AnimatePresence>
         {levelUpData && (
           <LevelUpOverlay 
             level={levelUpData.level} 
             rank={levelUpData.rank} 
             onClose={() => setLevelUpData(null)} 
           />
         )}
       </AnimatePresence>
       
       <div className="flex items-center gap-4 text-red-500">
          <Terminal size={32} />
          <div>
            <h2 className="text-2xl font-bold uppercase tracking-tighter">Root Level Access</h2>
            <p className="text-[10px] opacity-60">ADMINISTRATIVE OVERRIDE ENGAGED</p>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass-card p-8 rounded-3xl border-red-500/20 space-y-6">
             <h3 className="text-sm font-bold text-red-400 uppercase tracking-[0.2em]">Entropy Manipulation (XP)</h3>
             <input 
              type="number" 
              value={Number.isNaN(xpAmount) ? "" : xpAmount} 
              onChange={e => setXpAmount(parseInt(e.target.value) || 0)}
              className="w-full bg-black/40 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 focus:outline-none focus:ring-1 focus:ring-red-500" 
             />
             <div className="flex gap-2">
                <button 
                  onClick={() => handleModify('xp')}
                  className="flex-1 bg-red-500/20 border border-red-500/40 text-red-500 py-3 rounded-xl hover:bg-red-500 hover:text-black transition-all font-bold"
                >
                  Inject XP
                </button>
             </div>
          </div>

          <div className="glass-card p-8 rounded-3xl border-yellow-500/20 space-y-6">
             <h3 className="text-sm font-bold text-yellow-400 uppercase tracking-[0.2em]">Currency Synthesis (Coins)</h3>
             <input 
              type="number" 
              value={Number.isNaN(coinAmount) ? "" : coinAmount} 
              onChange={e => setCoinAmount(parseInt(e.target.value) || 0)}
              className="w-full bg-black/40 border border-yellow-500/20 rounded-xl px-4 py-3 text-yellow-400 focus:outline-none focus:ring-1 focus:ring-yellow-500" 
             />
             <div className="flex gap-2">
                <button 
                  onClick={() => handleModify('coins')}
                  className="flex-1 bg-yellow-500/20 border border-yellow-500/40 text-yellow-500 py-3 rounded-xl hover:bg-yellow-500 hover:text-black transition-all font-bold"
                >
                  Mint Coins
                </button>
             </div>
          </div>
       </div>

       <div className="glass-card p-8 rounded-3xl border-blue-500/20 opacity-40">
          <h3 className="text-sm font-bold text-blue-400 uppercase tracking-[0.2em] mb-4">Neural Data Stream</h3>
          <pre className="text-[10px] text-blue-300 leading-relaxed overflow-x-auto">
            {JSON.stringify(profile, null, 2)}
          </pre>
       </div>
    </motion.div>
  );
}

function MobileNavItem({ active, onClick, icon }: { active: boolean; onClick: () => void; icon: ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center p-3 rounded-2xl transition-all relative",
        active ? "text-white bg-white/5" : "text-white/40"
      )}
    >
      {icon}
      {active && <motion.div layoutId="mobile-nav-glow" className="absolute -inset-1 bg-cyan-500/10 blur-md rounded-2xl z-[-1]" />}
    </button>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 p-3 rounded-xl transition-all relative group",
        active ? "bg-white/5 text-white border border-white/10" : "text-white/40 hover:text-white"
      )}
    >
      {icon}
      <span className="font-medium">{label}</span>
      {active && <motion.div layoutId="nav-glow" className="absolute -inset-1 bg-cyan-500/5 blur-md rounded-xl z-[-1]" />}
    </button>
  );
}

function SocialView({ leaderboard }: { leaderboard: UserProfile[] }) {
  return (
    <motion.div key="social" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 max-w-4xl">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h2 className="text-white/40 text-xs uppercase tracking-[0.2em] mb-1">Collaborative Flux</h2>
          <h1 className="text-3xl font-light italic math-serif">Multispatial Competitions</h1>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="space-y-6">
          <h3 className="text-xs uppercase tracking-widest text-cyan-400 font-bold">Universal Leaderboard</h3>
          <div className="glass-card rounded-3xl overflow-hidden divide-y divide-white/5">
            {leaderboard.map((lbUser, i) => (
              <div key={lbUser.uid} className="flex items-center justify-between p-4 hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-4">
                  <span className={cn("font-mono text-sm w-6", i === 0 ? "text-yellow-400" : "text-white/40")}>0{i + 1}</span>
                  <UserAvatar profile={lbUser} size="md" />
                  <div>
                    <p className="font-bold text-sm">{lbUser.username}</p>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest">{lbUser.rankTier}</p>
                  </div>
                </div>
                <p className="font-mono text-cyan-400 font-bold text-sm">{(lbUser.xp/1000).toFixed(1)}k</p>
              </div>
            ))}
          </div>
        </section>

        <div className="glass-card p-12 rounded-3xl flex flex-col items-center justify-center text-center space-y-6 opacity-60">
           <Users size={48} className="text-white/10" />
           <div className="space-y-2">
              <h3 className="font-bold uppercase tracking-widest text-xs">Battle Synchronization</h3>
              <p className="text-xs italic text-white/40">Searching for other cognitive clusters in the void...</p>
           </div>
           <button className="px-6 py-2 border border-white/10 rounded-xl text-xs font-bold hover:bg-white/5 transition-all">
             Initialize Matchmaking
           </button>
        </div>
      </div>
    </motion.div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-1 transition-all group relative",
        active ? "text-cyan-400" : "text-white/40 hover:text-white"
      )}
    >
      <div className={cn(
        "p-2 rounded-xl transition-all",
        active ? "bg-cyan-500/10" : "group-hover:bg-white/5"
      )}>
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-tighter md:hidden">{label}</span>
      {active && <motion.div layoutId="nav-glow" className="absolute -inset-2 bg-cyan-500/10 blur-lg rounded-full z-[-1]" />}
    </button>
  );
}

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: number | string }) {
  return (
    <div className="bg-white/5 border border-white/10 px-4 py-2 rounded-xl flex items-center gap-3">
      {icon}
      <div>
        <p className="text-[8px] uppercase text-white/40 font-bold leading-none">{label}</p>
        <p className="font-mono font-bold">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      </div>
    </div>
  );
}

function LoginScreen() {
  return (
    <div className="h-screen bg-axio-deep flex items-center justify-center p-6">
      <div className="max-w-md w-full space-y-12 text-center">
        <AxioMascot size="lg" className="mx-auto" />
        <div className="space-y-4">
          <h1 className="text-6xl font-black tracking-tighter italic bg-gradient-to-b from-white to-white/40 bg-clip-text text-transparent">AXIO</h1>
          <p className="text-white/60 font-light math-serif italic text-lg">The zero point of mathematical transcendence.</p>
        </div>
        <div className="space-y-4">
          <button 
            onClick={signInWithGoogle}
            className="w-full bg-white text-black font-bold py-4 rounded-2xl hover:bg-cyan-400 transition-all flex items-center justify-center gap-3 shadow-[0_0_40px_rgba(255,255,255,0.1)] active:scale-95"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="" />
            Establish Neural Link
          </button>
          <p className="text-[9px] text-white/20 uppercase tracking-[0.4em]">Multi-spatial Cloud Synchronization Active</p>
        </div>
      </div>
    </div>
  );
}

function ProfileView({ profile, onUpdate, user, setTab }: { profile: UserProfile | null; onUpdate: () => void; user: User | null; setTab: (t: string) => void }) {
  const [newUsername, setNewUsername] = useState(profile?.username || "");
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || "");
  const [isEditingPhoto, setIsEditingPhoto] = useState(false);

  const handleUsernameUpdate = async () => {
    if (!profile) return;
    try {
      await updateUsername(profile.uid, newUsername);
      onUpdate();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handlePhotoUpdate = async () => {
    if (!profile) return;
    try {
      await updatePhotoURL(profile.uid, photoURL);
      onUpdate();
      setIsEditingPhoto(false);
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto space-y-12 pb-32">
       <section className="flex flex-col md:flex-row gap-8 items-start">
          <div className="w-full md:w-1/3 space-y-6">
            <div className="glass-card p-8 rounded-[40px] flex flex-col items-center text-center space-y-4 relative overflow-hidden group">
               <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
               <div className="relative group cursor-pointer" onClick={() => setIsEditingPhoto(!isEditingPhoto)}>
                 <UserAvatar profile={{ ...profile, photoURL } as UserProfile} size="lg" />
                 <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-30">
                   <Camera className="text-white w-8 h-8" />
                 </div>
               </div>
               <div>
                  <h3 className="text-2xl font-bold tracking-tight italic math-serif">{profile?.username}</h3>
                  <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-[0.3em] mt-1">{profile?.rankTier} Construct</p>
               </div>
               {isEditingPhoto && (
                 <div className="w-full space-y-2 animate-in fade-in slide-in-from-top-2 z-40 relative">
                   <div className="text-[10px] text-white/40 uppercase font-black tracking-widest text-left pl-1">Image URL</div>
                   <input 
                    value={photoURL} 
                    onChange={e => setPhotoURL(e.target.value)}
                    placeholder="https://example.com/image.png"
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500" 
                   />
                   <div className="flex gap-2">
                     <button onClick={handlePhotoUpdate} className="flex-1 bg-cyan-500 text-black font-bold py-2 rounded-xl text-[10px] uppercase hover:bg-cyan-400 transition-all">Apply Link</button>
                     <button onClick={() => { setIsEditingPhoto(false); setPhotoURL(profile?.photoURL || ""); }} className="flex-1 bg-white/5 text-white/40 py-2 rounded-xl text-[10px] uppercase hover:bg-white/10 transition-all">Cancel</button>
                   </div>
                 </div>
               )}
               <div className="flex gap-2 pt-2">
                  <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[9px] font-bold uppercase tracking-widest text-white/40">LVL {profile?.level}</div>
                  <div className="px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-[9px] font-bold uppercase tracking-widest text-orange-500">{profile?.dailyStreak} DAY STREAK</div>
               </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="glass-card p-4 rounded-2xl flex flex-col items-center justify-center gap-1">
                  <Coins className="text-yellow-400 w-4 h-4 mb-1" />
                  <span className="text-sm font-bold">{profile?.coins.toLocaleString()}</span>
                  <span className="text-[8px] text-white/30 uppercase font-black">Holdings</span>
               </div>
               <div className="glass-card p-4 rounded-2xl flex flex-col items-center justify-center gap-1">
                  <Zap className="text-cyan-400 w-4 h-4 mb-1" />
                  <span className="text-sm font-bold">{profile?.xp.toLocaleString()}</span>
                  <span className="text-[8px] text-white/30 uppercase font-black">X-Point</span>
               </div>
            </div>
          </div>

          <div className="flex-1 w-full space-y-8">
             <div className="glass-card p-8 rounded-[40px] space-y-8 border border-white/5">
                <div className="space-y-2">
                   <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest pl-1">Display Name</h3>
                   <div className="flex gap-3">
                      <input 
                       value={newUsername} 
                       onChange={e => setNewUsername(e.target.value)}
                       placeholder="Enter name..."
                       className="flex-1 bg-black/40 border border-white/10 rounded-2xl px-6 py-3.5 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500/50 transition-all text-lg font-light tracking-tight" 
                      />
                      <button 
                       onClick={handleUsernameUpdate}
                       className="bg-white text-black font-bold px-8 rounded-2xl text-sm hover:bg-cyan-100 transition-all active:scale-95 shadow-lg whitespace-nowrap"
                      >
                        Recalibrate (100 XP)
                      </button>
                   </div>
                </div>

                <div className="space-y-4">
                   <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest pl-1">System Settings</h3>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { label: 'Theme Matrix', value: profile?.themeId || 'Void Default', action: 'Shift' },
                        { label: 'Chromatic Halo', value: profile?.usernameColor || 'Standard Cyan', action: 'Mutate' },
                        { label: 'Audio Feedback', value: profile?.sfxEnabled ? 'Active' : 'Muted', action: 'Toggle' },
                        { label: 'Telemetry Stream', value: 'Enabled', action: 'Disable' },
                      ].map((node, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-white/[0.02] rounded-2xl border border-white/5 group hover:bg-white/[0.04] transition-colors">
                           <div>
                              <p className="text-[10px] text-white/30 font-bold uppercase">{node.label}</p>
                              <p className="text-sm font-medium">{node.value}</p>
                           </div>
                           <button className="text-[10px] font-bold text-cyan-400/60 group-hover:text-cyan-400 uppercase tracking-widest px-3 py-1 rounded-lg bg-white/5 border border-white/10 transition-all">
                             {node.action}
                           </button>
                        </div>
                      ))}
                      {user?.email === 'vinbago@gmail.com' && (
                        <div className="flex items-center justify-between p-4 bg-red-500/5 rounded-2xl border border-red-500/20 group hover:bg-red-500/10 transition-colors sm:col-span-2">
                           <div className="flex items-center gap-3">
                              <Terminal className="text-red-500 w-5 h-5" />
                              <div>
                                 <p className="text-[10px] text-red-500/60 font-bold uppercase">Administrator Access</p>
                                 <p className="text-sm font-medium text-red-500">Neural Override (Dev Ops)</p>
                              </div>
                           </div>
                           <button 
                              onClick={() => setTab('dev')}
                              className="text-[10px] font-bold text-red-500 uppercase tracking-widest px-3 py-1 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500 hover:text-black transition-all"
                           >
                              Engage
                           </button>
                        </div>
                      )}
                   </div>
                </div>
             </div>

             <div className="glass-card p-12 rounded-[40px] flex flex-col items-center justify-center text-center gap-6 opacity-30 group cursor-not-allowed">
                <Trophy size={48} className="text-white/20 group-hover:scale-110 transition-transform" />
                <div className="space-y-2">
                   <h3 className="font-bold uppercase tracking-widest text-xs">Achievement Matrix</h3>
                   <p className="text-xs italic text-white/40 max-w-[280px]">Collect all axioms across the dimensions to unlock legacy trophies.</p>
                </div>
             </div>
          </div>
       </section>
    </motion.div>
  );
}

function ShopView({ profile, onPurchase }: { profile: UserProfile | null; onPurchase: () => void }) {
  const [processingId, setProcessingId] = useState<string | null>(null);

  const buy = async (item: ShopItem) => {
    if (!profile) return;
    if (processingId) return;
    
    if (profile.coins < item.price) return alert("Insufficient Universal Coins. Absorb more knowledge to earn.");
    if (profile.inventory?.includes(item.id)) return alert("This conceptualization is already materialized in your inventory.");
    
    setProcessingId(item.id);
    try {
      await purchaseItem(profile.uid, item.id, item.price);
      onPurchase();
      // No alert needed for success if UI updates immediately, but user might like confirmation
    } catch (e: any) {
      if (e.message?.includes("already possess")) {
        // Silently refresh if it's an ownership error (already bought)
        onPurchase();
      } else {
        alert(e.message || "Synchronization failed.");
      }
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 pb-32">
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold flex items-center gap-3 italic math-serif">
               <ShoppingBag className="text-cyan-400 w-8 h-8" /> 
               Cosmetic Replicator
            </h2>
            <p className="text-white/40 text-xs mt-1 uppercase tracking-widest">Enhance your manifestation in the mathematical void.</p>
          </div>
          <div className="bg-white/5 border border-white/10 px-6 py-3 rounded-2xl flex items-center gap-3">
             <Coins className="text-yellow-400" />
             <span className="text-xl font-bold text-yellow-500">{profile?.coins.toLocaleString()}</span>
          </div>
       </div>

       <motion.div 
         className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
         initial="hidden"
         animate="visible"
         variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.1
              }
            }
         }}
       >
          {SHOP_ITEMS.map(item => {
            const isOwned = profile?.inventory?.includes(item.id);
            const isProcessing = processingId === item.id;

            return (
              <motion.div 
                key={item.id} 
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: { opacity: 1, y: 0 }
                }}
                className="glass-card p-0 rounded-3xl overflow-hidden hover:border-cyan-500/50 transition-all group flex flex-col"
              >
                 <div className="h-48 relative overflow-hidden flex items-center justify-center bg-black/40">
                    <div className="scale-75 group-hover:scale-110 transition-transform duration-700">
                      <AxioMascot {...item.preview} size="md" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60" />
                    <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[9px] font-bold uppercase tracking-widest text-cyan-400">
                      {item.type}
                    </div>
                 </div>
                 
                 <div className="p-6 flex-1 flex flex-col gap-4">
                    <div>
                      <h3 className="font-bold text-xl group-hover:text-cyan-400 transition-colors uppercase tracking-tight">{item.name}</h3>
                      <p className="text-white/40 text-xs leading-relaxed italic mt-2">{item.description}</p>
                    </div>
                    
                    <button 
                      onClick={() => !isOwned && !isProcessing && buy(item)}
                      disabled={isOwned || isProcessing}
                      className={cn(
                        "mt-auto w-full group/btn relative overflow-hidden py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border",
                        isOwned 
                          ? "bg-white/5 border-white/10 text-white/20 cursor-default" 
                          : isProcessing
                            ? "bg-white/5 border-white/10 text-white/40 cursor-wait"
                            : "bg-white/[0.03] border-white/10 hover:border-cyan-500/50 hover:bg-cyan-500 hover:text-black"
                      )}
                    >
                      {isOwned ? (
                        <span>Synthesized</span>
                      ) : isProcessing ? (
                        <span className="animate-pulse">Processing...</span>
                      ) : (
                        <>
                          <Coins size={18} className="text-yellow-500 group-hover/btn:text-black transition-colors" /> 
                          <span className="text-lg">{item.price.toLocaleString()}</span>
                        </>
                      )}
                      {!isOwned && !isProcessing && <div className="absolute inset-0 bg-cyan-500/20 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300 pointer-events-none" />}
                    </button>
                 </div>
              </motion.div>
            );
          })}
       </motion.div>
    </motion.div>
  );
}

function AvatarView({ profile, onUpdate }: { profile: UserProfile | null; onUpdate: () => void }) {
  const ownedItems = SHOP_ITEMS.filter(item => profile?.inventory?.includes(item.id));

  const handleEquip = async (item: ShopItem) => {
    if (!profile) return;
    const updates: Partial<UserProfile> = {};
    
    if (item.type === 'Theme') {
      updates.themeId = item.id as any;
      if (item.preview.skin) updates.skinId = item.preview.skin;
    } else if (item.type === 'PFP Ring') {
      updates.pfpRingId = item.id;
      if (item.preview.accessory) updates.accessoryId = item.preview.accessory as any;
    } else if (item.type === 'Mascot Skin' || item.type === 'Mythic Skin') {
      updates.skinId = item.preview.skin as any;
    } else if (item.type === 'Accessory') {
      updates.accessoryId = item.preview.accessory as any;
    }

    try {
      await updateCosmetics(profile.uid, updates);
      onUpdate();
    } catch (e) {
      alert("Calibration failed.");
    }
  };

  const isEquipped = (item: ShopItem) => {
    if (item.type === 'PFP Ring') return profile?.pfpRingId === item.id;
    if (item.type === 'Theme') return profile?.themeId === item.id;
    if (item.preview.skin) return profile?.skinId === item.preview.skin;
    if (item.preview.accessory) return profile?.accessoryId === item.preview.accessory;
    return false;
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 pb-32">
       <div>
          <h2 className="text-3xl font-bold flex items-center gap-3 italic math-serif">
             <Ghost className="text-cyan-400 w-8 h-8" /> 
             Neural Manifestation
          </h2>
          <p className="text-white/40 text-xs mt-1 uppercase tracking-widest">Adjust your cognitive representation in the void.</p>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
             <div className="glass-card p-12 rounded-[40px] flex flex-col items-center justify-center text-center relative overflow-hidden group aspect-square">
                <div className="absolute inset-0 bg-axio-glow opacity-30" />
                <AxioMascot skin={profile?.skinId} accessory={profile?.accessoryId} size="lg" mood="idle" />
                <div className="mt-8 z-10">
                   <h3 className="text-lg font-bold uppercase tracking-widest text-cyan-400">{profile?.username}</h3>
                   <p className="text-[10px] text-white/40 italic">Current Synchronization State</p>
                </div>
             </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
             <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest pl-1">Owned Conceptualizations</h3>
                <div className="flex gap-2 flex-wrap justify-end">
                   {profile?.skinId !== 'default' && (
                     <button onClick={() => updateCosmetics(profile!.uid, { skinId: 'default' }).then(onUpdate)} className="text-[9px] uppercase tracking-widest bg-white/5 border border-white/10 px-2 py-1 rounded hover:bg-white/10">Reset Skin</button>
                   )}
                   {profile?.accessoryId !== 'none' && (
                     <button onClick={() => updateCosmetics(profile!.uid, { accessoryId: 'none' }).then(onUpdate)} className="text-[9px] uppercase tracking-widest bg-white/5 border border-white/10 px-2 py-1 rounded hover:bg-white/10">Clear Accessories</button>
                   )}
                   {(profile?.pfpRingId && profile.pfpRingId !== 'none') && (
                     <button onClick={() => updateCosmetics(profile!.uid, { pfpRingId: 'none' }).then(onUpdate)} className="text-[9px] uppercase tracking-widest bg-white/5 border border-white/10 px-2 py-1 rounded hover:bg-white/10">Remove Ring</button>
                   )}
                   {(profile?.themeId && profile.themeId !== 'default') && (
                     <button onClick={() => updateCosmetics(profile!.uid, { themeId: 'default' }).then(onUpdate)} className="text-[9px] uppercase tracking-widest bg-white/5 border border-white/10 px-2 py-1 rounded hover:bg-white/10">Reset Theme</button>
                   )}
                </div>
             </div>
             {ownedItems.length === 0 ? (
               <div className="glass-card p-12 rounded-3xl flex flex-col items-center justify-center text-center gap-4 opacity-40">
                  <ShoppingBag size={48} className="text-white/10" />
                  <p className="text-sm italic">Inventory void detected. Visit the Replicator to acquire forms.</p>
               </div>
             ) : (
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {ownedItems.map(item => (
                    <div key={item.id} className={cn(
                      "glass-card p-4 rounded-3xl flex items-center gap-4 border transition-all",
                      isEquipped(item) ? "border-cyan-500 bg-cyan-500/5 shadow-[0_0_20px_rgba(34,211,238,0.1)]" : "border-white/5 hover:border-white/20"
                    )}>
                      <div className="w-16 h-16 rounded-2xl bg-black/40 flex items-center justify-center shrink-0">
                         <AxioMascot {...item.preview} size="sm" />
                      </div>
                      <div className="flex-1">
                         <h4 className="font-bold text-sm uppercase tracking-tight">{item.name}</h4>
                         <p className="text-[10px] text-white/40 uppercase tracking-widest">{item.type}</p>
                      </div>
                      <button 
                        onClick={() => !isEquipped(item) && handleEquip(item)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                          isEquipped(item) 
                            ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(34,211,238,0.4)]" 
                            : "bg-white/5 border border-white/10 hover:bg-white/10"
                        )}
                      >
                        {isEquipped(item) ? 'Equipped' : 'Equip'}
                      </button>
                    </div>
                  ))}
               </div>
             )}
          </div>
       </div>
    </motion.div>
  );
}
