<<<<<<< HEAD
# 🏆 Bolão da Copa

App mobile-first para gerenciar bolões da Copa do Mundo.
**React + Vite + Firebase** (Auth, Firestore, Hosting, Cloud Functions).

## Estrutura

```
bolao-copa/
├─ src/
│  ├─ services/        firebase.js, authService, groupService, matchService,
│  │                   predictionService, rankingService
│  ├─ contexts/        AuthContext (auth + perfil em tempo real)
│  ├─ hooks/           useApp (ranking, matches, palpites, pendentes — realtime)
│  ├─ components/      AppLayout, BottomNav, UI (MatchCard, RankingList…)
│  ├─ pages/           Welcome, Auth, Groups, Home, PalpiteGeral,
│  │                   Palpitometro, Jogos, Perfil
│  ├─ utils/           helpers (datas, bloqueio, resultado)
│  └─ styles/          global.css (mobile-first, menu inferior)
├─ functions/          Cloud Functions + integração API + scoring + seed
├─ firestore.rules     regras de segurança
├─ firestore.indexes.json
├─ firebase.json
└─ FIRESTORE_MODEL.md  modelagem completa das coleções
```

## Coleções Firestore
`users · groups · groupMembers · matches · predictions · tournamentPredictions · rankings · scorers · standings · config`
Detalhes em **FIRESTORE_MODEL.md**.

## Setup

1. **Criar projeto Firebase** e ativar Authentication (E-mail/Senha), Firestore e Functions.
2. **Frontend**
   ```bash
   npm install
   cp .env.example .env   # preencha com as chaves do Firebase
   npm run dev
   ```
3. **Cloud Functions**
   ```bash
   cd functions && npm install
   firebase functions:config:set football.key="SUA_CHAVE"   # ou env FOOTBALL_API_KEY
   ```
4. **Deploy**
   ```bash
   npm run build
   firebase deploy --only hosting,firestore:rules,firestore:indexes,functions
   ```
5. **(Opcional) dados de teste**
   ```bash
   cd functions && FIRESTORE_EMULATOR_HOST=localhost:8080 node seed.js
   ```

## Como funciona

- **Criar/Entrar em grupo**: tela inicial → login/cadastro → cria grupo (vira admin, código único gerado) ou entra via código.
- **Home**: ranking em tempo real (`onSnapshot` em `groupMembers`), próximos jogos, últimos resultados, palpites pendentes.
- **Palpite Geral**: 1º/2º de cada grupo, campeão/vice/terceiro, artilheiro. Bloqueia automaticamente no início da Copa (`config/tournament.dataInicio`).
- **Palpitômetro**: palpite por jogo (vencedor/empate + jogador). Bloqueia às **23:59 do dia anterior** (campo `bloqueioPalpite`, validado também nas regras de segurança).
- **Jogos**: lista todas as partidas; quando finalizado mostra placar e os pontos que você ganhou.
- **Pontuação**: regras configuráveis pelo admin (Perfil). Calculadas no servidor.

## Cloud Functions
- `syncInteligente` (a cada 15 min) — sincronização automática que respeita o limite de 100 req/dia da API-Football. Ela decide o que buscar conforme o momento:
  - **Janela ativa** (jogo ao vivo ou começando em ≤3h): atualiza placares a cada 15 min, busca quem marcou em cada jogo ao vivo, e atualiza artilharia/classificação a cada ~30 min.
  - **Fora da janela**: atualiza calendário só 1x/hora e artilharia/classificação a cada ~3h.
  - Um contador diário (`config/apiOrcamento`) impede ultrapassar ~90 req/dia.
- `syncNow` (callable) — sincroniza tudo sob demanda. Use 1x após o deploy para popular a base.
- `onMatchWritten` — recalcula pontos dos palpites quando um jogo finaliza, atualiza `groupMembers` e `rankings`.
- `recalcGeral` (a cada 60 min) — recalcula o palpite geral com base em `config/finais`.

### API de dados: API-Football
1. Crie conta grátis em https://www.api-football.com/ (plano free: 100 req/dia).
2. Pegue a API key no dashboard.
3. `firebase functions:config:set apifootball.key="SUA_CHAVE"` (ou env `API_FOOTBALL_KEY`).
4. Copa do Mundo já disponível em `league=1, season=2026` (ajustável em `functions/footballApi.js`).

### Dados que você adiciona manualmente
A API NÃO fornece estes; crie no Firestore:
- `config/tournament` → `{ dataInicio, nome, temporada }` — data que trava o palpite geral.
- `config/finais` → `{ campeao, vice, terceiro, artilheiroCopa }` — resultados finais (preencha ao fim da Copa) para `recalcGeral` pontuar.

## Segurança
As regras impedem que o usuário grave a própria pontuação, force entrada em grupo cheio, ou palpite após o bloqueio. Toda escrita de pontos/resultados ocorre via Admin SDK nas Functions.
=======
# bolao-copa
>>>>>>> 4956fa120d68f1cde6342052c3171e2c854edb11
