import {
  collection, doc, getDoc, getDocs, onSnapshot,
  query, orderBy, where, limit,
} from 'firebase/firestore';
import { db } from './firebase';

export function subscribeMatches(callback) {
  const q = query(collection(db, 'matches'), orderBy('data', 'asc'));
  return onSnapshot(q, (snap) =>
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  );
}

export function subscribeProximosJogos(callback, max = 5) {
  const q = query(
    collection(db, 'matches'),
    where('status', '==', 'agendado'),
    orderBy('data', 'asc'),
    limit(max)
  );
  return onSnapshot(q, (snap) =>
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  );
}

export function subscribeUltimosResultados(callback, max = 5) {
  const q = query(
    collection(db, 'matches'),
    where('status', '==', 'finalizado'),
    orderBy('data', 'desc'),
    limit(max)
  );
  return onSnapshot(q, (snap) =>
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  );
}

export async function getConfigTorneio() {
  const snap = await getDoc(doc(db, 'config', 'tournament'));
  return snap.exists() ? snap.data() : null;
}

export async function getScorers() {
  const snap = await getDocs(
    query(collection(db, 'scorers'), orderBy('gols', 'desc'), limit(50))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getStandings() {
  const snap = await getDocs(collection(db, 'standings'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
