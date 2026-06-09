import {
  collection, doc, getDoc, getDocs, setDoc, onSnapshot,
  query, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

// ---------- Palpitômetro (por jogo) ----------

export async function salvarPalpiteJogo({ groupId, uid, matchId, resultado, placarCasa, placarFora, artilheiroId }) {
  const id = `${groupId}_${uid}_${matchId}`;
  await setDoc(
    doc(db, 'predictions', id),
    {
      groupId, uid, matchId,
      resultado,
      placarCasa: placarCasa ?? null,
      placarFora: placarFora ?? null,
      artilheiroId: artilheiroId ?? null,
      pontosObtidos: 0,
      dataEnvio: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribePalpitesUsuario(groupId, uid, callback) {
  const q = query(
    collection(db, 'predictions'),
    where('groupId', '==', groupId),
    where('uid', '==', uid)
  );
  return onSnapshot(q, (snap) => {
    const map = {};
    snap.forEach((d) => { map[d.data().matchId] = { id: d.id, ...d.data() }; });
    callback(map);
  });
}

// ---------- Palpite geral (torneio) ----------

export async function salvarPalpiteGeral({ groupId, uid, dados }) {
  const id = `${groupId}_${uid}`;
  await setDoc(
    doc(db, 'tournamentPredictions', id),
    {
      groupId, uid,
      ...dados,
      pontosObtidos: 0,
      bloqueado: false,
      dataEnvio: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function getPalpiteGeral(groupId, uid) {
  const snap = await getDoc(doc(db, 'tournamentPredictions', `${groupId}_${uid}`));
  return snap.exists() ? snap.data() : null;
}

export async function contarPalpitesPendentes(groupId, uid) {
  const matchesSnap = await getDocs(
    query(collection(db, 'matches'), where('status', '==', 'agendado'))
  );
  const predsSnap = await getDocs(
    query(collection(db, 'predictions'),
      where('groupId', '==', groupId), where('uid', '==', uid))
  );
  const palpitados = new Set(predsSnap.docs.map((d) => d.data().matchId));
  const agora = Date.now();
  let pendentes = 0;
  matchesSnap.forEach((d) => {
    const m = d.data();
    const bloqueio = m.bloqueioPalpite?.toMillis?.() ?? Infinity;
    if (agora < bloqueio && !palpitados.has(d.id)) pendentes += 1;
  });
  return pendentes;
}
