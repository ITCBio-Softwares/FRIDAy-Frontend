// Diálogos modais simples do app, os dois com role="alertdialog" (ver Modal.jsx):
//   - DialogoConfirmacao: pergunta com dois botões (confirmar/cancelar), para excluir, descartar alterações etc.
//   - DialogoAviso: informa com um botão só, para dizer que o servidor recusou uma ação e por quê.
import Modal from './Modal'
import { BotaoPerigo, BotaoPrimario, BotaoSecundario } from './Botoes'

// Confirmação em diálogo (no lugar do window.confirm): usada para excluir e para descartar alterações.
export function DialogoConfirmacao({
  titulo,
  mensagem,
  rotuloConfirmar = 'Confirmar',
  rotuloCancelar = 'Cancelar',
  perigo = false,
  ocupado = false,
  erro = '',
  aoConfirmar,
  aoCancelar,
}) {
  return (
    <Modal
      aoFechar={ocupado ? undefined : aoCancelar}
      role="alertdialog"
      ariaLabelledBy="titulo-confirmacao"
      ariaDescribedBy="mensagem-confirmacao"
      className="w-full max-w-md p-6"
    >
      <h2 id="titulo-confirmacao" className="mb-2 text-lg font-semibold">
        {titulo}
      </h2>
      <p id="mensagem-confirmacao" className="text-sm text-muted-2">
        {mensagem}
      </p>
      {erro && (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-critical">
          {erro}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <BotaoSecundario onClick={aoCancelar} disabled={ocupado}>
          {rotuloCancelar}
        </BotaoSecundario>
        {perigo ? (
          <BotaoPerigo onClick={aoConfirmar} disabled={ocupado}>
            {ocupado ? 'Aguarde…' : rotuloConfirmar}
          </BotaoPerigo>
        ) : (
          <BotaoPrimario onClick={aoConfirmar} disabled={ocupado}>
            {ocupado ? 'Aguarde…' : rotuloConfirmar}
          </BotaoPrimario>
        )}
      </div>
    </Modal>
  )
}

// Aviso em diálogo (alert) com um botão só: para dizer que o servidor recusou uma ação e por quê
// (ex.: "não é possível excluir o financiador: existem projetos vinculados"). Esc, clique fora ou o botão fecham.
export function DialogoAviso({ titulo, mensagem, rotuloFechar = 'Entendi', aoFechar }) {
  return (
    <Modal
      aoFechar={aoFechar}
      role="alertdialog"
      ariaLabelledBy="titulo-aviso"
      ariaDescribedBy="mensagem-aviso"
      className="w-full max-w-md p-6"
    >
      <h2 id="titulo-aviso" className="mb-2 flex items-center gap-2 text-lg font-semibold text-critical">
        <span aria-hidden="true">⚠</span>
        {titulo}
      </h2>
      <p id="mensagem-aviso" className="text-sm text-ink">
        {mensagem}
      </p>
      <div className="mt-6 flex justify-end">
        <BotaoPrimario onClick={aoFechar}>{rotuloFechar}</BotaoPrimario>
      </div>
    </Modal>
  )
}
