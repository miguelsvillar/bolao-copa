import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db } from './firebase';

// Ranking em tempo real a partir de groupMembers (recalculado por Cloud Function).
export function subscribeRanking(groupId, callback) {
  const q = query(
    collection(db, 'groupMembers'),
    where('groupId', '==', groupId),
    orderBy('pontos', 'desc')
  );
  return onSnapshot(q, (snap) => {
    const lista = snap.docs.map((d, i) => ({
      ...d.data(),
      posicao: i + 1,
    }));
    callback(lista);
  });
}
