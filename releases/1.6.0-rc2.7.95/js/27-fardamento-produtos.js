/* Escola Piaget — RC2.7.94
   Fardamento com múltiplos produtos: cadastro no Catálogo (como "evento"), cada produto
   com sua lista de tamanhos e, opcionalmente, cores - cruzadas em variações com preço e
   estoque próprios. O produto legado ("Camisa de farda", item_farda_camisa_padrao) continua
   intocado em 18-uniform-variants.js; este arquivo só cuida de produtos NOVOS.
*/
(function(){
const VERSION='1.6.0-rc2.7.95';
const LEGACY_ID='item_farda_camisa_padrao';

function slugFardaV1(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'produto'}
function novosFardaItens(){return (state.catalogItems||[]).filter(x=>x.tipoOperacional==='fardamento'&&x.id!==LEGACY_ID)}
function novosFardaItensAtivos(){return novosFardaItens().filter(x=>x.ativo!==false)}
function fardaItemById(id){return (state.catalogItems||[]).find(x=>x.id===id)||null}
function fardaTamanhos(item){return Array.isArray(item?.tamanhosInfantis)?item.tamanhosInfantis.map(x=>String(x).trim()).filter(Boolean):[]}
function fardaCores(item){return Array.isArray(item?.cores)?item.cores.map(x=>String(x).trim()).filter(Boolean):[]}
function fardaVariacoes(item){const tam=fardaTamanhos(item),cores=fardaCores(item);return cores.length?tam.flatMap(t=>cores.map(c=>({tamanho:t,cor:c}))):tam.map(t=>({tamanho:t,cor:''}))}
function fardaStock(produtoId,tamanho,cor=''){return typeof uniformStockDocV120==='function'?uniformStockDocV120(produtoId,tamanho,cor):(state.inventory||[]).find(x=>x.id===uniformStockIdV120(produtoId,tamanho,cor))}
function fardaPrice(produtoId,tamanho,cor=''){return Math.max(0,Number(fardaStock(produtoId,tamanho,cor)?.precoCentavos||0))}
function fardaAvailable(produtoId,tamanho,cor=''){const s=fardaStock(produtoId,tamanho,cor);return s?.configurado?(typeof stockAvailableV120==='function'?stockAvailableV120(s):Math.max(0,Number(s.quantidadeFisica||0)-Number(s.quantidadeReservada||0))):0}
function fardaVarLabel(v){return v.cor?`${v.tamanho} · ${v.cor}`:v.tamanho}

/* -------- Cadastro básico do produto (nome, categoria, canais, tamanhos, cores) -------- */
function categoriaOptionsV1(selected){return (state.catalogCategories||[]).filter(x=>x.ativo!==false).map(x=>`<option value="${esc(x.id)}" ${x.id===selected?'selected':''}>${esc(x.nome||x.id)}</option>`).join('')}

window.openFardaProdutoEditorV1=function(id='',prefill={}){
  const existing=id?fardaItemById(id):null;
  if(id&&!existing)return appMessage('Produto de fardamento não encontrado.');
  const i=existing||{nome:prefill.nome||'',categoriaId:prefill.categoriaId||(state.catalogCategories||[]).find(x=>x.id==='cat_fardamento')?.id||'',ativo:true,canais:{secretariaPresencial:true,secretariaOnline:true,portalResponsavel:true},tamanhosInfantis:[],cores:[]};
  const c=i.canais||{};
  openModal(id?`Editar produto de farda — ${esc(i.nome||'')}`:'Novo produto de farda',`
    <div class="v160-editor-grid">
      <div class="fg"><label>Nome do produto</label><input id="v1FardaNome" class="fi" value="${esc(i.nome||'')}" placeholder="Ex: Camisa regata"></div>
      <div class="fg"><label>Categoria</label><select id="v1FardaCategoria" class="fi">${categoriaOptionsV1(i.categoriaId)}</select></div>
    </div>
    <div class="v160-editor-grid">
      <div class="fg"><label>Tamanhos (separados por vírgula)</label><input id="v1FardaTamanhos" class="fi" value="${esc(fardaTamanhos(i).join(', '))}" placeholder="Ex: P, M, G, GG"></div>
      <div class="fg"><label>Cores (opcional, separadas por vírgula)</label><input id="v1FardaCores" class="fi" value="${esc(fardaCores(i).join(', '))}" placeholder="Ex: Branco, Azul"></div>
    </div>
    <div class="v160-channel-grid">
      <label class="switch-line"><span>Ativo</span><input id="v1FardaAtivo" type="checkbox" ${i.ativo!==false?'checked':''}></label>
      <label class="switch-line"><span>Venda presencial</span><input id="v1FardaChPres" type="checkbox" ${c.secretariaPresencial!==false?'checked':''}></label>
      <label class="switch-line"><span>Venda online (link da secretaria)</span><input id="v1FardaChOnline" type="checkbox" ${c.secretariaOnline!==false?'checked':''}></label>
      <label class="switch-line"><span>Página pública / Meu Piaget</span><input id="v1FardaChPortal" type="checkbox" ${c.portalResponsavel===true?'checked':''}></label>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:14px" onclick="saveFardaProdutoBasicoV1('${id}')">${id?'Salvar dados do produto':'Criar produto'}</button>
    ${id?fardaVariacoesHtmlV1(i):'<div class="alert" style="margin-top:12px">Depois de criar, você configura o preço e o estoque de cada tamanho/cor.</div>'}
  `);
  document.querySelector('.modal')?.classList.add('v165-uniform-admin-modal');
};

window.saveFardaProdutoBasicoV1=async function(id=''){
  const nome=$('#v1FardaNome').value.trim();
  if(!nome)return appMessage('Informe o nome do produto.');
  const categoriaId=$('#v1FardaCategoria').value;
  if(!categoriaId)return appMessage('Selecione uma categoria.');
  const tamanhos=String($('#v1FardaTamanhos').value||'').split(',').map(x=>x.trim()).filter(Boolean);
  if(!tamanhos.length)return appMessage('Informe ao menos um tamanho.');
  const cores=String($('#v1FardaCores').value||'').split(',').map(x=>x.trim()).filter(Boolean);
  const ativo=$('#v1FardaAtivo').checked,now=nowIso();
  const ref=id?db.collection('catalogo_itens').doc(id):db.collection('catalogo_itens').doc(`fardamento_${slugFardaV1(nome)}_${Date.now().toString(36)}`);
  const data={
    id:ref.id,nome,descricao:'',categoriaId,tipoOperacional:'fardamento',
    precoCentavos:null,precoAdultoCentavos:null,precoPorVariacao:true,precoEditavel:false,
    controleEstoque:'variacoes',tamanhosInfantis:tamanhos,tamanhosAdultos:[],cores,generoAdulto:false,
    permitirProducaoSemEstoque:true,ativo,
    canais:{secretariaPresencial:$('#v1FardaChPres').checked,secretariaOnline:$('#v1FardaChOnline').checked,portalResponsavel:$('#v1FardaChPortal').checked,cantina:false},
    atualizadoEm:now,versao:VERSION
  };
  if(!id)data.criadoEm=now;
  await ref.set(data,{merge:true});
  await audit?.(id?'produto_farda_editado':'produto_farda_criado',{itemId:ref.id,nome});
  await loadCore(true);
  toast(id?'Produto atualizado.':'Produto criado. Agora configure o preço e o estoque de cada variação.');
  openFardaProdutoEditorV1(ref.id);
};

/* -------- Preço/estoque por variação (tamanho × cor) -------- */
function fardaVarRowV1(produtoId,v){
  const s=fardaStock(produtoId,v.tamanho,v.cor)||{},physical=Number(s.quantidadeFisica||0),reserved=Number(s.quantidadeReservada||0),prod=Number(s.quantidadeEmProducao||0),comm=Number(s.quantidadeComprometidaProducao||0),p=fardaPrice(produtoId,v.tamanho,v.cor);
  return `<tr><td><strong>${esc(fardaVarLabel(v))}</strong></td><td><input class="fi v1FardaPriceInput" value="${(p/100).toFixed(2).replace('.',',')}" data-tamanho="${esc(v.tamanho)}" data-cor="${esc(v.cor)}"></td><td><input class="fi v1FardaStockInput" type="number" min="${reserved}" value="${physical}" data-tamanho="${esc(v.tamanho)}" data-cor="${esc(v.cor)}"></td><td>${reserved}</td><td><strong>${Math.max(0,physical-reserved)}</strong></td><td>${prod}</td><td>${comm}</td><td><button class="btn btn-light" onclick="openReceiveFardaProductionV1('${esc(produtoId)}','${esc(v.tamanho)}','${esc(v.cor)}')">Receber produção</button></td></tr>`;
}
function fardaVariacoesHtmlV1(item){
  const variacoes=fardaVariacoes(item);
  if(!variacoes.length)return '';
  return `<div class="card" style="margin-top:14px"><div class="card-head"><div class="card-title">Preço e estoque por variação</div></div><div class="card-body"><div class="table-wrap" style="border:0"><table><thead><tr><th>Variação</th><th>Preço</th><th>Físico</th><th>Reservado</th><th>Disponível</th><th>Em produção</th><th>Com dono</th><th></th></tr></thead><tbody>${variacoes.map(v=>fardaVarRowV1(item.id,v)).join('')}</tbody></table></div>
  <button class="btn btn-primary" style="width:100%;margin-top:12px" onclick="saveFardaVariacoesV1('${esc(item.id)}')">Salvar preço e estoque</button>
  <button class="btn btn-outline" style="width:100%;margin-top:8px;color:var(--vermelho,#c0392b);border-color:var(--vermelho,#c0392b)" onclick="resetFardaLegadoV1('${esc(item.id)}','${esc(item.nome||'')}')">Zerar "${esc(item.nome||'')}" (começar do zero)</button>
  </div></div>`;
}
window.saveFardaVariacoesV1=async function(produtoId){
  const item=fardaItemById(produtoId);if(!item)return appMessage('Produto não encontrado.');
  const variacoes=fardaVariacoes(item),now=nowIso(),batch=db.batch();
  for(const v of variacoes){
    const pInput=[...document.querySelectorAll('.v1FardaPriceInput')].find(x=>x.dataset.tamanho===v.tamanho&&x.dataset.cor===v.cor),
          qInput=[...document.querySelectorAll('.v1FardaStockInput')].find(x=>x.dataset.tamanho===v.tamanho&&x.dataset.cor===v.cor),
          p=parseBRL(pInput?.value||''),physical=Math.max(0,Number(qInput?.value||0)),
          st=fardaStock(produtoId,v.tamanho,v.cor)||{},reserved=Number(st.quantidadeReservada||0);
    if(p<=0)return appMessage(`${fardaVarLabel(v)}: informe um preço válido.`);
    if(physical<reserved)return appMessage(`${fardaVarLabel(v)}: o estoque físico não pode ser menor que o reservado (${reserved}).`);
    const sid=uniformStockIdV120(produtoId,v.tamanho,v.cor);
    batch.set(db.collection('estoques').doc(sid),{id:sid,produtoId,tipo:'farda',modeloFardaId:produtoId,variacaoKey:uniformVariationKeyV120(produtoId,v.tamanho,v.cor),tamanho:v.tamanho,modelo:v.cor,configurado:true,quantidadeFisica:physical,precoCentavos:p,nome:item.nome,atualizadoEm:now},{merge:true});
  }
  await batch.commit();
  await audit?.('fardamento_variacoes_atualizadas',{produto:item.nome,produtoId});
  await loadCore();closeModal();renderProdutos?.('catalogo');toast('Preço e estoque atualizados.');
};

window.openReceiveFardaProductionV1=function(produtoId,size,cor=''){
  const s=fardaStock(produtoId,size,cor)||{};
  openModal('Receber produção',`<p><strong>${esc(size)}</strong>${cor?` · ${esc(cor)}`:''}</p><div class="v151-summary"><div><span>Em produção</span><strong>${Number(s.quantidadeEmProducao||0)}</strong></div><div><span>Já comprometidas</span><strong>${Number(s.quantidadeComprometidaProducao||0)}</strong></div></div><div class="fg" style="margin-top:12px"><label>Quantidade recebida</label><input id="v1FardaReceiveQty" class="fi" type="number" min="1" value="${Math.max(1,Number(s.quantidadeEmProducao||5))}"></div><button class="btn btn-primary" style="width:100%" onclick="receiveFardaProductionV1('${esc(produtoId)}','${esc(size)}','${esc(cor)}')">Confirmar recebimento</button>`);
};
window.receiveFardaProductionV1=async function(produtoId,size,cor=''){
  const qty=Math.max(1,Number($('#v1FardaReceiveQty')?.value||0)),sid=uniformStockIdV120(produtoId,size,cor);
  const all=await pendingUniformOrdersV221();
  const pending=all.filter(o=>o.modeloFardaId===produtoId&&String(o.tamanho).toUpperCase()===String(size).toUpperCase()&&String(o.modelo||'').toLowerCase()===String(cor||'').toLowerCase()&&['aguardando_producao','enviado_fabrica','em_producao'].includes(o.statusAtendimento)&&['pago','pago_com_saldo'].includes(o.statusPagamento)).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||'')));
  let changed=[];
  await db.runTransaction(async tx=>{
    const sr=db.collection('estoques').doc(sid),ss=await tx.get(sr),st=ss.exists?ss.data():{},physical=Number(st.quantidadeFisica||0),reserved=Number(st.quantidadeReservada||0);let remaining=qty,allocated=0;
    for(const o of pending){if(remaining<=0)break;const need=Math.max(0,Number(o.quantidadeAguardandoProducao??o.quantidade??1));if(!need)continue;const take=Math.min(remaining,need),left=need-take;allocated+=take;remaining-=take;tx.set(db.collection('pedidos_farda').doc(o.id),{quantidadeReservadaEstoque:Number(o.quantidadeReservadaEstoque||0)+take,quantidadeAguardandoProducao:left,estoqueReservado:(Number(o.quantidadeReservadaEstoque||0)+take)>0,statusAtendimento:left===0?'pronto_retirada':o.statusAtendimento,atualizadoEm:nowIso()},{merge:true});changed.push({...o,take,left});}
    tx.set(sr,{quantidadeFisica:physical+qty,quantidadeReservada:reserved+allocated,quantidadeEmProducao:Math.max(0,Number(st.quantidadeEmProducao||0)-qty),quantidadeComprometidaProducao:Math.max(0,Number(st.quantidadeComprometidaProducao||0)-allocated),atualizadoEm:nowIso()},{merge:true});
  });
  for(const o of changed.filter(x=>x.left===0)){await createNotificationV134?.({tipo:'farda_pronta_retirada',titulo:'Farda disponível para retirada',mensagem:`${size}${cor?` · ${cor}`:''} chegou e está reservada.`,alunoId:o.alunoId,alunoNome:o.alunoNome,turma:o.turma,destinatariosAlunos:[o.alunoId],destinatariosPerfis:['secretaria','gestao','admin'],pedidoId:o.id,origem:'secretaria',acaoPrincipal:'abrir_pedido'});}
  await audit?.('producao_farda_recebida',{produtoId,tamanho:size,modelo:cor,quantidade:qty,estoqueId:sid,pedidosIds:changed.map(x=>x.id)});
  await loadCore();closeModal();openFardaProdutoEditorV1(produtoId);toast('Produção recebida e unidades comprometidas reservadas.');
};

/* -------- Interceptação do editor/salvamento genérico do catálogo -------- */
const PREV_OPEN_V1=window.openCatalogItemEditorV160,PREV_SAVE_V1=window.saveCatalogItemV160;
window.openCatalogItemEditorV160=function(id=''){
  const i=id?(state.catalogItems||[]).find(x=>x.id===id):null;
  if(i&&i.tipoOperacional==='fardamento'&&i.id!==LEGACY_ID)return openFardaProdutoEditorV1(id);
  return PREV_OPEN_V1(id);
};
window.saveCatalogItemV160=async function(id=''){
  if($('#v160ItemType')?.value==='fardamento'&&id!==LEGACY_ID){
    const nome=$('#v160ItemName')?.value||'',categoriaId=$('#v160ItemCategory')?.value||'';
    closeModal();
    return openFardaProdutoEditorV1(id,{nome,categoriaId});
  }
  return PREV_SAVE_V1(id);
};

/* -------- Venda presencial: escolher tamanho/cor de um produto novo -------- */
const PREV_CONFIG_V1=window.configureCatalogLineV160,PREV_CONFIRM_V1=window.confirmCatalogLineV160;
window.configureCatalogLineV160=function(id){
  const i=(state.catalogItems||[]).find(x=>x.id===id);
  if(!i||i.tipoOperacional!=='fardamento'||i.id===LEGACY_ID)return PREV_CONFIG_V1(id);
  const variacoes=fardaVariacoes(i);
  if(!variacoes.length)return appMessage('Este produto ainda não tem tamanhos cadastrados.');
  openModal(`Adicionar ${esc(i.nome)}`,`<input id="v1FardaSaleItem" type="hidden" value="${esc(id)}"><div class="v165-uniform-sizes">${variacoes.map((v,idx)=>`<button type="button" id="v1FardaChoice_${idx}" class="v165-uniform-size ${fardaAvailable(id,v.tamanho,v.cor)<=0?'production':''}" onclick="selectFardaVariacaoV1('${esc(id)}',${idx})"><strong>${esc(fardaVarLabel(v))}</strong><span>${fmt(fardaPrice(id,v.tamanho,v.cor))} · ${fardaAvailable(id,v.tamanho,v.cor)>0?`${fardaAvailable(id,v.tamanho,v.cor)} disponível(is)`:'sem estoque · produção'}</span></button>`).join('')}</div><div class="fg"><label>Quantidade</label><input id="v1FardaSaleQty" class="fi" type="number" min="1" max="10" value="1" oninput="updateFardaSaleSummaryV1()"></div><div id="v1FardaSaleSummary"></div><div class="v151-wizard-foot"><button class="btn btn-outline" onclick="returnToSaleModalV160()">Voltar ao carrinho</button><button class="btn btn-primary" onclick="confirmFardaCatalogLineV1()">Adicionar ao carrinho</button></div>`);
  state.v1FardaVariacoes=variacoes;
  selectFardaVariacaoV1(id,0);
};
window.selectFardaVariacaoV1=function(id,idx){
  state.v1FardaSelecao=state.v1FardaVariacoes[idx];
  document.querySelectorAll('.v165-uniform-size').forEach(b=>b.classList.remove('selected'));
  document.getElementById(`v1FardaChoice_${idx}`)?.classList.add('selected');
  updateFardaSaleSummaryV1();
};
window.updateFardaSaleSummaryV1=function(){
  const id=$('#v1FardaSaleItem')?.value,v=state.v1FardaSelecao;if(!id||!v)return;
  const qty=Math.min(10,Math.max(1,Number($('#v1FardaSaleQty')?.value||1))),avail=fardaAvailable(id,v.tamanho,v.cor),unit=fardaPrice(id,v.tamanho,v.cor),prod=Math.max(0,qty-avail),h=$('#v1FardaSaleSummary');
  if(h)h.innerHTML=`<div class="alert ${prod?'warn':''}"><strong>${esc(fardaVarLabel(v))}</strong><br>${fmt(unit)} cada · ${avail} disponível(is)${prod?` · ${prod} unidade(s) seguirá(ão) para produção`:''} · Total ${fmt(unit*qty)}</div>`;
};
window.confirmFardaCatalogLineV1=function(){
  const id=$('#v1FardaSaleItem').value,i=(state.catalogItems||[]).find(x=>x.id===id),v=state.v1FardaSelecao;
  if(!i||!v)return appMessage('Selecione um tamanho.');
  const qty=Math.min(10,Math.max(1,Number($('#v1FardaSaleQty')?.value||1))),avail=fardaAvailable(id,v.tamanho,v.cor),unit=fardaPrice(id,v.tamanho,v.cor),prod=Math.max(0,qty-avail);
  state.v160Sale.cart.push({tipo:'farda',catalogoItemId:i.id,modeloFardaId:i.id,nome:i.nome,tipoOperacional:'fardamento',categoriaId:i.categoriaId||null,categoria:i.nome,quantidade:qty,precoUnitarioCentavos:unit,totalCentavos:unit*qty,controleEstoque:'variacoes',permitirProducao:true,metadados:{tamanho:v.tamanho,modelo:v.cor},tamanho:v.tamanho,modelo:v.cor,statusAtendimento:prod?'aguardando_producao':'reservado_estoque'});
  state.v160Sale.payments=[];
  returnToSaleModalV160();
};
window.confirmCatalogLineV160=function(id){
  const i=(state.catalogItems||[]).find(x=>x.id===id);
  if(i&&i.tipoOperacional==='fardamento'&&i.id!==LEGACY_ID)return confirmFardaCatalogLineV1();
  return PREV_CONFIRM_V1(id);
};

/* -------- Venda online gerada pela secretaria: escolher produto, depois tamanho/cor -------- */
const PREV_ADD_ONLINE_V1=window.addOnlineUniformV158;
window.addOnlineUniformV158=function(){
  const novos=novosFardaItensAtivos(),legado=fardaItemById(LEGACY_ID);
  if(!novos.length)return PREV_ADD_ONLINE_V1();
  openModal('Adicionar fardamento',`<div class="fg"><label>Produto</label><select id="v1FardaOnlineProduct" class="fi" onchange="onFardaOnlineProductChangeV1()"><option value="${LEGACY_ID}">${esc(legado?.nome||'Camisa de farda')}</option>${novos.map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></div><div id="v1FardaOnlineHost"></div>`);
  onFardaOnlineProductChangeV1();
};
window.onFardaOnlineProductChangeV1=function(){
  const id=$('#v1FardaOnlineProduct')?.value;
  if(id===LEGACY_ID){closeModal();return PREV_ADD_ONLINE_V1();}
  const i=(state.catalogItems||[]).find(x=>x.id===id),variacoes=fardaVariacoes(i),host=$('#v1FardaOnlineHost');
  if(!host)return;
  if(!variacoes.length){host.innerHTML='<div class="alert">Este produto ainda não tem tamanhos cadastrados.</div>';return;}
  state.v1FardaVariacoes=variacoes;state.v1FardaSelecao=variacoes[0];
  host.innerHTML=`<div class="v165-uniform-sizes">${variacoes.map((v,idx)=>`<button type="button" id="v1FardaOnlineChoice_${idx}" class="v165-uniform-size ${idx===0?'selected':''} ${fardaAvailable(id,v.tamanho,v.cor)<=0?'production':''}" onclick="selectFardaOnlineVariacaoV1(${idx})"><strong>${esc(fardaVarLabel(v))}</strong><span>${fmt(fardaPrice(id,v.tamanho,v.cor))} · ${fardaAvailable(id,v.tamanho,v.cor)>0?`${fardaAvailable(id,v.tamanho,v.cor)} disponível(is)`:'sem estoque · produção'}</span></button>`).join('')}</div><div class="fg"><label>Quantidade</label><input id="v1FardaOnlineQty" class="fi" type="number" min="1" max="10" value="1"></div><button class="btn btn-primary" style="width:100%" onclick="confirmOnlineFardaGenericoV1()">Adicionar ao carrinho</button>`;
};
window.selectFardaOnlineVariacaoV1=function(idx){
  state.v1FardaSelecao=state.v1FardaVariacoes[idx];
  document.querySelectorAll('.v165-uniform-size').forEach(b=>b.classList.remove('selected'));
  document.getElementById(`v1FardaOnlineChoice_${idx}`)?.classList.add('selected');
};
window.confirmOnlineFardaGenericoV1=function(){
  const id=$('#v1FardaOnlineProduct').value,i=(state.catalogItems||[]).find(x=>x.id===id),v=state.v1FardaSelecao;
  if(!i||!v)return appMessage('Selecione um tamanho.');
  const qty=Math.min(10,Math.max(1,Number($('#v1FardaOnlineQty')?.value||1))),unit=fardaPrice(id,v.tamanho,v.cor),prod=Math.max(0,qty-fardaAvailable(id,v.tamanho,v.cor));
  state.v158OnlineSale.cart.push({tipo:'farda',modeloFardaId:i.id,catalogoItemId:i.id,nome:i.nome,tamanho:v.tamanho,modelo:v.cor,quantidade:qty,precoUnitarioCentavos:unit,statusAtendimento:prod?'aguardando_producao':'reservado_estoque',permitirProducao:true});
  closeModal();openModal('Nova venda online','<div id="v158OnlineHost"></div>');document.querySelector('.modal')?.classList.add('v151-modal-wide');renderOnlineStepV158?.();
};
})();
