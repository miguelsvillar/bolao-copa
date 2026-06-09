// Popula dados de teste no Firestore (use o emulador ou um projeto de dev).
// Uso:
//   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json node seed.js
// ou com emulador:
//   FIRESTORE_EMULATOR_HOST=localhost:8080 node seed.js

import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

initializeApp({ credential: process.env.GOOGLE_APPLICATION_CREDENTIALS ? applicationDefault() : undefined });
const db = getFirestore();

const dia = (offset, h = 16) => {
  const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(h, 0, 0, 0);
  return d;
};
const bloqueio = (dataJogo) => {
  const b = new Date(dataJogo); b.setUTCHours(2, 59, 0, 0);
  return Timestamp.fromDate(b);
};

async function run() {
  // Config do torneio (início daqui a 7 dias)
  await db.collection('config').doc('tournament').set({
    nome: 'Copa do Mundo 2026', temporada: '2026',
    dataInicio: Timestamp.fromDate(dia(7)),
  });

  // Standings (2 grupos de exemplo)
  await db.collection('standings').doc('A').set({
    grupo: 'A',
    times: [
      { timeId: '1', nome: 'Brasil', pontos: 0, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, saldoGols: 0, posicao: 1 },
      { timeId: '2', nome: 'México', pontos: 0, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, saldoGols: 0, posicao: 2 },
    ],
    atualizadoEm: Timestamp.now(),
  });
  await db.collection('standings').doc('B').set({
    grupo: 'B',
    times: [
      { timeId: '3', nome: 'França', pontos: 0, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, saldoGols: 0, posicao: 1 },
      { timeId: '4', nome: 'Argentina', pontos: 0, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, saldoGols: 0, posicao: 2 },
    ],
    atualizadoEm: Timestamp.now(),
  });

  // Scorers
  await db.collection('scorers').doc('100').set({ id: '100', nome: 'Endrick', timeId: '1', timeNome: 'Brasil', gols: 0 });
  await db.collection('scorers').doc('101').set({ id: '101', nome: 'Mbappé', timeId: '3', timeNome: 'França', gols: 0 });

  // Matches
  const jogos = [
    { id: 'm1', fase: 'grupos', grupo: 'A', casa: ['1', 'Brasil', '🇧🇷'], fora: ['2', 'México', '🇲🇽'], data: dia(8), status: 'agendado' },
    { id: 'm2', fase: 'grupos', grupo: 'B', casa: ['3', 'França', '🇫🇷'], fora: ['4', 'Argentina', '🇦🇷'], data: dia(8, 19), status: 'agendado' },
    { id: 'm3', fase: 'grupos', grupo: 'A', casa: ['1', 'Brasil', '🇧🇷'], fora: ['4', 'Argentina', '🇦🇷'], data: dia(-1), status: 'finalizado', pc: 2, pf: 1, gols: ['100'] },
  ];
  for (const j of jogos) {
    await db.collection('matches').doc(j.id).set({
      id: j.id, fase: j.fase, grupo: j.grupo,
      timeCasa: { id: j.casa[0], nome: j.casa[1], bandeira: j.casa[2] },
      timeFora: { id: j.fora[0], nome: j.fora[1], bandeira: j.fora[2] },
      data: Timestamp.fromDate(j.data),
      status: j.status,
      placarCasa: j.pc ?? null, placarFora: j.pf ?? null,
      artilheiros: j.gols ?? [],
      bloqueioPalpite: bloqueio(j.data),
    });
  }

  console.log('Seed concluído ✔');
}

run().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
