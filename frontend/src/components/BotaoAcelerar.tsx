import { useEffect, useState } from 'react'
import { aceleracaoApi } from '../services/aceleracao'

interface BotaoAcelerarProps {
  onAcelerar: () => Promise<void>
  disabled?: boolean
}

type Situacao = 'parado' | 'pedindo' | 'acelerado' | 'erro'

/** Botão que termina a sessão em poucos segundos. Só aparece para o admin. */
export function BotaoAcelerar({ onAcelerar, disabled = false }: BotaoAcelerarProps) {
  const [disponivel, setDisponivel] = useState(false)
  const [situacao, setSituacao] = useState<Situacao>('parado')

  useEffect(() => {
    let ativo = true
    aceleracaoApi
      .disponivel()
      .then((resposta) => {
        if (ativo) setDisponivel(resposta.disponivel === true)
      })
      .catch(() => {
        // Sem resposta, o botão só não aparece.
      })
    return () => {
      ativo = false
    }
  }, [])

  if (!disponivel || situacao === 'acelerado') return null

  async function acelerar() {
    setSituacao('pedindo')
    try {
      await onAcelerar()
      setSituacao('acelerado')
    } catch {
      setSituacao('erro')
    }
  }

  return (
    <>
      <button
        type="button"
        className="botao secundario"
        onClick={acelerar}
        disabled={disabled || situacao === 'pedindo'}
      >
        {situacao === 'pedindo' ? 'Acelerando…' : 'Acelerar sessão'}
      </button>
      {situacao === 'erro' && (
        <p className="texto-perigo centro" role="alert">
          Não foi possível acelerar a sessão. Tente de novo.
        </p>
      )}
    </>
  )
}
