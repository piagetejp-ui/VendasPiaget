/* Consulta pública do status de pedidos de fardamento - sem login no Meu Piaget.
   O responsável identifica a família digitando a matrícula de um dos filhos (número
   difícil de adivinhar, ao contrário de nome/turma). Devolve só nome, turma e o status
   simplificado dos pedidos de farda (nada de saldo, CPF ou outro dado sensível). */
const { initFirebase, json, parseBody } = require('../server/_utils');
const { normalizeMatricula, studentsForResponsible, enforceAccessRateLimit } = require('../server/_family-utils');

function statusEntregaPublicoV1(o = {}) {
  const atendimento = String(o.statusAtendimento || '').toLowerCase();
  if (atendimento === 'cancelado') return 'cancelado';
  if (atendimento === 'entregue') return 'entregue';
  if (atendimento === 'pronto_retirada') return 'pronto_retirada';
  if (String(o.statusPagamento || 'aguardando_pagamento') !== 'pago' && o.statusPagamento !== 'pago_com_saldo') return 'aguardando_pagamento';
  return 'em_preparacao';
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Método não permitido.' });
  try {
    const db = initFirebase(), body = parseBody(req), acao = String(body.acao || '');

    if (acao === 'consultar') {
      await enforceAccessRateLimit(db, req, 'fardamento_consulta_matricula', { limit: 20, windowMinutes: 10 });
      const matricula = normalizeMatricula(body.matricula);
      if (!matricula) return json(res, 400, { ok: false, error: 'Informe a matrícula.' });
      const alunoSnap = await db.collection('alunos').where('matricula', '==', matricula).limit(1).get();
      if (!alunoSnap.docs.length) return json(res, 404, { ok: false, error: 'Matrícula não encontrada. Confira o número e tente novamente.' });
      const aluno = { id: alunoSnap.docs[0].id, ...alunoSnap.docs[0].data() };
      if (aluno.ativo === false) return json(res, 404, { ok: false, error: 'Matrícula não encontrada. Confira o número e tente novamente.' });

      const responsavelId = String(aluno.responsavelFinanceiroId || aluno.contaFinanceiraId || '');
      let irmaos = [aluno];
      if (responsavelId) {
        try { const found = await studentsForResponsible(db, responsavelId); if (found.length) irmaos = found; } catch (_) { /* mantém só o próprio aluno */ }
      }

      const alunos = await Promise.all(irmaos.map(async a => {
        const snap = await db.collection('pedidos_farda').where('alunoId', '==', a.id).limit(50).get();
        const pedidos = snap.docs
          .map(d => d.data() || {})
          .map(o => ({
            produto: o.produto || 'Fardamento',
            tamanho: o.tamanho || '',
            modelo: o.modelo || '',
            quantidade: Number(o.quantidade || 1),
            totalCentavos: Number(o.totalCentavos || 0),
            criadoEm: o.criadoEm || null,
            status: statusEntregaPublicoV1(o)
          }))
          .filter(p => p.status !== 'cancelado')
          .sort((x, y) => String(y.criadoEm || '').localeCompare(String(x.criadoEm || '')));
        return { nome: a.nome || 'Aluno', turma: a.turma || '', pedidos };
      }));

      return json(res, 200, { ok: true, alunos: alunos.filter(a => a.pedidos.length) });
    }

    return json(res, 400, { ok: false, error: 'Ação inválida.' });
  } catch (e) {
    console.error('fardamento-publico', e);
    return json(res, e.status || 500, { ok: false, error: e.message || 'Não foi possível concluir a consulta.' });
  }
};
