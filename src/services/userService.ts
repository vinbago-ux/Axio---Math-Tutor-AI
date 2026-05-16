import { 
  setDoc, 
  getDoc, 
  updateDoc, 
  doc, 
  serverTimestamp, 
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  where,
  addDoc,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { calculateLevel, getRankTier, DIFFICULTY_CONFIG } from '../lib/math';

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  photoURL: string | null;
  xp: number;
  level: number;
  coins: number;
  dailyStreak: number;
  lastRewardDate: any;
  rankTier: string;
  themeId: string;
  skinId: 'default' | 'prime' | 'golden' | 'void' | 'cyber' | 'hologram' | 'chalk' | 'nebula';
  accessoryId: 'none' | 'visor' | 'shards' | 'ring' | 'neon_ring' | 'neuro_visor' | 'chaos_shards' | 'crown' | 'beats' | 'shades' | 'orbit' | 'antenna';
  usernameColor: string;
  pfpRingId: string;
  sfxEnabled: boolean;
  achievements: string[];
  inventory: string[];
}

export const INITIAL_PROFILE: Omit<UserProfile, 'uid' | 'username' | 'email'> = {
  photoURL: null,
  xp: 0,
  level: 0,
  coins: 0,
  dailyStreak: 0,
  lastRewardDate: null,
  rankTier: 'Novice',
  themeId: 'default',
  skinId: 'default',
  accessoryId: 'none',
  usernameColor: '#22d3ee',
  pfpRingId: 'none',
  sfxEnabled: true,
  achievements: [],
  inventory: [],
};

export async function createProfile(uid: string, username: string, email: string) {
  try {
    // Uniqueness check for signup
    const q = query(collection(db, 'users'), where('username', '==', username), limit(1));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      throw new Error("This identity is already manifestation in the void. Choose another designated alias.");
    }

    const profile: UserProfile = {
      uid,
      username,
      email,
      ...INITIAL_PROFILE,
    };

    await setDoc(doc(db, 'users', uid), {
      ...profile,
      createdAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    if (error instanceof Error && error.message.includes("manifestation")) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function getProfile(uid: string): Promise<UserProfile | null> {
  try {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        uid,
        ...INITIAL_PROFILE,
        ...data
      } as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    return null;
  }
}

function getDifficultyFromXP(xp: number): string {
  if (xp >= 2000) return 'extreme';
  if (xp >= 500) return 'hard';
  if (xp >= 100) return 'medium';
  if (xp >= 25) return 'easy';
  return 'cakewalk';
}

export async function addXP(uid: string, amount: number) {
  try {
    const profile = await getProfile(uid);
    if (!profile) return;

    const newXP = profile.xp + amount;
    const newLevel = calculateLevel(newXP);
    const newTier = getRankTier(newLevel);
    const diff = getDifficultyFromXP(amount);
    const earnedCoins = (DIFFICULTY_CONFIG as any)[diff]?.coins || Math.floor(amount / 2);

    await updateDoc(doc(db, 'users', uid), {
      xp: newXP,
      level: newLevel,
      rankTier: newTier,
      coins: profile.coins + earnedCoins,
      updatedAt: serverTimestamp(),
    });

    return { newXP, newLevel, newTier, earnedCoins };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateUsername(uid: string, newUsername: string) {
  try {
    const profile = await getProfile(uid);
    if (!profile) throw new Error("Profile not found");
    
    // Uniqueness check
    const q = query(collection(db, 'users'), where('username', '==', newUsername), limit(1));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) throw new Error("This identity is already manifestation in the void.");

    if (profile.xp < 100) throw new Error("Insufficient XP (100 required)");

    const newXP = profile.xp - 100;
    const newLevel = calculateLevel(newXP);
    const newTier = getRankTier(newLevel);

    await updateDoc(doc(db, 'users', uid), {
      username: newUsername,
      xp: newXP,
      level: newLevel,
      rankTier: newTier,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    throw error;
  }
}

export async function devModifyStats(uid: string, updates: Partial<{xp: number, coins: number}>) {
  try {
    const profile = await getProfile(uid);
    if (!profile) return;

    const newXP = updates.xp !== undefined ? updates.xp : profile.xp;
    const newCoins = updates.coins !== undefined ? updates.coins : profile.coins;
    const newLevel = calculateLevel(newXP);
    const newTier = getRankTier(newLevel);

    await updateDoc(doc(db, 'users', uid), {
      xp: newXP,
      coins: newCoins,
      level: newLevel,
      rankTier: newTier,
      updatedAt: serverTimestamp(),
    });
    
    return { newXP, newLevel, newTier };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updatePhotoURL(uid: string, photoURL: string) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoURL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    throw error;
  }
}

export async function updateCosmetics(uid: string, updates: Partial<UserProfile>) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function purchaseItem(uid: string, itemId: string, price: number) {
  try {
    const userRef = doc(db, 'users', uid);
    
    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists()) {
        throw new Error("Manifestation not found.");
      }

      const profile = userDoc.data() as UserProfile;
      const currentCoins = profile.coins || 0;
      const inventory = profile.inventory || [];

      if (currentCoins < price) {
        throw new Error("Insufficient Universal Coins.");
      }
      if (inventory.includes(itemId)) {
        throw new Error("You already possess this conceptualization.");
      }

      transaction.update(userRef, {
        coins: currentCoins - price,
        inventory: [...inventory, itemId],
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    throw error;
  }
}

export async function getLeaderboard(limitCount = 10) {
  try {
    const q = query(collection(db, 'users'), orderBy('xp', 'desc'), limit(limitCount));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
    return [];
  }
}

export async function saveChatMessage(uid: string, message: { role: 'user' | 'axio', text: string }) {
  try {
    const chatRef = collection(db, 'users', uid, 'chats');
    await addDoc(chatRef, {
      ...message,
      timestamp: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/chats`);
  }
}

export async function getChatMessages(uid: string) {
  try {
    const chatRef = collection(db, 'users', uid, 'chats');
    const q = query(chatRef, orderBy('timestamp', 'asc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ role: doc.data().role, text: doc.data().text }));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/chats`);
    return [];
  }
}

export async function clearChatMessages(uid: string) {
  try {
    const chatRef = collection(db, 'users', uid, 'chats');
    const snapshot = await getDocs(chatRef);
    if (snapshot.empty) return;
    
    const batch = writeBatch(db);
    snapshot.docs.forEach(docSnap => batch.delete(docSnap.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/chats`);
  }
}
