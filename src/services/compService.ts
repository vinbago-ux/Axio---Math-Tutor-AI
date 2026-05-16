import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  updateDoc, 
  doc, 
  serverTimestamp,
  deleteDoc,
  getDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface Competition {
  id: string;
  type: 'random' | 'friend';
  status: 'waiting' | 'active' | 'finished';
  participants: string[];
  scores: Record<string, number>;
  topic: string;
  difficulty: string;
}

export async function findOrJoinCompetition(uid: string, topic: string, difficulty: string) {
  try {
    // Look for an open waiting competition with same topic/difficulty
    const q = query(
      collection(db, 'competitions'),
      where('status', '==', 'waiting'),
      where('topic', '==', topic),
      where('difficulty', '==', difficulty)
    );
    
    const snap = await getDocs(q); // I'll need to import getDocs
    
    // Check if any existing waiting competition
    if (!snap.empty) {
      const compDoc = snap.docs[0];
      const data = compDoc.data();
      if (!data.participants.includes(uid)) {
        await updateDoc(doc(db, 'competitions', compDoc.id), {
          participants: [...data.participants, uid],
          status: 'active', // Start when 2 people are in
          updatedAt: serverTimestamp(),
        });
        return compDoc.id;
      }
    }

    // Create a new one
    const docRef = await addDoc(collection(db, 'competitions'), {
      type: 'random',
      status: 'waiting',
      participants: [uid],
      scores: { [uid]: 0 },
      topic,
      difficulty,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'competitions');
  }
}

import { getDocs } from 'firebase/firestore';

export function subscribeToCompetition(compId: string, callback: (comp: Competition) => void) {
  return onSnapshot(doc(db, 'competitions', compId), (snapshot) => {
    if (snapshot.exists()) {
      callback({ id: snapshot.id, ...snapshot.data() } as Competition);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, `competitions/${compId}`);
  });
}

export async function updateScore(compId: string, uid: string, newScore: number) {
  try {
    const docRef = doc(db, 'competitions', compId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const scores = { ...snap.data().scores, [uid]: newScore };
      await updateDoc(docRef, { scores, updatedAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `competitions/${compId}`);
  }
}
