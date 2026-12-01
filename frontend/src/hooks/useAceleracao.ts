import { useCallback, useEffect, useState } from 'react'
import { aceleracaoApi } from '../services/aceleracao'
import type { useSessaoFoco } from './useSessaoFoco'

type Sessao = ReturnType<typeof useSessaoFoco>

interface Aceleracao {
  /** Quanto o timer mostrava no instante em que a sessão foi acelerada. */
  restanteMs: number
  /** Quanto falta de verdade, segundo o servidor. */
  tempoRealMs: number
  fimEm: number
}

/**
 * Envolve a sessão de foco com a aceleração do admin, sem mudar as regras dela.
 *
 * O servidor adianta a sessão para terminar em poucos segundos; aqui, o timer e o
 * neurônio percorrem nesse tempo tudo o que faltava. Cada milissegundo real vale
 * `restanteMs / tempoRealMs` na tela. Sem aceleração, devolve a sessão como veio.
 */
export function useAceleracao(sessao: Sessao) {
  const [aceleracao, setAceleracao] = useState<Aceleracao | null>(null)
  const [agora, setAgora] = useState(0)
  const { fase, sincronizar } = sessao
  const restanteNoClique = sessao.restanteMs

  const acelerar = useCallback(async () => {
    const clique = Date.now()
    const resposta = await aceleracaoApi.acelerar()
    const instante = Date.now()
    const tempoRealMs = resposta.restante_segundos * 1000
    // A sessão pode ter sido podada (saída da tela) enquanto o servidor respondia.
    if (!sincronizar(resposta) || tempoRealMs <= 0) return
    setAgora(instante)
    setAceleracao({
      restanteMs: restanteNoClique - (instante - clique),
      tempoRealMs,
      fimEm: instante + tempoRealMs,
    })
  }, [sincronizar, restanteNoClique])

  // A próxima sessão começa no ritmo normal.
  if (aceleracao !== null && fase === 'configurando') setAceleracao(null)

  // O timer da sessão se atualiza a cada 250 ms: acelerado, daria saltos. Aqui ele segue
  // os quadros do navegador.
  const animando = aceleracao !== null && fase === 'em_andamento'
  useEffect(() => {
    if (!animando) return
    let quadro = 0
    const desenhar = () => {
      setAgora(Date.now())
      quadro = requestAnimationFrame(desenhar)
    }
    quadro = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(quadro)
  }, [animando])

  // Ao concluir, a sessão já mostra o timer zerado e o neurônio completo.
  if (aceleracao === null || fase === 'concluindo' || fase === 'concluida') {
    return { sessao, acelerar }
  }

  // O mais recente entre o quadro e o timer da sessão (o navegador pode segurar os quadros).
  const realMs = Math.min(aceleracao.fimEm - agora, sessao.restanteMs)
  const falta = Math.min(1, Math.max(0, realMs / aceleracao.tempoRealMs))
  const restanteMs = aceleracao.restanteMs * falta
  // `decorridoMs` continua o do servidor: é o que decide se uma poda fica no histórico.
  const progresso = 1 - restanteMs / (sessao.duracaoMin * 60_000)
  return { sessao: { ...sessao, restanteMs, progresso }, acelerar }
}
