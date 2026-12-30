/* Escola Piaget — RC2.7.136
   Painel dedicado de Fardamento: menu próprio na barra lateral, para a secretaria
   acompanhar numa tela só o que hoje só existia espalhado em modais - estoque por
   variação, pedidos de alunos ainda não entregues (com quanto tempo já esperam) e
   pedidos à fábrica em aberto. Produção de farda tem prazo (é "delicado"), então o
   ponto principal aqui é mostrar, por variação, o que falta e há quanto tempo. */
(function(){
const PAINEL_FARDA_ROLES=new Set(['admin','gestao','secretaria']);
const PAINEL_FARDA_AVISO_DIAS=10;

const BASE_CAN_FARDA=window.canPageV130;
window.canPageV130=function(page){
  if(page==='fardamento_painel')return PAINEL_FARDA_ROLES.has(state.user?.perfil);
  return typeof BASE_CAN_FARDA==='function'?BASE_CAN_FARDA(page):false;
};
try{canPageV130=window.canPageV130}catch(_){ }

const BASE_BUILD_FARDA=window.buildSidebar;
window.buildSidebar=function(){
  if(typeof BASE_BUILD_FARDA==='function')BASE_BUILD_FARDA();
  if(!PAINEL_FARDA_ROLES.has(state.user?.perfil)||document.querySelector('.nav-btn[data-page="fardamento_painel"]'))return;
  const foot=document.querySelector('.nav-foot'),btn=document.createElement('button');
  btn.className='nav-btn';btn.dataset.page='fardamento_painel';btn.setAttribute('onclick',"navigate('fardamento_painel')");
  btn.innerHTML=`${typeof iconV120==='function'?iconV120('uniform'):''}<span>Fardamento</span>`;
  foot?.parentNode?.insertBefore(btn,foot);
};
try{buildSidebar=window.buildSidebar}catch(_){ }

const BASE_NAVIGATE_FARDA=window.navigate;
window.navigate=function(page){
  if(page==='fardamento_painel'){
    document.getElementById('v151MenuBtn')?.classList.remove('hidden');
    try{closeMobileMenuV151?.()}catch(e){}
    if(!state.user){renderAccessLandingV130();show('roleScreen');return}
    if(!canPageV130('fardamento_painel')){toast('Seu perfil não tem permissão para esta área.');return BASE_NAVIGATE_FARDA('dashboard')}
    state.currentPage='fardamento_painel';
    $$('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.page==='fardamento_painel'));
    const host=$('#mainContent');
    if(host)host.innerHTML=pageHeader('Fardamento','Preparando o painel...')+'<div class="empty">Carregando...</div>';
    /* force=true: este painel existe justamente para mostrar números em cima da hora (ex.
       uma venda feita agora mesmo), então não pode servir estoque/catálogo em cache - ao
       contrário das outras páginas que chamam ensureStaffCommerceV221(false). A checagem de
       state.currentPage depois do await evita que uma navegação mais rápida para outra
       página, enquanto isto ainda carrega, seja sobrescrita quando esta leitura terminar. */
    (window.ensureStaffCommerceV221?.(true)||Promise.resolve()).then(()=>{
      if(state.currentPage!=='fardamento_painel')return;
      return renderFardamentoPainelV1();
    }).catch(e=>{
      if(state.currentPage!=='fardamento_painel'||!host)return;
      host.innerHTML=pageHeader('Fardamento','Não foi possível carregar esta área.')+`<div class="alert danger">${esc(e.message||'Falha de leitura')}. <button class="btn btn-light" onclick="navigate('fardamento_painel')">Tentar novamente</button></div>`;
    });
    ensureNotificationBellV134?.();setTimeout(()=>refreshNotificationBadgeV134?.(),300);
    return;
  }
  return BASE_NAVIGATE_FARDA(page);
};
try{navigate=window.navigate}catch(_){ }

function diasDesde(iso){
  const t=new Date(iso||0).getTime();
  if(!t)return null;
  return Math.max(0,Math.floor((Date.now()-t)/86400000));
}

function painelKpiHtml(label,value,sub,tone=''){
  return `<div class="kpi ${tone}"><div class="kpi-label">${esc(label)}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${esc(sub)}</div></div>`;
}

function painelVariacaoRowsHtml(linhas){
  if(!linhas.length)return '<div class="empty">Nenhuma variação de fardamento configurada ainda.</div>';
  return `<div class="table-wrap" style="border:0"><table><thead><tr><th>Produto</th><th>Variação</th><th style="text-align:right">Físico</th><th style="text-align:right">Reservado</th><th style="text-align:right">Disponível</th><th style="text-align:right">Mínimo</th><th style="text-align:right">Pedidos de alunos</th><th style="text-align:right">Já na fábrica</th><th style="text-align:right">Faltam</th></tr></thead><tbody>${linhas.map(l=>`<tr class="${l.faltam>0?'row-danger':''}"><td><strong>${esc(l.produtoNome)}</strong></td><td>${esc(l.variacao)}</td><td style="text-align:right">${l.fisico}</td><td style="text-align:right">${l.reservado}</td><td style="text-align:right">${l.disponivel}</td><td style="text-align:right">${l.minimo||'-'}</td><td style="text-align:right">${l.obrig||0}</td><td style="text-align:right">${l.chegando||0}</td><td style="text-align:right">${l.faltam>0?`<strong style="color:var(--vermelho,#c0392b)">${l.faltam}</strong>`:'-'}</td></tr>`).join('')}</tbody></table></div>`;
}

function painelPendentesRowsHtml(pendentes){
  if(!pendentes.length)return '<div class="empty">Nenhum pedido de fardamento pendente.</div>';
  return `<div class="table-wrap" style="border:0"><table><thead><tr><th>Aluno</th><th>Turma</th><th>Produto</th><th>Variação</th><th style="text-align:right">Qtd</th><th>Status</th><th>Pedido há</th></tr></thead><tbody>${pendentes.map(o=>{
    const atraso=o.statusAtendimento==='aguardando_producao'&&o.dias>=PAINEL_FARDA_AVISO_DIAS,
          disponivel=['reservado_estoque','pronto_retirada'].includes(o.statusAtendimento),
          badge=atraso?'b-red':disponivel?'b-green':'b-yellow';
    return `<tr class="click-row" onclick="updateUniformStatus('${esc(o.id)}')"><td>${esc(o.alunoNome||'-')}</td><td>${esc(o.turma||'-')}</td><td>${esc(o.produto||'-')}</td><td>${esc(o.tamanho||'-')} ${esc(o.modelo||'')}</td><td style="text-align:right">${Number(o.quantidade||1)}</td><td><span class="badge ${badge}">${esc(statusLabelV120(o.statusAtendimento))}</span></td><td>${o.dias===null?'-':`${o.dias} dia(s)${atraso?' ⚠':''}`}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

window.renderFardamentoPainelV1=async function(){
  const el=$('#mainContent');if(!el)return;
  try{
    const [pedidosFardaRaw,pedidosFabricaSnap]=await Promise.all([
      typeof window.allCollectionRowsV221==='function'?window.allCollectionRowsV221('pedidos_farda',1000):(await db.collection('pedidos_farda').get()).docs.map(d=>({id:d.id,...d.data()})),
      db.collection('pedidos_fabrica').limit(300).get()
    ]);
    const pedidosFabrica=pedidosFabricaSnap.docs.map(d=>({id:d.id,...d.data()})),
          fabricaAbertos=pedidosFabrica.filter(p=>['pendente','parcial'].includes(p.status)).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||''))),
          pendentes=pedidosFardaRaw.filter(o=>!o.legado&&!['entregue','cancelado'].includes(o.statusAtendimento)&&['pago','pago_com_saldo'].includes(o.statusPagamento)).map(o=>({...o,dias:diasDesde(o.criadoEm)})).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||'')));

    const status=typeof window.estoqueIdealStatusV1==='function'?await window.estoqueIdealStatusV1():new Map();
    const itens=typeof window.allFardaItensParaFabrica==='function'?window.allFardaItensParaFabrica():[];
    const linhasVariacao=[];
    for(const it of itens){
      const pid=window.fardaStockProdutoId(it);
      for(const v of window.fardaItemVariacoesGenerico(it)){
        const k=window.estoqueIdealKeyV1(pid,v.tamanho,v.cor||''),s=status.get(k)||{},stockDoc=window.fardaStock(pid,v.tamanho,v.cor)||{};
        const fisico=Number(stockDoc.quantidadeFisica||0),reservado=Number(stockDoc.quantidadeReservada||0),disponivel=Math.max(0,fisico-reservado),minimo=Number(stockDoc.estoqueMinimo||0);
        const obrig=s.obrigacoes||0,chegando=s.chegando||0,faltam=s.faltam||0;
        if(!minimo&&!obrig&&!chegando&&!fisico)continue;
        linhasVariacao.push({produtoNome:it.nome,variacao:window.fardaVarLabelGeneric(v),fisico,reservado,disponivel,minimo,obrig,chegando,faltam});
      }
    }
    linhasVariacao.sort((a,b)=>b.faltam-a.faltam||b.obrig-a.obrig);

    /* "Disponível para entregar" junta reservado_estoque + pronto_retirada: as duas
       situações já têm a peça física em mãos - reservado_estoque é só o que ainda não foi
       separado/marcado, não "ainda não existe". Era isso que não aparecia quando uma compra
       com estoque disponível (ex. kit modelo antigo) acabava de ser feita. */
    const totalPendente=pendentes.reduce((s,o)=>s+Number(o.quantidade||1),0),
          aguardandoProducao=pendentes.filter(o=>o.statusAtendimento==='aguardando_producao'),
          qtdAguardandoProducao=aguardandoProducao.reduce((s,o)=>s+Number(o.quantidade||1),0),
          atrasados=aguardandoProducao.filter(o=>o.dias>=PAINEL_FARDA_AVISO_DIAS).length,
          disponiveis=pendentes.filter(o=>['reservado_estoque','pronto_retirada'].includes(o.statusAtendimento)),
          qtdDisponivel=disponiveis.reduce((s,o)=>s+Number(o.quantidade||1),0),
          prontoRetirada=pendentes.filter(o=>o.statusAtendimento==='pronto_retirada').reduce((s,o)=>s+Number(o.quantidade||1),0),
          emFabrica=fabricaAbertos.reduce((s,p)=>s+(p.itens||[]).reduce((ss,it)=>ss+Math.max(0,Number(it.quantidadePedida||0)-Number(it.quantidadeRecebida||0)),0),0),
          abaixoMinimo=linhasVariacao.filter(l=>l.faltam>0).length,
          hojeKey=dateKey(),
          vendasHoje=pedidosFardaRaw.filter(o=>!o.legado&&o.statusAtendimento!=='cancelado'&&['pago','pago_com_saldo'].includes(o.statusPagamento)&&o.criadoEm&&dateKey(new Date(o.criadoEm))===hojeKey),
          qtdVendasHoje=vendasHoje.reduce((s,o)=>s+Number(o.quantidade||1),0),
          valorVendasHoje=vendasHoje.reduce((s,o)=>s+Number(o.totalCentavos||0),0);

    el.innerHTML=pageHeader('Fardamento','Estoque, produção e pedidos de fardamento ainda não entregues.',`<button class="btn btn-outline" onclick="navigate('fardamento_painel')">Atualizar</button><button class="btn btn-primary" onclick="openPedidoFabricaV1()">+ Pedido à fábrica</button>`)+
      (abaixoMinimo?`<div class="alert warn" style="margin-bottom:14px">⚠ ${abaixoMinimo} variação(ões) de fardamento projetadas a ficar abaixo do estoque mínimo. <button class="btn btn-light" onclick="openPedidoFabricaV1()">Fazer pedido à fábrica</button></div>`:'')+
      `<div class="grid g4">
        ${painelKpiHtml('Disponível para entregar',qtdDisponivel,`${prontoRetirada} já separada(s) · ${qtdDisponivel-prontoRetirada} só reservada(s)`,'green')}
        ${painelKpiHtml('Aguardando produção',qtdAguardandoProducao,atrasados?`${atrasados} com ${PAINEL_FARDA_AVISO_DIAS}+ dias de espera`:'nenhum com espera longa',atrasados?'red':'orange')}
        ${painelKpiHtml('Já pedido à fábrica',emFabrica,`${fabricaAbertos.length} pedido(s) à fábrica em aberto`,'')}
        ${painelKpiHtml('Vendas de fardamento hoje',qtdVendasHoje,`${fmt(valorVendasHoje)} em ${vendasHoje.length} pedido(s)`,'')}
      </div>
      <div class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">Estoque por produto e variação</div><div class="muted">"Pedidos de alunos" é o que já foi vendido e ainda não foi entregue. "Já na fábrica" é o que está em pedido à fábrica aberto, ainda não recebido. "Faltam" é a projeção considerando os dois.</div></div></div><div class="card-body">${painelVariacaoRowsHtml(linhasVariacao)}</div></div>
      <div class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">Pedidos pendentes (mais antigos primeiro)</div><div class="muted">Clique numa linha para alterar o estado. Produção demora - pedidos "Aguardando produção" com ${PAINEL_FARDA_AVISO_DIAS}+ dias aparecem marcados.</div></div></div><div class="card-body">${painelPendentesRowsHtml(pendentes)}</div></div>
      <div class="card" style="margin-top:14px"><div class="card-head"><div class="card-title">Pedidos à fábrica em aberto</div></div><div class="card-body">${fabricaAbertos.length?fabricaAbertos.map(window.pedidoFabricaCardV1).join(''):'<div class="empty">Nenhum pedido à fábrica em aberto.</div>'}</div></div>`;
  }catch(e){
    console.warn('painel-fardamento-v1',e);
    el.innerHTML=pageHeader('Fardamento','Não foi possível carregar o painel.')+`<div class="alert danger">${esc(e.message||'Falha de leitura')}. <button class="btn btn-light" onclick="navigate('fardamento_painel')">Tentar novamente</button></div>`;
  }
};
})();
