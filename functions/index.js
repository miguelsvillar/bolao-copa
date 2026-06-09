import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import {
  fetchMatches, fetchScorers, fetchStandings, fetchGoalScorers,
} from './footballApi.js';
import { pontosPalpiteJogo, pontosPalpiteGeral } from './scoring.js';

initializeApp();
const db = getFirestore();

// ===========================================================================
// ESTRATÉGIA DE SINCRONIZAÇÃO (orçamento de requisições)
// ===========================================================================
// API-Football free = 100 req/dia. Cada chamada (fixtures, scorers, standings,
// ou eventos de um jogo) = 1 requisição. Em vez de sincronizar tudo a cada
// 10 min o dia inteiro (estouraria o limite), o agendador roda a cada 15 min
// mas DECIDE o que sincronizar conforme o que está acontecendo:
//
//  - Sempre que rodar: busca fixtures (1 req) — é barato e mantém placares.
//  - Há jogo AO VIVO? busca eventos de cada jogo ao vivo (1 req por jogo) +
//    artilharia (1 req). É quando os dados realmente mudam.
//  - Sem jogo ao vivo: scorers e standings só são atualizados 1x a cada ~3h.
//
// Resultado típico:
//  - Dia sem jogo: ~96 fixtures-checks? Não — fora de janela reduzimos (abaixo).
//  - Para economizar de verdade, fixtures também só roda com frequência alta
//    quando há jogo próximo (≤3h) ou ao vivo; caso contrário, 1x/hora.
// ===========================================================================

const MAX_REQ_DIA = 90; // margem de segurança abaixo de 100

async function getOrcamento() {
  const hoje = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const ref = db.collection('config').doc('apiOrcamento');
  const snap = await ref.get();
  const data = snap.exists ? snap.data() : {};
  if (data.dia !== hoje) return { ref, dia: hoje, usadas: 0 };
  return { ref, dia: hoje, usadas: data.usadas || 0 };
}

async function gastar(orc, n) {
  orc.usadas += n;
  await orc.ref.set({ dia: orc.dia, usadas: orc.usadas }, { merge: true });
}

function temReq(orc, n) {
  return orc.usadas + n <= MAX_REQ_DIA;
}

// ---------------------------------------------------------------------------
// Agendador principal — roda a cada 15 min, decide o que fazer
// ---------------------------------------------------------------------------
export const syncInteligente = onSchedule(
  { schedule: 'every 15 minutes', timeZone: 'America/Sao_Paulo', timeoutSeconds: 300 },
  async () => {
    const orc = await getOrcamento();
    const agora = Date.now();

    // 1) Estado atual dos jogos no nosso banco
    const matchesSnap = await db.collection('matches').get();
    const aoVivo = [];
    let jogoProximo = false; // algum jogo começa em ≤ 3h?
    matchesSnap.forEach((d) => {
      const m = d.data();
      if (m.status === 'ao_vivo') aoVivo.push({ id: d.id, ...m });
      const ini = m.data?.toMillis?.() ?? 0;
      if (m.status === 'agendado' && ini - agora > 0 && ini - agora <= 3 * 3600 * 1000) {
        jogoProximo = true;
      }
    });

    const janelaAtiva = aoVivo.length > 0 || jogoProximo;

    // 2) Fixtures: alta frequência (toda rodada de 15min) na janela ativa;
    //    fora da janela, só a cada hora (minuto < 15).
    const minuto = new Date().getMinutes();
    const deveAtualizarFixtures = janelaAtiva || minuto < 15;

    if (deveAtualizarFixtures && temReq(orc, 1)) {
      await syncFixtures();
      await gastar(orc, 1);
    }

    // 3) Eventos (quem marcou) para cada jogo ao vivo — 1 req cada
    for (const jogo of aoVivo) {
      if (!temReq(orc, 1)) break;
      try {
        const artilheiros = await fetchGoalScorers(jogo.id);
        await db.collection('matches').doc(jogo.id).set({ artilheiros }, { merge: true });
        await gastar(orc, 1);
      } catch (e) { console.error('eventos', jogo.id, e.message); }
    }

    // 4) Artilharia + classificação:
    //    - na janela ativa: a cada ~30 min (minuto 0 ou 30)
    //    - fora da janela: a cada ~3h (hora múltipla de 3, minuto < 15)
    const hora = new Date().getHours();
    const atualizarAux = janelaAtiva
      ? (minuto < 15 || (minuto >= 30 && minuto < 45))
      : (hora % 3 === 0 && minuto < 15);

    if (atualizarAux && temReq(orc, 2)) {
      await syncScorers();
      await syncStandings();
      await gastar(orc, 2);
    }
  }
);

// ---------------------------------------------------------------------------
// Sincronização manual (callable) — para popular a base na primeira vez
// ---------------------------------------------------------------------------
export const syncNow = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Login obrigatório.');
  await syncFixtures();
  await syncScorers();
  await syncStandings();
  return { ok: true };
});

// ---------------------------------------------------------------------------
// Funções de sync individuais
// ---------------------------------------------------------------------------
function calcBloqueio(dataISO) {
  // 23:59 (horário de Brasília, UTC-3) do dia anterior == 02:59 UTC do dia do jogo
  const d = new Date(dataISO);
  const bloqueio = new Date(d);
  bloqueio.setUTCHours(2, 59, 0, 0);
  return Timestamp.fromDate(bloqueio);
}

async function syncFixtures() {
  const matches = await fetchMatches();
  const batch = db.batch();
  for (const m of matches) {
    // preserva artilheiros já coletados via eventos (não sobrescreve com [])
    const { artilheiros, ...resto } = m;
    batch.set(db.collection('matches').doc(m.id), {
      ...resto,
      data: Timestamp.fromDate(new Date(m.dataISO)),
      bloqueioPalpite: calcBloqueio(m.dataISO),
    }, { merge: true });
  }
  await batch.commit();
}

async function syncScorers() {
  const scorers = await fetchScorers();
  const batch = db.batch();
  for (const s of scorers) {
    batch.set(db.collection('scorers').doc(s.id),
      { ...s, atualizadoEm: FieldValue.serverTimestamp() }, { merge: true });
  }
  await batch.commit();
}

async function syncStandings() {
  const standings = await fetchStandings();
  const batch = db.batch();
  for (const st of standings) {
    batch.set(db.collection('standings').doc(st.grupo),
      { ...st, atualizadoEm: FieldValue.serverTimestamp() }, { merge: true });
  }
  await batch.commit();
}

// ===========================================================================
// RECÁLCULO DE PONTUAÇÃO quando um jogo é gravado/finalizado
// ===========================================================================
export const onMatchWritten = onDocumentWritten('matches/{matchId}', async (event) => {
  const after = event.data?.after?.data();
  if (!after || after.status !== 'finalizado') return;

  const matchId = event.params.matchId;
  const match = { id: matchId, ...after };

  const preds = await db.collection('predictions').where('matchId', '==', matchId).get();
  if (preds.empty) return;

  const regrasCache = {};
  const afetados = new Set();

  const batch = db.batch();
  for (const docu of preds.docs) {
    const p = docu.data();
    if (!regrasCache[p.groupId]) {
      const g = await db.collection('groups').doc(p.groupId).get();
      regrasCache[p.groupId] = g.data()?.regrasPontuacao || {};
    }
    const pontos = pontosPalpiteJogo(p, match, regrasCache[p.groupId]);
    batch.update(docu.ref, { pontosObtidos: pontos });
    afetados.add(`${p.groupId}|${p.uid}`);
  }
  await batch.commit();

  for (const chave of afetados) {
    const [groupId, uid] = chave.split('|');
    await recalcMembro(groupId, uid);
  }
  const grupos = new Set([...afetados].map((c) => c.split('|')[0]));
  for (const groupId of grupos) await atualizarRanking(groupId);
});

// ===========================================================================
// RECÁLCULO DO PALPITE GERAL (campeão/vice/terceiro/artilheiro)
// ===========================================================================
export const recalcGeral = onSchedule(
  { schedule: 'every 60 minutes', timeZone: 'America/Sao_Paulo' },
  async () => {
    const finaisSnap = await db.collection('config').doc('finais').get();
    if (!finaisSnap.exists) return;
    const finais = finaisSnap.data();

    const tps = await db.collection('tournamentPredictions').get();
    const regrasCache = {};
    const afetados = new Set();

    const batch = db.batch();
    for (const docu of tps.docs) {
      const tp = docu.data();
      if (!regrasCache[tp.groupId]) {
        const g = await db.collection('groups').doc(tp.groupId).get();
        regrasCache[tp.groupId] = g.data()?.regrasPontuacao || {};
      }
      const pontos = pontosPalpiteGeral(tp, finais, regrasCache[tp.groupId]);
      batch.update(docu.ref, { pontosObtidos: pontos });
      afetados.add(`${tp.groupId}|${tp.uid}`);
    }
    await batch.commit();

    for (const chave of afetados) {
      const [groupId, uid] = chave.split('|');
      await recalcMembro(groupId, uid);
    }
    const grupos = new Set([...afetados].map((c) => c.split('|')[0]));
    for (const groupId of grupos) await atualizarRanking(groupId);
  }
);

// ===========================================================================
// Helpers de agregação
// ===========================================================================
async function recalcMembro(groupId, uid) {
  const preds = await db.collection('predictions')
    .where('groupId', '==', groupId).where('uid', '==', uid).get();
  let total = 0, acertos = 0;
  preds.forEach((d) => {
    const pts = d.data().pontosObtidos || 0;
    total += pts;
    if (pts > 0) acertos += 1;
  });

  const tp = await db.collection('tournamentPredictions').doc(`${groupId}_${uid}`).get();
  if (tp.exists) total += tp.data().pontosObtidos || 0;

  await db.collection('groupMembers').doc(`${groupId}_${uid}`)
    .set({ pontos: total, acertos }, { merge: true });
}

async function atualizarRanking(groupId) {
  const membros = await db.collection('groupMembers')
    .where('groupId', '==', groupId).orderBy('pontos', 'desc').get();

  const posicoes = membros.docs.map((d, i) => {
    const m = d.data();
    return { uid: m.uid, nome: m.nome, pontos: m.pontos || 0, posicao: i + 1 };
  });

  await db.collection('rankings').doc(groupId).set({
    groupId, posicoes, atualizadoEm: FieldValue.serverTimestamp(),
  });
}
