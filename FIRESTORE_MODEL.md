# Modelagem do Firestore — Bolão da Copa

Todas as datas são `Timestamp`. IDs entre `{}` são IDs de documento.

## users/{uid}
Perfil do usuário (espelha o Firebase Auth).
```
{
  uid: string,
  nome: string,
  email: string,
  grupoAtual: string | null,   // id do grupo ativo
  grupos: string[],            // ids de todos os grupos
  dataCriacao: Timestamp
}
```

## groups/{groupId}
```
{
  id: string,
  codigo: string,              // único, 6 chars, ex "BR2026"
  nome: string,
  adminId: string,             // uid do criador
  adminNome: string,
  qtdParticipantes: number,    // limite
  participantes: string[],     // uids (denormalizado p/ leitura rápida)
  premiacoes: [ { posicao: number, descricao: string } ],
  regrasPontuacao: {
    acertarVencedor: number,   // 3
    acertarPlacar: number,     // 10
    acertarArtilheiroJogo: number, // 5
    acertarCampeao: number,    // 20
    acertarVice: number,       // 15
    acertarTerceiro: number,   // 10
    acertarArtilheiroCopa: number  // 15
  },
  dataCriacao: Timestamp
}
```

## groupMembers/{groupId}_{uid}
Relação N:N usuário↔grupo + pontuação agregada (atualizada por Cloud Function).
```
{
  groupId: string,
  uid: string,
  nome: string,
  pontos: number,
  acertos: number,
  dataEntrada: Timestamp
}
```

## matches/{matchId}
Espelho da API oficial (preenchido por Cloud Function).
```
{
  id: string,
  fase: string,               // "grupos" | "16avos" | "oitavas" | ...
  grupo: string | null,       // "A".."L" na fase de grupos
  timeCasa: { id, nome, bandeira },
  timeFora: { id, nome, bandeira },
  data: Timestamp,
  status: string,             // "agendado" | "ao_vivo" | "finalizado"
  placarCasa: number | null,
  placarFora: number | null,
  artilheiros: string[],      // ids de jogadores que marcaram
  bloqueioPalpite: Timestamp  // 23:59 do dia anterior (calc pela Function)
}
```

## predictions/{groupId}_{uid}_{matchId}
Palpite por partida (palpitômetro).
```
{
  groupId, uid, matchId: string,
  resultado: "casa" | "fora" | "empate",
  placarCasa: number | null,  // opcional p/ acerto de placar
  placarFora: number | null,
  artilheiroId: string | null,
  pontosObtidos: number,      // calculado pela Function
  dataEnvio: Timestamp
}
```

## tournamentPredictions/{groupId}_{uid}
Palpite geral (só antes do início da Copa).
```
{
  groupId, uid: string,
  primeirosColocados: { [grupo]: timeId },  // {A: id, B: id, ...}
  segundosColocados:  { [grupo]: timeId },
  classificados16: string[],
  oitavas: string[],
  quartas: string[],
  semis: string[],
  final: string[],
  campeao: string,
  vice: string,
  terceiro: string,
  artilheiroCopa: string,     // playerId
  pontosObtidos: number,
  dataEnvio: Timestamp,
  bloqueado: boolean
}
```

## rankings/{groupId}
Ranking ordenado (atualizado por Function; também derivável de groupMembers).
```
{
  groupId: string,
  atualizadoEm: Timestamp,
  posicoes: [ { uid, nome, pontos, posicao } ]
}
```

## scorers/{playerId}
Artilharia oficial.
```
{ id, nome, timeId, timeNome, gols: number, atualizadoEm: Timestamp }
```

## standings/{groupLetter}   (A..L)
Classificação dos grupos da Copa.
```
{
  grupo: string,
  times: [ { timeId, nome, pontos, jogos, vitorias, empates, derrotas, saldoGols, posicao } ],
  atualizadoEm: Timestamp
}
```

## config/tournament
Documento único de configuração do torneio.
```
{ dataInicio: Timestamp, nome: string, temporada: string }
```
