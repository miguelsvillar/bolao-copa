// Lógica de cálculo de pontuação por partida e por torneio.

export function resultadoReal(match) {
  if (match.placarCasa == null || match.placarFora == null) return null;
  if (match.placarCasa > match.placarFora) return 'casa';
  if (match.placarCasa < match.placarFora) return 'fora';
  return 'empate';
}

// Pontos de um palpite de jogo dado o resultado oficial e as regras do grupo.
export function pontosPalpiteJogo(palpite, match, regras) {
  if (match.status !== 'finalizado') return 0;
  let pontos = 0;
  const real = resultadoReal(match);

  // acertar vencedor / empate
  if (palpite.resultado && palpite.resultado === real) {
    pontos += regras.acertarVencedor || 0;
  }
  // acertar placar exato (se o usuário informou placar)
  if (
    palpite.placarCasa != null && palpite.placarFora != null &&
    palpite.placarCasa === match.placarCasa &&
    palpite.placarFora === match.placarFora
  ) {
    pontos += regras.acertarPlacar || 0;
  }
  // acertar jogador que marcou
  if (palpite.artilheiroId && (match.artilheiros || []).includes(String(palpite.artilheiroId))) {
    pontos += regras.acertarArtilheiroJogo || 0;
  }
  return pontos;
}

// Pontos do palpite geral (campeão/vice/terceiro/artilheiro).
export function pontosPalpiteGeral(tp, finais, regras) {
  // finais = { campeao, vice, terceiro, artilheiroCopa } (oficiais)
  let pontos = 0;
  if (finais.campeao && tp.campeao === finais.campeao) pontos += regras.acertarCampeao || 0;
  if (finais.vice && tp.vice === finais.vice) pontos += regras.acertarVice || 0;
  if (finais.terceiro && tp.terceiro === finais.terceiro) pontos += regras.acertarTerceiro || 0;
  if (finais.artilheiroCopa && tp.artilheiroCopa === finais.artilheiroCopa) {
    pontos += regras.acertarArtilheiroCopa || 0;
  }
  return pontos;
}
