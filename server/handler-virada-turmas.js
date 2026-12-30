/* Virada de turmas 2026 -> 2027 (admin).
   Promove os ativos de 2026 uma série, marca o 9º ano como inativo (mas
   vendável/visível em tudo) por ter concluído, e normaliza os que já
   nasceram em 2027. "preview" só lê. "executar" só grava depois que o
   Lucas conferir a prévia e digitar a confirmação — nesta rodada esta
   ação existe no código mas não deve ser chamada. */
const admin = require('firebase-admin');
const { initFirebase, json, parseBody, nowIso, audit } = require('./_utils');
const { verifyStaff } = require('./_family-utils');

const MARCO_ID = 'virada_turmas_2026_2027';
const CONFIRMACAO_EXECUTAR = 'CONFIRMAR VIRADA 2027';
const CONFIRMACAO_DESFAZER = 'DESFAZER VIRADA 2027';

/* Turno/recreio/ordemTurma tirados da coleção `turmas` do sistema (não dos
   12 cadastros novos de 2027, que estão com esses campos quebrados: sem
   grupo de recreio, ordemTurma 999 e turno em caixa alta/com acento). */
const GRADE_ORDER = [
  { turma: 'Infantil 3', ordemTurma: 3, turno: 'manha', recreio: 'manha_1' },
  { turma: 'Infantil 4', ordemTurma: 4, turno: 'manha', recreio: 'manha_1' },
  { turma: 'Infantil 5', ordemTurma: 5, turno: 'manha', recreio: 'manha_1' },
  { turma: '1º ano', ordemTurma: 11, turno: 'manha', recreio: 'manha_1' },
  { turma: '2º ano', ordemTurma: 12, turno: 'manha', recreio: 'manha_1' },
  { turma: '3º ano', ordemTurma: 13, turno: 'manha', recreio: 'manha_2' },
  { turma: '4º ano', ordemTurma: 14, turno: 'manha', recreio: 'manha_2' },
  { turma: '5º ano', ordemTurma: 15, turno: 'manha', recreio: 'manha_2' },
  { turma: '6º ano', ordemTurma: 16, turno: 'tarde', recreio: 'tarde' },
  { turma: '7º ano', ordemTurma: 17, turno: 'tarde', recreio: 'tarde' },
  { turma: '8º ano', ordemTurma: 18, turno: 'tarde', recreio: 'tarde' },
  { turma: '9º ano', ordemTurma: 19, turno: 'tarde', recreio: 'tarde' }
];

function slug(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
}
const WORD_NUM = { primeiro: 1, segundo: 2, terceiro: 3, quarto: 4, quinto: 5, sexto: 6, setimo: 7, oitavo: 8, nono: 9 };
function normalizeTurmaKey(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
}
/* Exige que o número venha junto de um marcador de ordinal (º/°/ª) ou da
   palavra "ano" (por extenso ou numeral), para não confundir turmas como
   "Berçário 2" ou "Maternal 1" (que não entram nesta progressão) com "2º ano". */
function matchGradeIndex(turmaRaw) {
  const key = normalizeTurmaKey(turmaRaw);
  let m = key.match(/\binf\w*\D*([345])\b/);
  if (m) return Number(m[1]) - 3;
  m = key.match(/\b([1-9])\s*[°ºª]\s*ano\b/);
  if (m) return 2 + Number(m[1]);
  m = key.match(/\b(primeiro|segundo|terceiro|quarto|quinto|sexto|setimo|oitavo|nono)\s+ano\b/);
  if (m) return 2 + WORD_NUM[m[1]];
  return -1;
}
function gradeAt(idx) {
  const g = GRADE_ORDER[idx];
  if (!g) return null;
  return { turma: g.turma, turmaId: slug(g.turma), ordemTurma: g.ordemTurma, turno: g.turno, recreio: g.recreio };
}
function pick(a) {
  return { id: a.id, nome: a.nome || null, matricula: a.matricula || null, turma: a.turma || null, turno: a.turno || null, anoLetivo: a.anoLetivo != null ? a.anoLetivo : null };
}

async function classify(db) {
  const snap = await db.collection('alunos').get();
  const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const byMatricula = new Map();
  for (const a of all) {
    const m = String(a.matricula || '').trim();
    if (!m) continue;
    if (!byMatricula.has(m)) byMatricula.set(m, []);
    byMatricula.get(m).push(a);
  }
  const duplicateIds = new Set();
  for (const group of byMatricula.values()) if (group.length > 1) for (const a of group) duplicateIds.add(a.id);

  const promovidos = [], concluintes9ano = [], normalizados2027 = [], inativosSemAlteracao = [], duplicatas = [], naoReconhecidos = [], semMudanca2027 = [];
  const porTurma2027 = {};
  const bump = turma => { porTurma2027[turma] = (porTurma2027[turma] || 0) + 1; };

  for (const a of all) {
    if (duplicateIds.has(a.id)) { duplicatas.push(pick(a)); continue; }
    if (a.ativo === false) { inativosSemAlteracao.push(pick(a)); continue; }

    const anoLetivo = a.anoLetivo != null ? Number(a.anoLetivo) : null;
    const ja2027 = anoLetivo === 2027 || anoLetivo == null;

    if (ja2027) {
      const idx = matchGradeIndex(a.turma);
      if (idx < 0) { naoReconhecidos.push({ ...pick(a), motivo: 'turma_nao_reconhecida' }); continue; }
      const alvo = gradeAt(idx);
      bump(alvo.turma);
      const de = { turma: a.turma || null, turmaId: a.turmaId || null, turno: a.turno || null, recreio: a.recreio || null, ordemTurma: a.ordemTurma != null ? a.ordemTurma : null, anoLetivo };
      const para = { ...alvo, anoLetivo: 2027 };
      const mudou = de.turma !== para.turma || de.turmaId !== para.turmaId || de.turno !== para.turno || de.recreio !== para.recreio || de.ordemTurma !== para.ordemTurma || de.anoLetivo !== para.anoLetivo;
      if (mudou) normalizados2027.push({ ...pick(a), de, para });
      else semMudanca2027.push(pick(a));
      continue;
    }

    if (anoLetivo !== 2026) { naoReconhecidos.push({ ...pick(a), motivo: 'ano_letivo_inesperado' }); continue; }

    const idx = matchGradeIndex(a.turma);
    if (idx < 0) { naoReconhecidos.push({ ...pick(a), motivo: 'turma_nao_reconhecida' }); continue; }

    if (idx === GRADE_ORDER.length - 1) {
      concluintes9ano.push(pick(a));
      continue;
    }

    const alvo = gradeAt(idx + 1);
    bump(alvo.turma);
    const de = { turma: a.turma || null, turmaId: a.turmaId || null, turno: a.turno || null, recreio: a.recreio || null, ordemTurma: a.ordemTurma != null ? a.ordemTurma : null, anoLetivo: 2026 };
    promovidos.push({ ...pick(a), de, para: { ...alvo, anoLetivo: 2027 } });
  }

  return { all, promovidos, concluintes9ano, normalizados2027, semMudanca2027, inativosSemAlteracao, duplicatas, naoReconhecidos, porTurma2027 };
}

async function status(db) {
  const marco = await db.collection('marcos_operacao').doc(MARCO_ID).get();
  const totalSnap = await db.collection('alunos').get();
  return { executada: Boolean(marco.exists && marco.data()?.status === 'concluido'), marco: marco.exists ? marco.data() : null, totalAlunosAtual: totalSnap.size };
}

async function preview(db) {
  const c = await classify(db);
  return {
    totalAlunos: c.all.length,
    resumo: {
      promovidos: c.promovidos.length,
      concluintes9ano: c.concluintes9ano.length,
      normalizados2027: c.normalizados2027.length,
      semMudanca2027: c.semMudanca2027.length,
      inativosSemAlteracao: c.inativosSemAlteracao.length,
      duplicatas: c.duplicatas.length,
      naoReconhecidos: c.naoReconhecidos.length
    },
    porTurma2027: c.porTurma2027,
    promovidos: c.promovidos,
    concluintes9ano: c.concluintes9ano,
    normalizados2027: c.normalizados2027,
    semMudanca2027: c.semMudanca2027,
    inativosSemAlteracao: c.inativosSemAlteracao,
    duplicatas: c.duplicatas,
    naoReconhecidos: c.naoReconhecidos
  };
}

async function commitChunks(db, ops, max = 420) {
  for (let i = 0; i < ops.length; i += max) {
    const batch = db.batch();
    for (const op of ops.slice(i, i + max)) {
      if (op.kind === 'set') batch.set(op.ref, op.data, op.options || { merge: true });
      else if (op.kind === 'delete') batch.delete(op.ref);
    }
    await batch.commit();
  }
}

/* Gravação em lote com backup e auditoria. Fica pronta no código, mas só deve
   ser chamada depois que o Lucas conferir a prévia e autorizar a execução. */
async function executar(db, staff) {
  const marcoRef = db.collection('marcos_operacao').doc(MARCO_ID);
  const marcoAtual = await marcoRef.get();
  if (marcoAtual.exists && marcoAtual.data()?.status === 'concluido') {
    throw Object.assign(new Error('A virada de turmas já foi executada. Desfaça antes de executar novamente.'), { status: 409 });
  }

  const c = await classify(db);
  if (c.naoReconhecidos.length) {
    throw Object.assign(new Error(`${c.naoReconhecidos.length} aluno(s) com turma não reconhecida. Corrija antes de executar.`), { status: 409, naoReconhecidos: c.naoReconhecidos });
  }

  const now = nowIso();
  const backupId = `virada_turmas_${Date.now()}`;
  const backupRoot = db.collection('backups_virada_turmas').doc(backupId);
  await backupRoot.set({ id: backupId, tipo: 'virada_turmas_2026_2027', criadoEm: now, criadoPorId: staff.id, criadoPorNome: staff.nome, status: 'em_andamento', totalAlunos: c.all.length });

  const backupOps = c.all.map(a => ({ kind: 'set', ref: backupRoot.collection('documentos').doc(Buffer.from(a.id).toString('base64url')), data: { alunoId: a.id, dados: a }, options: { merge: false } }));
  await commitChunks(db, backupOps, 380);

  const writeOps = [];
  for (const p of c.promovidos) {
    const ref = db.collection('alunos').doc(p.id);
    writeOps.push({ kind: 'set', ref, data: { turma: p.para.turma, turmaId: p.para.turmaId, ordemTurma: p.para.ordemTurma, turno: p.para.turno, recreio: p.para.recreio, anoLetivo: p.para.anoLetivo, historicoTurmas: admin.firestore.FieldValue.arrayUnion({ ...p.de, arquivadoEm: now }), atualizadoEm: now }, options: { merge: true } });
  }
  for (const p of c.concluintes9ano) {
    const ref = db.collection('alunos').doc(p.id);
    writeOps.push({ kind: 'set', ref, data: { situacao: 'inativo', motivoSituacao: 'concluiu_9_ano', situacaoDesde: now, situacaoAnoLetivo: 2026, atualizadoEm: now }, options: { merge: true } });
  }
  for (const p of c.normalizados2027) {
    const ref = db.collection('alunos').doc(p.id);
    writeOps.push({ kind: 'set', ref, data: { turma: p.para.turma, turmaId: p.para.turmaId, ordemTurma: p.para.ordemTurma, turno: p.para.turno, recreio: p.para.recreio, anoLetivo: p.para.anoLetivo, atualizadoEm: now }, options: { merge: true } });
  }
  await commitChunks(db, writeOps, 380);

  await backupRoot.set({ status: 'concluido', concluidoEm: now, totalAlterados: writeOps.length, resumo: { promovidos: c.promovidos.length, concluintes9ano: c.concluintes9ano.length, normalizados2027: c.normalizados2027.length } }, { merge: true });

  await marcoRef.set({
    id: MARCO_ID, status: 'concluido', executadoEm: now, backupId, criadoPorId: staff.id, criadoPorNome: staff.nome,
    totalAlunos: c.all.length, promovidos: c.promovidos.length, concluintes9ano: c.concluintes9ano.length, normalizados2027: c.normalizados2027.length,
    inativosSemAlteracao: c.inativosSemAlteracao.length, duplicatas: c.duplicatas.length, porTurma2027: c.porTurma2027
  });

  await audit(db, 'virada_turmas_2027_executada', {
    usuarioId: staff.id, usuarioNome: staff.nome, usuarioPerfil: staff.perfil, backupId,
    descricaoHumana: `${staff.nome} executou a virada de turmas 2026→2027: ${c.promovidos.length} promovidos, ${c.concluintes9ano.length} concluíram o 9º ano (ficam inativos mas vendáveis), ${c.normalizados2027.length} registros de 2027 normalizados. Backup ${backupId}.`
  });

  return { backupId, resumo: { promovidos: c.promovidos.length, concluintes9ano: c.concluintes9ano.length, normalizados2027: c.normalizados2027.length, semMudanca2027: c.semMudanca2027.length, inativosSemAlteracao: c.inativosSemAlteracao.length, duplicatas: c.duplicatas.length }, porTurma2027: c.porTurma2027 };
}

async function desfazer(db, staff, backupId) {
  if (!backupId) throw Object.assign(new Error('Informe o backupId da virada a desfazer.'), { status: 400 });
  const backupRoot = db.collection('backups_virada_turmas').doc(backupId);
  const backupSnap = await backupRoot.get();
  if (!backupSnap.exists) throw Object.assign(new Error('Backup não encontrado.'), { status: 404 });
  const backupData = backupSnap.data() || {};
  if (backupData.status !== 'concluido') throw Object.assign(new Error('Este backup não está em um estado que permita desfazer.'), { status: 409 });

  const docsSnap = await backupRoot.collection('documentos').get();
  const now = nowIso();
  const ops = docsSnap.docs.map(d => {
    const data = d.data() || {};
    return { kind: 'set', ref: db.collection('alunos').doc(data.alunoId), data: data.dados, options: { merge: false } };
  });
  await commitChunks(db, ops, 380);

  await backupRoot.set({ status: 'desfeita', desfeitaEm: now, desfeitaPorId: staff.id, desfeitaPorNome: staff.nome }, { merge: true });
  await db.collection('marcos_operacao').doc(MARCO_ID).set({ status: 'desfeita', desfeitaEm: now, desfeitaPorId: staff.id, desfeitaPorNome: staff.nome }, { merge: true });

  await audit(db, 'virada_turmas_2027_desfeita', {
    usuarioId: staff.id, usuarioNome: staff.nome, usuarioPerfil: staff.perfil, backupId,
    descricaoHumana: `${staff.nome} desfez a virada de turmas 2026→2027 (backup ${backupId}), restaurando ${ops.length} cadastro(s).`
  });

  return { restaurados: ops.length };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Método não permitido.' });
  try {
    const db = initFirebase();
    const staff = await verifyStaff(db, req, ['admin']);
    const b = parseBody(req);
    const acao = String(req.query?.acao || b.acao || '').toLowerCase();

    if (acao === 'status') return json(res, 200, { ok: true, ...(await status(db)) });
    if (acao === 'preview') return json(res, 200, { ok: true, ...(await preview(db)) });
    if (acao === 'executar') {
      if (String(b.confirmacao || '').trim() !== CONFIRMACAO_EXECUTAR) return json(res, 400, { ok: false, error: `Digite exatamente "${CONFIRMACAO_EXECUTAR}" para confirmar.` });
      return json(res, 200, { ok: true, ...(await executar(db, staff)) });
    }
    if (acao === 'desfazer') {
      if (String(b.confirmacao || '').trim() !== CONFIRMACAO_DESFAZER) return json(res, 400, { ok: false, error: `Digite exatamente "${CONFIRMACAO_DESFAZER}" para confirmar.` });
      return json(res, 200, { ok: true, ...(await desfazer(db, staff, String(b.backupId || ''))) });
    }
    return json(res, 400, { ok: false, error: 'Ação inválida.' });
  } catch (e) {
    console.error('virada-turmas', e);
    return json(res, e.status || 500, { ok: false, error: e.message || 'Não foi possível concluir a operação.', naoReconhecidos: e.naoReconhecidos || undefined });
  }
};

module.exports.__test = { matchGradeIndex, normalizeTurmaKey, gradeAt, GRADE_ORDER, classify };
