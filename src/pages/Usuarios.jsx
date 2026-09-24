import { useState } from 'react'
import { usuarios as usuariosIniciais } from '../data/dados'
import { useUi } from '../context/UiContext'
import Icon from '../components/Icon'

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState(usuariosIniciais)
  const ui = useUi()

  const alternar = (nome) => {
    setUsuarios((lista) =>
      lista.map((u) => (u.nome === nome ? { ...u, status: u.status === 'Ativo' ? 'Inativo' : 'Ativo' } : u))
    )
  }

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-3.5 flex justify-end gap-2.5">
        <button
          onClick={() => ui.openForm('usuario')}
          title="Novo usuário"
          aria-label="Novo usuário"
          className="flex h-[34px] w-[34px] items-center justify-center rounded-full border-[1.5px] border-[var(--color-accent)] text-lg font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
        >
          +
        </button>
        <button
          onClick={() => ui.showToast('Fazendo download da relação de usuários')}
          title="Exportar relação de usuários"
          aria-label="Exportar relação de usuários"
          className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)]"
        >
          <Icon name="download" size={17} />
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
        <div className="grid grid-cols-[1.4fr_1.8fr_112px_130px] border-b border-[var(--color-border)] bg-[var(--color-app-bg)] font-semibold">
          <div className="px-3.5 py-3">Nome</div>
          <div className="px-3.5 py-3">E-mail</div>
          <div className="px-3.5 py-3">Status</div>
          <div className="px-3.5 py-3" />
        </div>
        {usuarios.length === 0 ? (
          <div className="px-3.5 py-6 text-sm text-[var(--color-muted-4)]">
            Nenhum usuário cadastrado ainda.
          </div>
        ) : (
          usuarios.map((u, i) => (
            <div
              key={u.nome}
              className="grid grid-cols-[1.4fr_1.8fr_112px_130px] items-center border-b border-[var(--color-border-faint)]"
              style={{ background: i % 2 === 1 ? 'var(--color-app-bg)' : '#fff' }}
            >
              <div className="px-3.5 py-2.5">{u.nome}</div>
              <div className="px-3.5 py-2.5 text-[var(--color-muted-1)]">{u.email}</div>
              <div className="px-3.5 py-2.5">
                <span
                  className="inline-block min-w-[66px] rounded-full px-2.5 py-0.5 text-center text-xs font-semibold"
                  style={{
                    background: u.status === 'Ativo' ? '#e9f3ed' : 'var(--color-app-bg)',
                    color: u.status === 'Ativo' ? 'var(--color-ok)' : 'var(--color-muted-3)',
                  }}
                >
                  {u.status}
                </span>
              </div>
              <div className="flex gap-2.5 px-3.5 py-2.5 text-[var(--color-muted-3)]">
                <button
                  onClick={() => ui.openForm('usuario', { nome: u.nome, email: u.email })}
                  title="Editar"
                  aria-label={`Editar ${u.nome}`}
                  className="text-[var(--color-accent)]"
                >
                  ✎
                </button>
                <button
                  onClick={() => alternar(u.nome)}
                  title={u.status === 'Ativo' ? 'Inativar' : 'Reativar'}
                  aria-label={`${u.status === 'Ativo' ? 'Inativar' : 'Reativar'} ${u.nome}`}
                  style={{ color: u.status === 'Ativo' ? 'var(--color-critical)' : 'var(--color-ok)' }}
                >
                  ⊘
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
