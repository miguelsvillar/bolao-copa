export function formatData(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export function formatHora(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function statusLabel(status) {
  return {
    agendado: 'AGENDADO',
    ao_vivo: 'AO VIVO',
    finalizado: 'FINALIZADO',
  }[status] || status?.toUpperCase();
}

export function palpiteBloqueado(match) {
  const bloqueio = match?.bloqueioPalpite?.toMillis?.();
  if (!bloqueio) return match?.status !== 'agendado';
  return Date.now() >= bloqueio;
}

export function resultadoReal(match) {
  if (match.status !== 'finalizado') return null;
  if (match.placarCasa > match.placarFora) return 'casa';
  if (match.placarCasa < match.placarFora) return 'fora';
  return 'empate';
}
