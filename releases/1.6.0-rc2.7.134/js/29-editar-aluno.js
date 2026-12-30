/* Editar aluno (secretaria/gestão/admin). Nesta rodada a tela só mostra a
   prévia (antes/depois) do que seria alterado; "Salvar" fica pronto no
   backend (handlers/editar-aluno.js) mas não é exposto aqui até o Lucas
   revisar. */
const MOTIVOS_INATIVO_V1 = [['transferido', 'Transferido'], ['reprovado', 'Reprovado'], ['concluiu_9_ano', 'Concluiu o 9º ano'], ['outro', 'Outro']];

async function editarAlunoApiV1(acao, data = {}) {
  return staffApiV167('/api/operacoes?modulo=editar-aluno', { acao, ...data });
}

function editarAlunoFormHtmlV1(a) {
  const inativo = a.situacao === 'inativo';
  return `
    <div class="v160-editor-grid"><div class="fg"><label>Situação</label><select id="v1EaSituacao" class="fi" onchange="document.getElementById('v1EaMotivoWrap').style.display=this.value==='inativo'?'':'none'"><option value="ativo" ${!inativo ? 'selected' : ''}>Ativo</option><option value="inativo" ${inativo ? 'selected' : ''}>Inativo</option></select></div><div class="fg" id="v1EaMotivoWrap" style="display:${inativo ? '' : 'none'}"><label>Motivo</label><select id="v1EaMotivo" class="fi">${MOTIVOS_INATIVO_V1.map(([v, l]) => `<option value="${v}" ${a.motivoSituacao === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>
    <div class="fg"><label>Detalhe do motivo (se "Outro")</label><input id="v1EaMotivoDetalhe" class="fi" value="${esc(a.motivoSituacaoDetalhe || '')}"></div>
    <div class="v160-editor-grid"><div class="fg"><label>Turma</label><input id="v1EaTurma" class="fi" list="v1EaTurmaList" value="${esc(a.turma || '')}"><datalist id="v1EaTurmaList">${(typeof turmaNomesDistintosV1 === 'function' ? turmaNomesDistintosV1() : []).map(t => `<option value="${esc(t)}">`).join('')}</datalist></div><div class="fg"><label>Ano letivo</label><input id="v1EaAnoLetivo" class="fi" type="number" value="${a.anoLetivo ?? ''}"></div></div>
    <div class="v160-editor-grid"><div class="fg"><label>Turno</label><input id="v1EaTurno" class="fi" value="${esc(a.turno || '')}"></div><div class="fg"><label>Recreio</label><input id="v1EaRecreio" class="fi" value="${esc(a.recreio || '')}"></div></div>
    <div class="fg"><label>Ordem na turma</label><input id="v1EaOrdemTurma" class="fi" type="number" value="${a.ordemTurma ?? ''}"></div>
    <div id="v1EaDiff" style="margin-top:12px"></div>
    <div class="alert" style="margin-top:12px">Esta tela só mostra a prévia do antes/depois. Salvar de verdade ainda não está liberado aqui — aguardando revisão.</div>
    <button class="btn btn-primary" style="width:100%;margin-top:4px" onclick="previsualizarEdicaoAlunoV1('${a.id}')">Ver prévia (antes/depois)</button>
  `;
}

function editarAlunoPatchFromFormV1() {
  const situacao = $('#v1EaSituacao').value;
  return {
    situacao,
    motivoSituacao: situacao === 'inativo' ? $('#v1EaMotivo').value : null,
    motivoSituacaoDetalhe: $('#v1EaMotivoDetalhe').value.trim(),
    turma: $('#v1EaTurma').value.trim(),
    anoLetivo: $('#v1EaAnoLetivo').value.trim(),
    turno: $('#v1EaTurno').value.trim(),
    recreio: $('#v1EaRecreio').value.trim(),
    ordemTurma: $('#v1EaOrdemTurma').value.trim()
  };
}

window.openEditarAlunoV1 = function (id) {
  const a = state.students.find(x => x.id === id);
  if (!a) return appMessage('Aluno não encontrado.');
  openModal(`Editar cadastro — ${a.nome}`, editarAlunoFormHtmlV1(a));
};

window.previsualizarEdicaoAlunoV1 = async function (id) {
  const host = $('#v1EaDiff'); if (host) host.innerHTML = '<div class="v151-inline-loader">Calculando prévia...</div>';
  try {
    const patch = editarAlunoPatchFromFormV1();
    const d = await editarAlunoApiV1('previsualizar', { alunoId: id, patch });
    if (!host) return;
    if (d.semMudanca) { host.innerHTML = '<div class="empty-soft">Nenhuma mudança em relação ao cadastro atual.</div>'; return; }
    host.innerHTML = `<div class="card-title" style="margin:8px 0">Prévia — ${d.mudancas.length} campo(s) mudariam</div><div class="table-wrap"><table><thead><tr><th>Campo</th><th>Antes</th><th>Depois</th></tr></thead><tbody>${d.mudancas.map(m => `<tr><td>${esc(m.campo)}</td><td>${esc(m.de ?? '-')}</td><td><strong>${esc(m.para ?? '-')}</strong></td></tr>`).join('')}</tbody></table></div>`;
  } catch (e) { if (host) host.innerHTML = `<div class="alert danger">${esc(e.message)}</div>`; }
};
