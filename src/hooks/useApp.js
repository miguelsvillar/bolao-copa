import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { subscribeRanking } from '../services/rankingService';
import {
  subscribeMatches, subscribeProximosJogos, subscribeUltimosResultados,
} from '../services/matchService';
import { subscribePalpitesUsuario, contarPalpitesPendentes } from '../services/predictionService';
import { getGrupo } from '../services/groupService';

export function useGrupoAtual() {
  const { perfil } = useAuth();
  const [grupo, setGrupo] = useState(null);
  useEffect(() => {
    if (!perfil?.grupoAtual) { setGrupo(null); return; }
    getGrupo(perfil.grupoAtual).then(setGrupo);
  }, [perfil?.grupoAtual]);
  return grupo;
}

export function useRanking(groupId) {
  const [ranking, setRanking] = useState([]);
  useEffect(() => {
    if (!groupId) return;
    return subscribeRanking(groupId, setRanking);
  }, [groupId]);
  return ranking;
}

export function useMatches() {
  const [matches, setMatches] = useState([]);
  useEffect(() => subscribeMatches(setMatches), []);
  return matches;
}

export function useHomeData() {
  const [proximos, setProximos] = useState([]);
  const [ultimos, setUltimos] = useState([]);
  useEffect(() => {
    const u1 = subscribeProximosJogos(setProximos);
    const u2 = subscribeUltimosResultados(setUltimos);
    return () => { u1(); u2(); };
  }, []);
  return { proximos, ultimos };
}

export function usePalpitesUsuario(groupId) {
  const { user } = useAuth();
  const [palpites, setPalpites] = useState({});
  useEffect(() => {
    if (!groupId || !user) return;
    return subscribePalpitesUsuario(groupId, user.uid, setPalpites);
  }, [groupId, user?.uid]);
  return palpites;
}

export function usePendentes(groupId) {
  const { user } = useAuth();
  const [pendentes, setPendentes] = useState(0);
  useEffect(() => {
    if (!groupId || !user) return;
    contarPalpitesPendentes(groupId, user.uid).then(setPendentes);
  }, [groupId, user?.uid]);
  return pendentes;
}
