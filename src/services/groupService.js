import {
  collection, doc, addDoc, getDoc, getDocs, setDoc, updateDoc,
  query, where, arrayUnion, serverTimestamp, runTransaction,
} from 'firebase/firestore';
import { db } from './firebase';

const REGRAS_PADRAO = {
  acertarVencedor: 3,
  acertarPlacar: 10,
  acertarArtilheiroJogo: 5,
  acertarCampeao: 20,
  acertarVice: 15,
  acertarTerceiro: 10,
  acertarArtilheiroCopa: 15,
};

function gerarCodigo() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function criarGrupo({ nome, admin, qtdParticipantes, premiacoes, regrasPontuacao }) {
  // garante código único
  let codigo;
  for (let i = 0; i < 5; i++) {
    codigo = gerarCodigo();
    const dup = await getDocs(query(collection(db, 'groups'), where('codigo', '==', codigo)));
    if (dup.empty) break;
  }

  const ref = await addDoc(collection(db, 'groups'), {
    codigo,
    nome,
    adminId: admin.uid,
    adminNome: admin.nome,
    qtdParticipantes: Number(qtdParticipantes) || 0,
    participantes: [admin.uid],
    premiacoes: premiacoes || [],
    regrasPontuacao: { ...REGRAS_PADRAO, ...(regrasPontuacao || {}) },
    dataCriacao: serverTimestamp(),
  });
  await updateDoc(ref, { id: ref.id });

  await associarMembro(ref.id, admin);
  return { id: ref.id, codigo };
}

export async function buscarPorCodigo(codigo) {
  const snap = await getDocs(
    query(collection(db, 'groups'), where('codigo', '==', codigo.toUpperCase()))
  );
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

export async function entrarNoGrupo(codigo, usuario) {
  const grupo = await buscarPorCodigo(codigo);
  if (!grupo) throw new Error('Grupo não encontrado.');
  if (grupo.participantes?.includes(usuario.uid)) return grupo;
  if (grupo.qtdParticipantes && grupo.participantes.length >= grupo.qtdParticipantes) {
    throw new Error('Grupo lotado.');
  }
  await updateDoc(doc(db, 'groups', grupo.id), {
    participantes: arrayUnion(usuario.uid),
  });
  await associarMembro(grupo.id, usuario);
  return grupo;
}

async function associarMembro(groupId, usuario) {
  const memberId = `${groupId}_${usuario.uid}`;
  await setDoc(doc(db, 'groupMembers', memberId), {
    groupId,
    uid: usuario.uid,
    nome: usuario.nome,
    pontos: 0,
    acertos: 0,
    dataEntrada: serverTimestamp(),
  });
  // atualiza perfil do usuário
  await runTransaction(db, async (tx) => {
    const uref = doc(db, 'users', usuario.uid);
    const usnap = await tx.get(uref);
    const data = usnap.data() || {};
    const grupos = Array.from(new Set([...(data.grupos || []), groupId]));
    tx.update(uref, { grupos, grupoAtual: groupId });
  });
}

export async function getGrupo(groupId) {
  const snap = await getDoc(doc(db, 'groups', groupId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function atualizarRegras(groupId, regrasPontuacao, premiacoes) {
  await updateDoc(doc(db, 'groups', groupId), { regrasPontuacao, premiacoes });
}
