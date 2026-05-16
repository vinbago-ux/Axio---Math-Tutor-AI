import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  updateDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface Friendship {
  id: string;
  user1: string;
  user2: string;
  status: 'pending' | 'accepted';
}

export async function sendFriendRequest(fromUid: string, toUid: string) {
  try {
    await addDoc(collection(db, 'friendships'), {
      user1: fromUid,
      user2: toUid,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'friendships');
  }
}

export async function acceptFriendRequest(friendshipId: string) {
  try {
    await updateDoc(doc(db, 'friendships', friendshipId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendships/${friendshipId}`);
  }
}

export async function getFriends(uid: string) {
  try {
    const q1 = query(collection(db, 'friendships'), where('user1', '==', uid), where('status', '==', 'accepted'));
    const q2 = query(collection(db, 'friendships'), where('user2', '==', uid), where('status', '==', 'accepted'));
    
    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    return [...snap1.docs, ...snap2.docs].map(doc => doc.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'friendships');
    return [];
  }
}

export interface StudyGroup {
  id: string;
  name: string;
  members: string[];
  creatorId: string;
}

export async function createStudyGroup(name: string, creatorId: string) {
  try {
    const docRef = await addDoc(collection(db, 'studyGroups'), {
      name,
      creatorId,
      members: [creatorId],
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'studyGroups');
  }
}

export function subscribeToMessages(groupId: string, callback: (messages: any[]) => void) {
  const q = query(
    collection(db, 'studyGroups', groupId, 'messages'),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, `studyGroups/${groupId}/messages`);
  });
}

export async function sendMessage(groupId: string, senderId: string, text: string) {
  try {
    await addDoc(collection(db, 'studyGroups', groupId, 'messages'), {
      senderId,
      text,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studyGroups/${groupId}/messages`);
  }
}
