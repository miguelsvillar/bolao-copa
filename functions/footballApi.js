// Integração com API-Football (api-sports.io) para a Copa do Mundo 2026.
//
// Configuração:
//   1. Crie conta gratuita em https://www.api-football.com/ (plano free: 100 req/dia)
//   2. Pegue sua API key no dashboard
//   3. Configure: firebase functions:config:set apifootball.key="SUA_CHAVE"
//      (ou defina a env API_FOOTBALL_KEY)
//
// Copa do Mundo: league=1, season=2026.

const BASE = 'https://v3.football.api-sports.io';
const LEAGUE = 1;     // FIFA World Cup
const SEASON = 2026;

function headers() {
  const key = process.env.API_FOOTBALL_KEY || process.env.APIFOOTBALL_KEY;
  return { 'x-apisports-key': key || '' };
}

async function call(path) {
  const res = await fetch(`${BASE}${path}`, { headers: headers() });
  if (!res.ok) throw new Error(`API-Football ${path} -> HTTP ${res.status}`);
  const json = await res.json();
  // a API devolve erros dentro do corpo mesmo com HTTP 200
  if (json.errors && Object.keys(json.errors).length) {
    throw new Error(`API-Football ${path} -> ${JSON.stringify(json.errors)}`);
  }
  return json.response || [];
}

// ---------------------------------------------------------------------------
// JOGOS (fixtures) — também já traz placar e gols agregados
// ---------------------------------------------------------------------------
export async function fetchMatches() {
  const fixtures = await call(`/fixtures?league=${LEAGUE}&season=${SEASON}`);
  return fixtures.map(normalizeFixture);
}

// Eventos de um jogo (pra saber QUEM marcou). Use só para jogos ao vivo/recentes,
// pois cada chamada consome 1 requisição.
export async function fetchGoalScorers(fixtureId) {
  const events = await call(`/fixtures/events?fixture=${fixtureId}`);
  return events
    .filter((e) => e.type === 'Goal' && e.detail !== 'Missed Penalty')
    .map((e) => String(e.player?.id))
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// ARTILHARIA (top scorers)
// ---------------------------------------------------------------------------
export async function fetchScorers() {
  const data = await call(`/players/topscorers?league=${LEAGUE}&season=${SEASON}`);
  return data.map((item) => {
    const stat = item.statistics?.[0] || {};
    return {
      id: String(item.player?.id),
      nome: item.player?.name,
      timeId: String(stat.team?.id),
      timeNome: stat.team?.name,
      gols: stat.goals?.total || 0,
    };
  });
}

// ---------------------------------------------------------------------------
// CLASSIFICAÇÃO DOS GRUPOS (standings)
// ---------------------------------------------------------------------------
export async function fetchStandings() {
  const data = await call(`/standings?league=${LEAGUE}&season=${SEASON}`);
  // estrutura: response[0].league.standings = [ [grupo A...], [grupo B...], ... ]
  const grupos = data?.[0]?.league?.standings || [];
  return grupos.map((tabela) => {
    // o nome do grupo vem em cada linha (ex: "Group A")
    const nomeGrupo = (tabela[0]?.group || '').replace('Group ', '').trim() || '?';
    return {
      grupo: nomeGrupo,
      times: tabela.map((t) => ({
        timeId: String(t.team?.id),
        nome: t.team?.name,
        pontos: t.points || 0,
        jogos: t.all?.played || 0,
        vitorias: t.all?.win || 0,
        empates: t.all?.draw || 0,
        derrotas: t.all?.lose || 0,
        saldoGols: t.goalsDiff || 0,
        posicao: t.rank || 0,
      })),
    };
  });
}

// ---------------------------------------------------------------------------
// Normalização de um fixture
// ---------------------------------------------------------------------------
function faseFromRound(round = '') {
  const r = round.toLowerCase();
  if (r.includes('group')) return 'grupos';
  if (r.includes('round of 32') || r.includes('32')) return '16avos';
  if (r.includes('round of 16') || r.includes('16')) return 'oitavas';
  if (r.includes('quarter')) return 'quartas';
  if (r.includes('semi')) return 'semis';
  if (r.includes('3rd') || r.includes('third')) return 'terceiro';
  if (r.includes('final')) return 'final';
  return round;
}

function statusFromApi(short) {
  // API-Football status curtos: NS, 1H, HT, 2H, ET, P, FT, AET, PEN, PST, CANC...
  if (['FT', 'AET', 'PEN'].includes(short)) return 'finalizado';
  if (['1H', 'HT', '2H', 'ET', 'P', 'BT', 'LIVE'].includes(short)) return 'ao_vivo';
  return 'agendado';
}

function grupoLetra(round = '') {
  const m = round.match(/Group\s+([A-L])/i);
  return m ? m[1].toUpperCase() : null;
}

function normalizeFixture(f) {
  const fx = f.fixture || {};
  const teams = f.teams || {};
  const goals = f.goals || {};
  const league = f.league || {};
  return {
    id: String(fx.id),
    fase: faseFromRound(league.round),
    grupo: grupoLetra(league.round),
    timeCasa: { id: String(teams.home?.id), nome: teams.home?.name, bandeira: teams.home?.logo || '' },
    timeFora: { id: String(teams.away?.id), nome: teams.away?.name, bandeira: teams.away?.logo || '' },
    dataISO: fx.date,
    status: statusFromApi(fx.status?.short),
    statusShort: fx.status?.short,
    placarCasa: goals.home ?? null,
    placarFora: goals.away ?? null,
    artilheiros: [], // preenchido sob demanda via fetchGoalScorers (jogos ao vivo/recentes)
  };
}
