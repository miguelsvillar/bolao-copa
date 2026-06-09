import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

export async function registrar({ nome, email, senha }) {
  const cred = await createUserWithEmailAndPassword(auth, email, senha);
  await updateProfile(cred.user, { displayName: nome });
  await setDoc(doc(db, 'users', cred.user.uid), {
    uid: cred.user.uid,
    nome,
    email,
    grupoAtual: null,
    grupos: [],
    dataCriacao: serverTimestamp(),
  });
  return cred.user;
}

export async function login({ email, senha }) {
  const cred = await signInWithEmailAndPassword(auth, email, senha);
  return cred.user;
}

export function logout() {
  return signOut(auth);
}

export async function getPerfil(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}
