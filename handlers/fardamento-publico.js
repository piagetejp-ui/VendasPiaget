/* Consulta e compra pública de fardamento - sem login no Meu Piaget, mesmo padrão do
   evento-publico.js: o responsável identifica a família pela matrícula de um dos filhos
   (número difícil de adivinhar, ao contrário de nome/turma); o servidor devolve só nome e
   turma dos irmãos e um token de curta duração, assinado pelo servidor, que autoriza
   comprar fardamento exatamente para aqueles alunos - isso evita que alguém gere cobrança
   para um aluno que não é da sua família. O preço final de cada variação é sempre
   recalculado no servidor a partir do estoque, nunca aceito do cliente. */
const { initFirebase, json, parseBody, nowIso, buildCheckoutOperation, createCheckoutLink, loadCatalogItemMap, uniformStockId } = require('../server/_utils');
const { normalizeMatricula, studentsForResponsible, enforceAccessRateLimit, randomToken, tokenHash } = require('../server/_family-utils');

const TOKEN_TTL_MINUTOS = 20;
const LEGACY_ID = 'item_farda_camisa_padrao';

function cents(v) { const n = Number(v || 0); return Number.isFinite(n) ? Math.round(n) : 0; }

// Modelo antigo: não é só a camisa legada única (LEGACY_ID) - também existem modelos novos
// (com id próprio) que a secretaria marcou como "Modelo Antigo" no nome, ex. Short e
// Short-saia. Mesmo critério usado em isModeloAntigoV1 (14-catalog-sales.js).
function isModeloAntigo(item) {
  if (item.id === LEGACY_ID) return true;
  const nome = String(item.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return /modelo\s*antigo/.test(nome);
}

function tamanhos(item) { return Array.isArray(item.tamanhosInfantis) ? item.tamanhosInfantis.map(x => String(x).trim()).filter(Boolean) : []; }
function tamanhosAdultos(item) { return Array.isArray(item.tamanhosAdultos) ? item.tamanhosAdultos.map(x => String(x).trim()).filter(Boolean) : []; }
function cores(item) { return Array.isArray(item.cores) ? item.cores.map(x => String(x).trim()).filter(Boolean) : []; }
function variacoesDoItem(item) {
  // Camisa legada: infantil/juvenil sem cor, e adulto cruzado com os dois gêneros - mesmo
  // padrão de fardaItemVariacoesGenerico (27-fardamento-produtos.js) no app da secretaria.
  if (item.id === LEGACY_ID) {
    const child = tamanhos(item), adult = tamanhosAdultos(item);
    return [...child.map(t => ({ tamanho: t, cor: '' })), ...adult.map(t => ({ tamanho: t, cor: 'feminino' })), ...adult.map(t => ({ tamanho: t, cor: 'masculino' }))];
  }
  const tam = tamanhos(item), cor = cores(item);
  return cor.length ? tam.flatMap(t => cor.map(c => ({ tamanho: t, cor: c }))) : tam.map(t => ({ tamanho: t, cor: '' }));
}

// Melhoria 5 do relatório pendente de 29/12 (segunda rodada): quando uma variação está sem
// estoque mas já existe pedido à fábrica em aberto (pendente/parcial) cobrindo ela, o
// servidor manda jaEncomendado:true para a página pública mostrar "já encomendado à
// fábrica" em vez de "sob encomenda". Sem previsão de chegada: o pedido à fábrica não guarda
// essa data hoje. Mesma correlação catalogoItemId+tamanho+cor usada pelo app da secretaria
// (fardaPendenteFabricaPorVariacaoV1, 27-fardamento-produtos.js), só que aqui com a chave
// pelo próprio id do item de catálogo (o que os pedidos à fábrica guardam).
function pendenteFabricaKey(catalogoItemId, tamanho, cor) {
  return `${catalogoItemId}|${String(tamanho || '').toUpperCase()}|${String(cor || '').toLowerCase()}`;
}
async function pedidosFabricaAbertosPorVariacao(db) {
  const map = new Map();
  const snap = await db.collection('pedidos_fabrica').limit(300).get();
  for (const d of snap.docs) {
    const p = d.data();
    if (!['pendente', 'parcial'].includes(p.status)) continue;
    for (const it of (p.itens || [])) {
      const restante = Math.max(0, cents(it.quantidadePedida) - cents(it.quantidadeRecebida));
      if (restante <= 0) continue;
      const k = pendenteFabricaKey(it.catalogoItemId, it.tamanho, it.cor);
      map.set(k, (map.get(k) || 0) + restante);
    }
  }
  return map;
}

async function produtosFardamentoPublicos(db) {
  const catalogMap = await loadCatalogItemMap(db);
  const itens = [...catalogMap.values()].filter(x => x.tipoOperacional === 'fardamento' && x.ativo !== false && x.canais?.portalResponsavel === true);
  const pendenteFabrica = await pedidosFabricaAbertosPorVariacao(db);
  const out = [];
  for (const item of itens) {
    const variacoes = variacoesDoItem(item);
    if (!variacoes.length) continue;
    const modelId = item.legacyUniformModelId || item.id;
    const comVariacoes = await Promise.all(variacoes.map(async v => {
      const sid = uniformStockId(modelId, v.tamanho, v.cor);
      const snap = await db.collection('estoques').doc(sid).get();
      const s = snap.exists ? snap.data() : {};
      if (!s?.configurado) return null;
      const precoCentavos = cents(s.precoCentavos);
      if (precoCentavos <= 0) return null;
      const disponivel = Math.max(0, cents(s.quantidadeFisica) - cents(s.quantidadeReservada));
      const jaEncomendado = disponivel <= 0 && (pendenteFabrica.get(pendenteFabricaKey(item.id, v.tamanho, v.cor)) || 0) > 0;
      return { tamanho: v.tamanho, cor: v.cor, precoCentavos, disponivel, jaEncomendado };
    }));
    const prontas = comVariacoes.filter(Boolean);
    if (prontas.length) out.push({ id: item.id, nome: item.nome || 'Fardamento', descricao: item.descricao || '', variacoes: prontas });
  }
  // Modelos novos primeiro; modelos antigos (camisa legada e qualquer item marcado "Modelo
  // Antigo" no nome, ex. Short e Short-saia) vão sempre por último na lista.
  out.sort((a, b) => (isModeloAntigo(a) ? 1 : 0) - (isModeloAntigo(b) ? 1 : 0));
  return out;
}

module.exports.produtosFardamentoPublicos = produtosFardamentoPublicos;
module.exports.LEGACY_ID = LEGACY_ID;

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

    if (acao === 'listar_produtos') {
      const produtos = await produtosFardamentoPublicos(db);
      return json(res, 200, { ok: true, produtos });
    }

    if (acao === 'buscar_familia') {
      await enforceAccessRateLimit(db, req, 'fardamento_busca_matricula', { limit: 20, windowMinutes: 10 });
      const matricula = normalizeMatricula(body.matricula);
      if (!matricula) return json(res, 400, { ok: false, error: 'Informe a matrícula do aluno.' });
      const alunoSnap = await db.collection('alunos').where('matricula', '==', matricula).limit(1).get();
      if (!alunoSnap.docs.length) return json(res, 404, { ok: false, error: 'Matrícula não encontrada. Confira o número e tente novamente.' });
      const aluno = { id: alunoSnap.docs[0].id, ...alunoSnap.docs[0].data() };
      if (aluno.ativo === false) return json(res, 404, { ok: false, error: 'Matrícula não encontrada. Confira o número e tente novamente.' });
      const responsavelId = String(aluno.responsavelFinanceiroId || aluno.contaFinanceiraId || '');
      let irmaos = [aluno];
      if (responsavelId) {
        try { const found = await studentsForResponsible(db, responsavelId); if (found.length) irmaos = found; } catch (_) { /* mantém só o próprio aluno */ }
      }
      const alunos = irmaos.map(a => ({ id: a.id, nome: a.nome || 'Aluno', turma: a.turma || '' }));
      let responsavelNome = aluno.responsavelFinanceiro || 'Responsável';
      if (responsavelId) {
        try { const rs = await db.collection('responsaveis_financeiros').doc(responsavelId).get(); if (rs.exists && rs.data()?.nome) responsavelNome = rs.data().nome; } catch (_) { /* mantém o nome do aluno */ }
      }
      let compradorSugerido = null;
      for (const a of alunos) {
        try {
          const dp = await db.collection('dados_pagamento_responsavel').doc(a.id).get();
          if (dp.exists && dp.data()?.customer?.name) { compradorSugerido = dp.data().customer; break; }
        } catch (_) { /* segue sem sugestão */ }
      }
      const token = randomToken(24), tokenRef = db.collection('compras_fardamento_tokens').doc();
      const expiraEm = new Date(Date.now() + TOKEN_TTL_MINUTOS * 60000).toISOString();
      await tokenRef.set({
        id: tokenRef.id, alunoBuscadoNome: aluno.nome || null,
        alunoIds: alunos.map(a => a.id), tokenHash: tokenHash(token),
        usado: false, criadoEm: nowIso(), expiraEm
      });
      return json(res, 200, { ok: true, tokenId: tokenRef.id, token, expiraEm, responsavelNome, alunoBuscadoNome: aluno.nome || null, alunos, compradorSugerido });
    }

    if (acao === 'gerar_cobranca') {
      await enforceAccessRateLimit(db, req, 'fardamento_gerar_cobranca', { limit: 15, windowMinutes: 10 });
      const tokenId = String(body.tokenId || ''), token = String(body.token || '');
      const selecoes = Array.isArray(body.itens) ? body.itens : [];
      if (!tokenId || !token || !selecoes.length) return json(res, 400, { ok: false, error: 'Selecione ao menos um item para comprar.' });
      const tokenRef = db.collection('compras_fardamento_tokens').doc(tokenId);
      const tokenSnap = await tokenRef.get();
      if (!tokenSnap.exists) return json(res, 400, { ok: false, error: 'Esta compra expirou. Busque novamente pela matrícula.' });
      const t = tokenSnap.data() || {};
      const tokenValido = !t.usado && t.tokenHash === tokenHash(token) && t.expiraEm && new Date(t.expiraEm) > new Date();
      if (!tokenValido) return json(res, 400, { ok: false, error: 'Esta compra expirou. Busque novamente pela matrícula.' });
      const autorizados = new Set((t.alunoIds || []).map(String));
      const itens = [];
      for (const sel of selecoes) {
        const alunoId = String(sel.alunoId || '');
        if (!autorizados.has(alunoId)) return json(res, 403, { ok: false, error: 'Seleção inválida para esta compra.' });
        const catalogoItemId = String(sel.catalogoItemId || ''), quantidade = Math.max(1, Math.min(10, Math.round(Number(sel.quantidade || 1))));
        if (!catalogoItemId) return json(res, 400, { ok: false, error: 'Item de fardamento inválido.' });
        itens.push({ tipo: 'catalogo_item', catalogoItemId, alunoId, quantidade, metadados: { tamanho: sel.tamanho || '', modelo: sel.cor || sel.modelo || '' } });
      }
      await tokenRef.set({ usado: true, usadoEm: nowIso() }, { merge: true });
      const op = await buildCheckoutOperation(db, {
        tipo: 'venda_online_secretaria',
        alunoId: itens[0].alunoId,
        itens,
        customer: body.customer || {},
        subjectOverride: t.alunoBuscadoNome ? `Família de ${t.alunoBuscadoNome}` : undefined,
        criadoPorId: 'fardamento_publico', criadoPorNome: 'Página pública de fardamento', criadoPorPerfil: 'responsavel'
      });
      const resultado = await createCheckoutLink(db, req, op, {});
      return json(res, 200, { ok: true, checkoutUrl: resultado.checkout_url, orderNsu: resultado.order_nsu });
    }

    return json(res, 400, { ok: false, error: 'Ação inválida.' });
  } catch (e) {
    console.error('fardamento-publico', e);
    return json(res, e.status || 500, { ok: false, error: e.message || 'Não foi possível concluir a consulta.' });
  }
};
