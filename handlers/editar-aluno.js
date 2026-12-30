/* Editar aluno (secretaria, gestão, admin): situação (ativo/inativo + motivo),
   turma/ano letivo, turno/recreio/ordem. "previsualizar" só lê e devolve o
   diff antes/depois; "salvar" grava com auditoria. Nesta rodada a tela só
   expõe a prévia — "salvar" fica pronto no código, mas não deve ser chamado
   até o Lucas revisar. */
const { initFirebase, json, parseBody, nowIso, audit } = require('../server/_utils');
const { verifyStaff } = require('../server/_family-utils');

const MOTIVOS_INATIVO = ['transferido', 'reprovado', 'concluiu_9_ano', 'outro'];
const EDITABLE_FIELDS = ['situacao', 'motivoSituacao', 'motivoSituacaoDetalhe', 'turma', 'turmaId', 'anoLetivo', 'turno', 'recreio', 'ordemTurma'];

function slug(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
}

function sanitizePatch(body) {
  const out = {};
  if ('situacao' in body) {
    const s = String(body.situacao || '').trim();
    if (!['ativo', 'inativo'].includes(s)) throw Object.assign(new Error('Situação deve ser "ativo" ou "inativo".'), { status: 400 });
    out.situacao = s;
  }
  if ('motivoSituacao' in body) {
    const m = String(body.motivoSituacao || '').trim();
    if (m && !MOTIVOS_INATIVO.includes(m)) throw Object.assign(new Error(`Motivo inválido. Use um de: ${MOTIVOS_INATIVO.join(', ')}.`), { status: 400 });
    out.motivoSituacao = m || null;
  }
  if ('motivoSituacaoDetalhe' in body) out.motivoSituacaoDetalhe = String(body.motivoSituacaoDetalhe || '').trim() || null;
  if ('turma' in body) {
    const t = String(body.turma || '').trim();
    out.turma = t || null;
    out.turmaId = t ? slug(t) : null;
  }
  if ('anoLetivo' in body) out.anoLetivo = body.anoLetivo != null && body.anoLetivo !== '' ? Number(body.anoLetivo) : null;
  if ('turno' in body) out.turno = String(body.turno || '').trim() || null;
  if ('recreio' in body) out.recreio = String(body.recreio || '').trim() || null;
  if ('ordemTurma' in body) out.ordemTurma = body.ordemTurma != null && body.ordemTurma !== '' ? Number(body.ordemTurma) : null;
  if (out.situacao === 'inativo' && !out.motivoSituacao && !('motivoSituacao' in body)) {
    throw Object.assign(new Error('Informe o motivo da inatividade.'), { status: 400 });
  }
  return out;
}

async function previsualizar(db, alunoId, body) {
  const ref = db.collection('alunos').doc(alunoId);
  const snap = await ref.get();
  if (!snap.exists) throw Object.assign(new Error('Aluno não encontrado.'), { status: 404 });
  const antes = { id: snap.id, ...snap.data() };
  const patch = sanitizePatch(body);
  const depois = { ...antes, ...patch };
  const mudancas = EDITABLE_FIELDS
    .filter(f => (antes[f] ?? null) !== (depois[f] ?? null))
    .map(f => ({ campo: f, de: antes[f] ?? null, para: depois[f] ?? null }));
  return { aluno: { id: antes.id, nome: antes.nome, matricula: antes.matricula }, antes, depois, mudancas, semMudanca: mudancas.length === 0 };
}

async function salvar(db, staff, alunoId, body) {
  const ref = db.collection('alunos').doc(alunoId);
  const snap = await ref.get();
  if (!snap.exists) throw Object.assign(new Error('Aluno não encontrado.'), { status: 404 });
  const antes = { id: snap.id, ...snap.data() };
  const patch = sanitizePatch(body);
  const now = nowIso();
  const mudancas = EDITABLE_FIELDS
    .filter(f => (antes[f] ?? null) !== (patch[f] ?? antes[f] ?? null))
    .map(f => ({ campo: f, de: antes[f] ?? null, para: f in patch ? (patch[f] ?? null) : (antes[f] ?? null) }));
  if (!mudancas.length) return { aluno: antes, mudancas: [], semMudanca: true };

  await ref.set({ ...patch, atualizadoEm: now, editadoPorId: staff.id, editadoPorNome: staff.nome }, { merge: true });

  await audit(db, 'aluno_editado_manualmente', {
    alunoId, alunoNome: antes.nome, usuarioId: staff.id, usuarioNome: staff.nome, usuarioPerfil: staff.perfil,
    antes: Object.fromEntries(mudancas.map(m => [m.campo, m.de])),
    depois: Object.fromEntries(mudancas.map(m => [m.campo, m.para])),
    descricaoHumana: `${staff.nome} editou o cadastro de ${antes.nome}: ${mudancas.map(m => `${m.campo} de "${m.de ?? '-'}" para "${m.para ?? '-'}"`).join('; ')}.`
  });

  const depois = await ref.get();
  return { aluno: { id: depois.id, ...depois.data() }, mudancas, semMudanca: false };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Método não permitido.' });
  try {
    const db = initFirebase();
    const staff = await verifyStaff(db, req, ['admin', 'gestao', 'secretaria']);
    const b = parseBody(req);
    const acao = String(b.acao || '').toLowerCase();
    const alunoId = String(b.alunoId || '').trim();
    if (!alunoId) return json(res, 400, { ok: false, error: 'Informe o aluno.' });

    if (acao === 'previsualizar') return json(res, 200, { ok: true, ...(await previsualizar(db, alunoId, b.patch || {})) });
    if (acao === 'salvar') return json(res, 200, { ok: true, ...(await salvar(db, staff, alunoId, b.patch || {})) });
    return json(res, 400, { ok: false, error: 'Ação inválida.' });
  } catch (e) {
    console.error('editar-aluno', e);
    return json(res, e.status || 500, { ok: false, error: e.message || 'Não foi possível concluir a operação.' });
  }
};

module.exports.__test = { sanitizePatch, MOTIVOS_INATIVO, EDITABLE_FIELDS };
