/* Virada de turmas 2026 -> 2027 (admin apenas).
   Esta tela só monta a prévia e chama a API; quem decide o que grava é o
   handler no servidor (server/handler-virada-turmas.js), nunca o cliente.
   Nesta rodada a execução (gravação real) não é exposta aqui — só a prévia,
   para o Lucas conferir antes de autorizar o próximo passo. */
const BASE_RENDER_CONFIG_V1T = window.renderConfig;

async function viradaTurmasApiV1(acao, data = {}) {
  return staffApiV167('/api/familias?modulo=virada-turmas', { acao, ...data });
}

function viradaResumoCardsV1(r) {
  const items = [
    ['Promovidos uma série', r.promovidos, 'b-blue'],
    ['Concluíram o 9º ano (ficam inativos, mas vendáveis)', r.concluintes9ano, 'b-yellow'],
    ['Já em 2027 — normalizados', r.normalizados2027, 'b-green'],
    ['Já em 2027 — sem mudança', r.semMudanca2027, ''],
    ['Inativos 2026 (sem alteração)', r.inativosSemAlteracao, ''],
    ['Duplicatas (só listadas)', r.duplicatas, r.duplicatas ? 'b-yellow' : ''],
    ['Não reconhecidos — bloqueiam a execução', r.naoReconhecidos, r.naoReconhecidos ? 'b-red' : '']
  ];
  return `<div class="grid g4">${items.map(([label, n, cls]) => `<div class="kpi"><div class="kpi-label">${esc(label)}</div><div class="kpi-value"><span class="badge ${cls}">${n}</span></div></div>`).join('')}</div>`;
}

const VIRADA_ORDEM_TURMAS_V1 = ['Infantil 3', 'Infantil 4', 'Infantil 5', '1º ano', '2º ano', '3º ano', '4º ano', '5º ano', '6º ano', '7º ano', '8º ano', '9º ano'];
function viradaTurmaTableV1(porTurma = {}) {
  const total = VIRADA_ORDEM_TURMAS_V1.reduce((s, t) => s + Number(porTurma[t] || 0), 0);
  return `<div class="table-wrap"><table><thead><tr><th>Turma 2027</th><th style="text-align:right">Alunos</th></tr></thead><tbody>${VIRADA_ORDEM_TURMAS_V1.map(t => `<tr><td>${esc(t)}</td><td style="text-align:right">${Number(porTurma[t] || 0)}</td></tr>`).join('')}<tr><td><strong>Total</strong></td><td style="text-align:right"><strong>${total}</strong></td></tr></tbody></table></div>`;
}

function viradaStudentLineV1(a, kind) {
  if (kind === 'promovidos') return `${esc(a.de.turma)} → ${esc(a.para.turma)}`;
  if (kind === 'concluintes') return 'fica 2026 · inativo · concluiu o 9º ano';
  if (kind === 'normalizados') return `${esc(a.de.turma || '-')} (${esc(a.de.turno || '-')}/${esc(a.de.recreio || '-')}/${a.de.ordemTurma ?? '-'}) → ${esc(a.para.turma)} (${esc(a.para.turno)}/${esc(a.para.recreio)}/${a.para.ordemTurma})`;
  if (kind === 'duplicatas') return `matrícula ${esc(a.matricula)} duplicada — não será alterada`;
  if (kind === 'naoReconhecidos') return `turma "${esc(a.turma || '-')}" não reconhecida (${esc(a.motivo || '')})`;
  return esc(a.turma || '-');
}
function viradaStudentListV1(title, rows, kind) {
  if (!rows || !rows.length) return '';
  return `<details class="v167-reset-list" style="margin-top:10px"><summary style="cursor:pointer;padding:8px 0"><strong>${esc(title)}</strong> <span class="muted">(${rows.length})</span></summary><div class="table-wrap"><table><thead><tr><th>Aluno</th><th>Matrícula</th><th>Mudança</th></tr></thead><tbody>${rows.map(a => `<tr><td>${esc(a.nome || '-')}</td><td>${esc(a.matricula || '-')}</td><td>${viradaStudentLineV1(a, kind)}</td></tr>`).join('')}</tbody></table></div></details>`;
}

window.previewViradaTurmasV1 = async function () {
  try {
    const d = await viradaTurmasApiV1('preview');
    state.viradaTurmasPreviewV1 = d;
    openModal('Virada de turmas 2026 → 2027 — prévia', `
      <div class="alert warn"><strong>Isto é só uma prévia. Nada foi gravado.</strong><br>Confira aluno a aluno e por turma. A execução real (com backup e desfazer) só acontece depois que o Lucas conferir e autorizar.</div>
      ${d.resumo.naoReconhecidos ? `<div class="alert danger"><strong>${d.resumo.naoReconhecidos} aluno(s) com turma não reconhecida.</strong> A execução ficará bloqueada até corrigir esses cadastros.</div>` : ''}
      ${viradaResumoCardsV1(d.resumo)}
      <div class="card-title" style="margin:16px 0 8px">Total por turma em 2027 (esperado: 208)</div>
      ${viradaTurmaTableV1(d.porTurma2027)}
      <div class="card-title" style="margin:16px 0 8px">Detalhe por aluno</div>
      ${viradaStudentListV1('Promovidos uma série', d.promovidos, 'promovidos')}
      ${viradaStudentListV1('Concluíram o 9º ano (ficam inativos, mas vendáveis)', d.concluintes9ano, 'concluintes')}
      ${viradaStudentListV1('Já em 2027 — normalizados (turno/recreio/ordem corrigidos)', d.normalizados2027, 'normalizados')}
      ${viradaStudentListV1('Já em 2027 — sem mudança necessária', d.semMudanca2027, 'outro')}
      ${viradaStudentListV1('Inativos 2026 (sem alteração)', d.inativosSemAlteracao, 'outro')}
      ${viradaStudentListV1('Duplicatas (só listadas, não alteradas)', d.duplicatas, 'duplicatas')}
      ${viradaStudentListV1('Não reconhecidos (bloqueiam a execução)', d.naoReconhecidos, 'naoReconhecidos')}
    `);
  } catch (e) { appMessage(e.message) }
};

window.renderConfig = renderConfig = async function () {
  await Promise.resolve(BASE_RENDER_CONFIG_V1T());
  if (!state.user || state.user.perfil !== 'admin') return;
  const root = $('#mainContent'); if (!root) return;
  root.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:16px"><div class="card-head"><div><div class="card-title">Virada de turmas 2026 → 2027</div><div class="muted">Admin apenas. Promove os ativos de 2026 uma série, marca o 9º ano como inativo (mas vendável/visível) e normaliza os já cadastrados em 2027.</div></div></div><div class="card-body"><button class="btn btn-orange" onclick="previewViradaTurmasV1()">Ver prévia da virada de turmas</button></div></div>`);
};
