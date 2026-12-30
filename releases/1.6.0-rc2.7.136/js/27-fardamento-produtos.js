/* Escola Piaget — RC2.7.94
   Fardamento com múltiplos produtos: cadastro no Catálogo (como "evento"), cada produto
   com sua lista de tamanhos e, opcionalmente, cores - cruzadas em variações com preço e
   estoque próprios. O produto legado ("Camisa de farda", item_farda_camisa_padrao) continua
   intocado em 18-uniform-variants.js; este arquivo só cuida de produtos NOVOS.
*/
(function(){
const VERSION='1.6.0-rc2.7.136';
const LEGACY_ID='item_farda_camisa_padrao';

function slugFardaV1(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'produto'}
function novosFardaItens(){return (state.catalogItems||[]).filter(x=>x.tipoOperacional==='fardamento'&&x.id!==LEGACY_ID)}
function novosFardaItensAtivos(){return novosFardaItens().filter(x=>x.ativo!==false)}
function fardaItemById(id){return (state.catalogItems||[]).find(x=>x.id===id)||null}
/* Melhoria 5 do relatório de 29/12: avisar "já encomendado" quando o aluno já tiver um
   pedido_farda pendente (ainda não entregue nem cancelado) do mesmo produto. Só cobre os
   produtos NOVOS (igual ao resto deste arquivo) - a camisa legada não entra. */
const FARDA_STATUS_PENDENTE_V1=['aguardando_producao','reservado_estoque','pronto_retirada'];
async function fardaPedidosPendentesV1(alunoId,itemId){
  if(!alunoId||!itemId)return [];
  try{
    const snap=await db.collection('pedidos_farda').where('alunoId','==',alunoId).where('modeloFardaId','==',itemId).limit(20).get();
    return snap.docs.map(d=>({id:d.id,...d.data()})).filter(o=>FARDA_STATUS_PENDENTE_V1.includes(o.statusAtendimento));
  }catch(e){console.warn('farda-ja-encomendado-v1',e);return []}
}
function fardaJaEncomendadoHtmlV1(pedidos){
  if(!pedidos.length)return '';
  const linhas=pedidos.map(o=>`${esc(fardaVarLabel({tamanho:o.tamanho,cor:o.modelo}))} · ${esc(typeof statusLabelV151==='function'?statusLabelV151(o.statusAtendimento):o.statusAtendimento)}`).join('<br>');
  return `<div class="alert warn">⚠ Este aluno já tem pedido pendente deste produto:<br>${linhas}</div>`;
}
async function renderFardaJaEncomendadoV1(hostId,alunoId,itemId){
  const host=$(`#${hostId}`);if(!host)return;
  const pedidos=await fardaPedidosPendentesV1(alunoId,itemId);
  const hostAgora=$(`#${hostId}`);if(!hostAgora)return;
  hostAgora.innerHTML=fardaJaEncomendadoHtmlV1(pedidos);
}
function fardaTamanhos(item){return Array.isArray(item?.tamanhosInfantis)?item.tamanhosInfantis.map(x=>String(x).trim()).filter(Boolean):[]}
function fardaCores(item){return Array.isArray(item?.cores)?item.cores.map(x=>String(x).trim()).filter(Boolean):[]}
function fardaVariacoes(item){const tam=fardaTamanhos(item),cores=fardaCores(item);return cores.length?tam.flatMap(t=>cores.map(c=>({tamanho:t,cor:c}))):tam.map(t=>({tamanho:t,cor:''}))}
function fardaStock(produtoId,tamanho,cor=''){return typeof uniformStockDocV120==='function'?uniformStockDocV120(produtoId,tamanho,cor):(state.inventory||[]).find(x=>x.id===uniformStockIdV120(produtoId,tamanho,cor))}
function fardaPrice(produtoId,tamanho,cor=''){return Math.max(0,Number(fardaStock(produtoId,tamanho,cor)?.precoCentavos||0))}
function fardaAvailable(produtoId,tamanho,cor=''){const s=fardaStock(produtoId,tamanho,cor);return s?.configurado?(typeof stockAvailableV120==='function'?stockAvailableV120(s):Math.max(0,Number(s.quantidadeFisica||0)-Number(s.quantidadeReservada||0))):0}
function fardaVarLabel(v){return v.cor?`${sizeLabelV1(v.tamanho)} · ${v.cor}`:sizeLabelV1(v.tamanho)}
function fardaCoresDistintas(variacoes){return [...new Set(variacoes.map(v=>v.cor).filter(Boolean))]}
function fardaVariacoesPorCor(variacoes,cor){return cor?variacoes.filter(v=>v.cor===cor):variacoes}
function fardaColorChipsHtmlV1(cores,onclickFn){
  if(cores.length<=1)return '';
  return `<div class="v165-uniform-colors">${cores.map((c,idx)=>`<button type="button" class="v165-uniform-color ${idx===0?'selected':''}" onclick="${onclickFn}(${idx})">${esc(c)}</button>`).join('')}</div>`;
}
/* Agrupa tamanhos em blocos (Infantil/Juvenil, Adulto, Baby Look), como a camisa legada
   já faz na venda online (18-uniform-variants.js). Baby Look é reconhecido tanto pelo
   sufixo no próprio tamanho ("M Baby Look", usado pelos produtos novos) quanto pelo campo
   cor==='feminino' (usado pela camisa legada, que não guarda "Baby Look" no tamanho). */
function fardaSizeGroupV1(v){
  const cor=String(v.cor||'').toLowerCase();
  if(cor==='feminino')return 'baby_look';
  if(cor==='masculino')return 'adulto';
  const tam=String(v.tamanho||'').trim();
  if(/baby *look/i.test(tam))return 'baby_look';
  if(/^0*\d{1,2}(\s*anos?)?$/i.test(tam))return 'juvenil';
  return 'adulto';
}
const FARDA_GROUP_LABELS_V1={juvenil:'Infantil / Juvenil',adulto:'Adulto',baby_look:'Baby Look'};
const FARDA_GROUP_ORDER_V1=['juvenil','adulto','baby_look'];
/* Melhoria 5: usa o mapa pré-carregado (state.v1FardaPendenteFabricaMapa) de pedidos à
   fábrica em aberto por variação - carregado de forma assíncrona (ver
   fardaPendenteFabricaPorVariacaoV1) e aplicado aqui de forma síncrona, já que a grade de
   tamanhos é montada toda de uma vez. Sem previsão de chegada: o pedido à fábrica não guarda
   essa data hoje, então o aviso fica só com o texto, sem data. */
function fardaJaEncomendadoFabricaV1(pid,v){
  const mapa=state.v1FardaPendenteFabricaMapa;
  if(!mapa)return false;
  return (mapa.get(estoqueIdealKeyV1(pid,v.tamanho,v.cor||''))||0)>0;
}
window.fardaJaEncomendadoFabricaV1=fardaJaEncomendadoFabricaV1;
function fardaSizeButtonHtmlV1(id,v,idx,choicePrefix,selectFn){
  const avail=fardaAvailable(id,v.tamanho,v.cor),semEstoque=avail<=0,jaEncomendado=semEstoque&&fardaJaEncomendadoFabricaV1(id,v),bloqueado=semEstoque&&!podeEncomendarFardaV1(fardaItemById(id));
  if(bloqueado)return `<button type="button" id="${choicePrefix}_${idx}" class="v165-uniform-size disabled" disabled><strong>${esc(sizeLabelV1(v.tamanho))}</strong><span>${fmt(fardaPrice(id,v.tamanho,v.cor))} · esgotado, não aceita pedido</span></button>`;
  return `<button type="button" id="${choicePrefix}_${idx}" class="v165-uniform-size ${semEstoque?'production':''}" onclick="${selectFn}(${idx})"><strong>${esc(sizeLabelV1(v.tamanho))}</strong><span>${fmt(fardaPrice(id,v.tamanho,v.cor))} · ${avail>0?`${avail} disponível(is)`:jaEncomendado?'já encomendado à fábrica':'sem estoque · produção'}</span></button>`;
}
function fardaSizeGridHtmlV1(id,variacoesFiltradas,choicePrefix,selectFn){
  const withIdx=variacoesFiltradas.map((v,idx)=>({v,idx}));
  const grupos=FARDA_GROUP_ORDER_V1.map(g=>({label:FARDA_GROUP_LABELS_V1[g],items:withIdx.filter(x=>fardaSizeGroupV1(x.v)===g)})).filter(g=>g.items.length);
  if(grupos.length<=1)return `<div class="v165-uniform-sizes">${withIdx.map(({v,idx})=>fardaSizeButtonHtmlV1(id,v,idx,choicePrefix,selectFn)).join('')}</div>`;
  return grupos.map(g=>`<div class="v165-uniform-group"><div class="v165-uniform-group-head"><strong>${esc(g.label)}</strong></div><div class="v165-uniform-sizes">${g.items.map(({v,idx})=>fardaSizeButtonHtmlV1(id,v,idx,choicePrefix,selectFn)).join('')}</div></div>`).join('');
}

/* -------- Cadastro básico do produto (nome, categoria, canais, tamanhos, cores) -------- */
function categoriaOptionsV1(selected){return (state.catalogCategories||[]).filter(x=>x.ativo!==false).map(x=>`<option value="${esc(x.id)}" ${x.id===selected?'selected':''}>${esc(x.nome||x.id)}</option>`).join('')}

/* Modelo antigo (descontinuado): mesmo critério usado em isModeloAntigoV1 (14-catalog-sales.js,
   não exposto em window) e no servidor (catalogIsModeloAntigo, server/_utils.js). Modelo antigo
   nunca aceita produção sob encomenda - só pode vender o que resta em estoque -, por isso o
   toggle "aceita pedido sem estoque" fica travado em desligado e nem aparece clicável. */
function isModeloAntigoFardaV1(item){
  if(!item)return false;
  if(item.id===LEGACY_ID)return true;
  const nome=String(item.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return /modelo\s*antigo/.test(nome);
}
function podeEncomendarFardaV1(item){
  if(isModeloAntigoFardaV1(item))return false;
  return item?.permitirProducaoSemEstoque!==false;
}
window.isModeloAntigoFardaV1=isModeloAntigoFardaV1;
window.podeEncomendarFardaV1=podeEncomendarFardaV1;

function fotoFardaHtmlV1(item){
  const antigo=isModeloAntigoFardaV1(item);
  return `<div class="card" style="margin-top:14px"><div class="card-head"><div class="card-title">Foto do modelo</div></div><div class="card-body">
    <p class="muted" style="margin-top:0">Aparece na página pública de fardamento, para o responsável ver o que está comprando.</p>
    ${item.fotoUrl?`<img src="${esc(item.fotoUrl)}" alt="${esc(item.nome||'')}" style="max-width:220px;max-height:220px;object-fit:cover;border-radius:10px;display:block;margin-bottom:10px">`:''}
    <input type="file" id="v1FardaFotoInput" accept="image/png,image/jpeg,image/webp" style="margin-bottom:10px">
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn btn-outline" onclick="uploadFotoFardaV1('${esc(item.id)}')">${item.fotoUrl?'Trocar foto':'Enviar foto'}</button>
      ${item.fotoUrl?`<button class="btn btn-outline" style="color:var(--vermelho,#c0392b);border-color:var(--vermelho,#c0392b)" onclick="removerFotoFardaV1('${esc(item.id)}')">Remover foto</button>`:''}
    </div>
  </div></div>
  ${antigo?'<div class="alert" style="margin-top:12px">Este produto é tratado como <strong>modelo antigo</strong> (nome contém "Modelo Antigo", ou é a camisa legada): ele nunca aceita produção sob encomenda, mesmo com estoque zerado - só pode vender o que já resta em estoque.</div>':''}`;
}

window.openFardaProdutoEditorV1=async function(id='',prefill={}){
  const existing=id?fardaItemById(id):null;
  if(id&&!existing)return appMessage('Produto de fardamento não encontrado.');
  const i=existing||{nome:prefill.nome||'',categoriaId:prefill.categoriaId||(state.catalogCategories||[]).find(x=>x.id==='cat_fardamento')?.id||'',ativo:true,canais:{secretariaPresencial:true,secretariaOnline:true,portalResponsavel:true},tamanhosInfantis:[],cores:[],permitirProducaoSemEstoque:true};
  const [realReservado,estoqueIdeal]=id?await Promise.all([realReservadoPorVariacaoFardaV1(id),window.estoqueIdealStatusV1()]):[null,null];
  const c=i.canais||{},antigo=isModeloAntigoFardaV1(i);
  openModal(id?`Editar produto de farda — ${esc(i.nome||'')}`:'Novo produto de farda',`
    <div class="v160-editor-grid">
      <div class="fg"><label>Nome do produto</label><input id="v1FardaNome" class="fi" value="${esc(i.nome||'')}" placeholder="Ex: Camisa regata"></div>
      <div class="fg"><label>Categoria</label><select id="v1FardaCategoria" class="fi">${categoriaOptionsV1(i.categoriaId)}</select></div>
    </div>
    <div class="v160-editor-grid">
      <div class="fg"><label>Tamanhos (separados por vírgula)</label><input id="v1FardaTamanhos" class="fi" value="${esc(fardaTamanhos(i).join(', '))}" placeholder="Ex: P, M, G, GG"></div>
      <div class="fg"><label>Cores (opcional, separadas por vírgula)</label><input id="v1FardaCores" class="fi" value="${esc(fardaCores(i).join(', '))}" placeholder="Ex: Branco, Azul"></div>
    </div>
    <div class="fg"><label>Breve explicação (aparece para o responsável na página pública)</label><textarea id="v1FardaDescricao" class="fi" rows="2" placeholder="Ex: Camisa polo mais premium, modelo elegante da escola.">${esc(i.descricao||'')}</textarea></div>
    <div class="v160-channel-grid">
      <label class="switch-line"><span>Ativo</span><input id="v1FardaAtivo" type="checkbox" ${i.ativo!==false?'checked':''}></label>
      <label class="switch-line"><span>Venda presencial</span><input id="v1FardaChPres" type="checkbox" ${c.secretariaPresencial!==false?'checked':''}></label>
      <label class="switch-line"><span>Venda online (link da secretaria)</span><input id="v1FardaChOnline" type="checkbox" ${c.secretariaOnline!==false?'checked':''}></label>
      <label class="switch-line"><span>Página pública / Meu Piaget</span><input id="v1FardaChPortal" type="checkbox" ${c.portalResponsavel===true?'checked':''}></label>
      <label class="switch-line" title="${antigo?'Modelo antigo nunca aceita produção sob encomenda.':''}"><span>Aceita pedido sem estoque (produção sob encomenda)</span><input id="v1FardaPermiteEncomenda" type="checkbox" ${(!antigo&&i.permitirProducaoSemEstoque!==false)?'checked':''} ${antigo?'disabled':''}></label>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:14px" onclick="saveFardaProdutoBasicoV1('${id}')">${id?'Salvar dados do produto':'Criar produto'}</button>
    ${id?fotoFardaHtmlV1(i):''}
    ${id?fardaVariacoesHtmlV1(i,realReservado,estoqueIdeal):'<div class="alert" style="margin-top:12px">Depois de criar, você configura o preço e o estoque de cada tamanho/cor.</div>'}
  `);
  document.querySelector('.modal')?.classList.add('v165-uniform-admin-modal');
};

window.uploadFotoFardaV1=async function(itemId){
  const input=$('#v1FardaFotoInput'),file=input?.files?.[0];
  if(!file)return appMessage('Escolha um arquivo de imagem.');
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))return appMessage('Envie uma imagem JPEG, PNG ou WebP.');
  if(file.size>3*1024*1024)return appMessage('Imagem muito grande (máximo 3 MB).');
  try{
    const fotoBase64=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||'').split(',')[1]||'');r.onerror=reject;r.readAsDataURL(file)});
    await window.PiagetFamilyV167.staffApiV167('/api/operacoes?modulo=upload-foto-fardamento',{itemId,mimeType:file.type,fotoBase64});
    await loadCore(true);
    toast('Foto enviada.');
    openFardaProdutoEditorV1(itemId);
  }catch(e){appMessage(e.message||'Não foi possível enviar a imagem.')}
};
window.removerFotoFardaV1=async function(itemId){
  try{
    await window.PiagetFamilyV167.staffApiV167('/api/operacoes?modulo=upload-foto-fardamento',{acao:'remover',itemId});
    await loadCore(true);
    toast('Foto removida.');
    openFardaProdutoEditorV1(itemId);
  }catch(e){appMessage(e.message||'Não foi possível remover a imagem.')}
};

window.saveFardaProdutoBasicoV1=async function(id=''){
  const nome=$('#v1FardaNome').value.trim();
  if(!nome)return appMessage('Informe o nome do produto.');
  const categoriaId=$('#v1FardaCategoria').value;
  if(!categoriaId)return appMessage('Selecione uma categoria.');
  const tamanhos=String($('#v1FardaTamanhos').value||'').split(',').map(x=>x.trim()).filter(Boolean);
  if(!tamanhos.length)return appMessage('Informe ao menos um tamanho.');
  const cores=String($('#v1FardaCores').value||'').split(',').map(x=>x.trim()).filter(Boolean);
  const descricao=String($('#v1FardaDescricao')?.value||'').trim();
  const ativo=$('#v1FardaAtivo').checked,now=nowIso();
  const permitirProducaoSemEstoque=isModeloAntigoFardaV1({id,nome})?false:($('#v1FardaPermiteEncomenda')?.checked!==false);
  const ref=id?db.collection('catalogo_itens').doc(id):db.collection('catalogo_itens').doc(`fardamento_${slugFardaV1(nome)}_${Date.now().toString(36)}`);
  const data={
    id:ref.id,nome,descricao,categoriaId,tipoOperacional:'fardamento',
    precoCentavos:null,precoAdultoCentavos:null,precoPorVariacao:true,precoEditavel:false,
    controleEstoque:'variacoes',tamanhosInfantis:tamanhos,tamanhosAdultos:[],cores,generoAdulto:false,
    permitirProducaoSemEstoque,ativo,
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
function fardaLowStockBadgeV1(ideal){
  if(!ideal||ideal.faltam<=0)return'';
  return ` <span class="badge b-yellow" title="Projetado depois de entregar o que já foi comprado e receber o que já está pedido à fábrica: ${ideal.projetado} (mínimo ${ideal.minimo})">⚠ peça mais ${ideal.faltam} à fábrica</span>`;
}
/* quantidadeReservada guardado em estoques pode estar desatualizado (entregas antigas que
   não liberaram a reserva - corrigido na RC2.7.97, mas não retroativo). Recalcula a reserva
   "de verdade" a partir dos pedidos_farda ainda com estoqueReservado verdadeiro, para não
   travar a secretaria editando estoque com um número que não corresponde a nenhum pedido real. */
async function realReservadoPorVariacaoFardaV1(produtoId){
  const map=new Map(),key=(t,c)=>`${String(t||'').toUpperCase()}|${String(c||'').toLowerCase()}`;
  try{
    const raw=typeof window.allCollectionRowsV221==='function'?await window.allCollectionRowsV221('pedidos_farda',500):(await db.collection('pedidos_farda').where('estoqueReservado','==',true).limit(500).get()).docs.map(d=>d.data());
    for(const o of raw){
      if(!o||!o.estoqueReservado)continue;
      if((o.modeloFardaId||'')!==produtoId)continue;
      if(['entregue','cancelado'].includes(o.statusAtendimento))continue;
      const kk=key(o.tamanho,o.modelo||'');
      map.set(kk,(map.get(kk)||0)+Math.max(0,Number(o.quantidadeReservadaEstoque??o.quantidade??1)));
    }
  }catch(e){}
  return map;
}
function fardaVarRowV1(produtoId,v,realReservado,estoqueIdeal){
  const s=fardaStock(produtoId,v.tamanho,v.cor)||{},physical=Number(s.quantidadeFisica||0),reserved=realReservado?.get(`${String(v.tamanho||'').toUpperCase()}|${String(v.cor||'').toLowerCase()}`)??Number(s.quantidadeReservada||0),p=fardaPrice(produtoId,v.tamanho,v.cor),ideal=estoqueIdeal?.get(window.estoqueIdealKeyV1(produtoId,v.tamanho,v.cor));
  return `<tr><td><strong>${esc(fardaVarLabel(v))}</strong>${fardaLowStockBadgeV1(ideal)}</td><td><input class="fi v1FardaPriceInput" value="${(p/100).toFixed(2).replace('.',',')}" data-tamanho="${esc(v.tamanho)}" data-cor="${esc(v.cor)}"></td><td><input class="fi v1FardaStockInput" type="number" min="${reserved}" value="${physical}" data-tamanho="${esc(v.tamanho)}" data-cor="${esc(v.cor)}"></td><td>${reserved}</td><td><strong>${Math.max(0,physical-reserved)}</strong></td><td><input class="fi v1FardaMinInput" type="number" min="0" value="${Number(s.estoqueMinimo||0)}" data-tamanho="${esc(v.tamanho)}" data-cor="${esc(v.cor)}" style="max-width:90px"></td></tr>`;
}
function fardaVariacoesHtmlV1(item,realReservado,estoqueIdeal){
  const variacoes=fardaVariacoes(item);
  if(!variacoes.length)return '';
  return `<div class="card" style="margin-top:14px"><div class="card-head"><div class="card-title">Preço e estoque por variação</div></div><div class="card-body"><div class="table-wrap" style="border:0"><table><thead><tr><th>Variação</th><th>Preço</th><th>Físico</th><th>Reservado</th><th>Disponível</th><th>Estoque mínimo</th></tr></thead><tbody>${variacoes.map(v=>fardaVarRowV1(item.id,v,realReservado,estoqueIdeal)).join('')}</tbody></table></div>
  <p class="muted" style="margin-top:8px">Quando o disponível chegar no mínimo, use "Pedidos à fábrica" no topo do Catálogo para repor o estoque.</p>
  <button class="btn btn-primary" style="width:100%;margin-top:12px" onclick="saveFardaVariacoesV1('${esc(item.id)}')">Salvar preço e estoque</button>
  <button class="btn btn-outline" style="width:100%;margin-top:8px;color:var(--vermelho,#c0392b);border-color:var(--vermelho,#c0392b)" onclick="resetFardaLegadoV1('${esc(item.id)}','${esc(item.nome||'')}')">Zerar "${esc(item.nome||'')}" (começar do zero)</button>
  </div></div>`;
}
window.saveFardaVariacoesV1=async function(produtoId){
  const item=fardaItemById(produtoId);if(!item)return appMessage('Produto não encontrado.');
  const variacoes=fardaVariacoes(item),now=nowIso(),batch=db.batch(),realReservado=await realReservadoPorVariacaoFardaV1(produtoId);
  for(const v of variacoes){
    const pInput=[...document.querySelectorAll('.v1FardaPriceInput')].find(x=>x.dataset.tamanho===v.tamanho&&x.dataset.cor===v.cor),
          qInput=[...document.querySelectorAll('.v1FardaStockInput')].find(x=>x.dataset.tamanho===v.tamanho&&x.dataset.cor===v.cor),
          mInput=[...document.querySelectorAll('.v1FardaMinInput')].find(x=>x.dataset.tamanho===v.tamanho&&x.dataset.cor===v.cor),
          p=parseBRL(pInput?.value||''),physical=Math.max(0,Number(qInput?.value||0)),minimo=Math.max(0,Number(mInput?.value||0)),
          reserved=realReservado.get(`${String(v.tamanho||'').toUpperCase()}|${String(v.cor||'').toLowerCase()}`)||0;
    if(p<=0)return appMessage(`${fardaVarLabel(v)}: informe um preço válido.`);
    if(physical<reserved)return appMessage(`${fardaVarLabel(v)}: há ${reserved} unidade(s) reservada(s) para pedido(s) real(is) ainda não entregues; o estoque físico não pode ser menor que isso.`);
    const sid=uniformStockIdV120(produtoId,v.tamanho,v.cor);
    batch.set(db.collection('estoques').doc(sid),{id:sid,produtoId,tipo:'farda',modeloFardaId:produtoId,variacaoKey:uniformVariationKeyV120(produtoId,v.tamanho,v.cor),tamanho:v.tamanho,modelo:v.cor,configurado:true,quantidadeFisica:physical,quantidadeReservada:reserved,estoqueMinimo:minimo,precoCentavos:p,nome:item.nome,atualizadoEm:now},{merge:true});
  }
  await batch.commit();
  await audit?.('fardamento_variacoes_atualizadas',{produto:item.nome,produtoId});
  await loadCore();closeModal();renderProdutos?.('catalogo');toast('Preço e estoque atualizados.');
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
  state.v1FardaVariacoes=variacoes;
  state.v1FardaCores=fardaCoresDistintas(variacoes);
  state.v1FardaCorAtual=state.v1FardaCores[0]||'';
  openModal(`Adicionar ${esc(i.nome)}`,`<input id="v1FardaSaleItem" type="hidden" value="${esc(id)}"><div id="v1FardaJaEncomendado"></div>${fardaColorChipsHtmlV1(state.v1FardaCores,'selectFardaCorV1')}<div id="v1FardaSizeGrid"></div><div class="fg"><label>Quantidade</label><input id="v1FardaSaleQty" class="fi" type="number" min="1" max="10" value="1" oninput="updateFardaSaleSummaryV1()"></div><div id="v1FardaSaleSummary"></div><div class="v151-wizard-foot"><button class="btn btn-outline" onclick="returnToSaleModalV160()">Voltar ao carrinho</button><button class="btn btn-primary" onclick="confirmFardaCatalogLineV1()">Adicionar ao carrinho</button></div>`);
  renderFardaSizeGridV1(id);
  renderFardaJaEncomendadoV1('v1FardaJaEncomendado',state.v160Sale?.student?.id,id);
  fardaPendenteFabricaPorVariacaoV1().then(mapa=>{
    state.v1FardaPendenteFabricaMapa=mapa;
    if($('#v1FardaSaleItem')?.value===id)refreshFardaSizeGridLabelsV1(id);
  }).catch(e=>console.warn('farda-pendente-fabrica-v1',e));
};
window.selectFardaCorV1=function(idx){
  state.v1FardaCorAtual=state.v1FardaCores[idx]||'';
  document.querySelectorAll('.v165-uniform-color').forEach((b,i)=>b.classList.toggle('selected',i===idx));
  renderFardaSizeGridV1($('#v1FardaSaleItem').value);
};
function renderFardaSizeGridV1(id){
  const host=$('#v1FardaSizeGrid');if(!host)return;
  const filtradas=fardaVariacoesPorCor(state.v1FardaVariacoes,state.v1FardaCorAtual);
  state.v1FardaVariacoesFiltradas=filtradas;
  host.innerHTML=fardaSizeGridHtmlV1(id,filtradas,'v1FardaChoice','selectFardaVariacaoV1');
  selectFardaVariacaoV1(0);
}
/* Reaplica os rótulos sem voltar a seleção para o índice 0 - usado quando o mapa de pedidos
   à fábrica em aberto termina de carregar depois que a secretaria já escolheu um tamanho. */
function refreshFardaSizeGridLabelsV1(id){
  const host=$('#v1FardaSizeGrid');if(!host)return;
  const filtradas=state.v1FardaVariacoesFiltradas||[];
  host.innerHTML=fardaSizeGridHtmlV1(id,filtradas,'v1FardaChoice','selectFardaVariacaoV1');
  const atual=state.v1FardaSelecao,selIdx=atual?filtradas.findIndex(v=>v.tamanho===atual.tamanho&&v.cor===atual.cor):0;
  selectFardaVariacaoV1(selIdx>=0?selIdx:0);
}
window.selectFardaVariacaoV1=function(idx){
  state.v1FardaSelecao=state.v1FardaVariacoesFiltradas[idx];
  document.querySelectorAll('#v1FardaSizeGrid .v165-uniform-size').forEach(b=>b.classList.remove('selected'));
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
  if(avail<=0&&!podeEncomendarFardaV1(i))return appMessage(`${i.nome} (${fardaVarLabel(v)}) está esgotado e não aceita mais pedidos.`);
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
  openModal('Adicionar fardamento',`<div class="fg"><label>Produto</label><select id="v1FardaOnlineProduct" class="fi" onchange="onFardaOnlineProductChangeV1()">${novos.map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}<option value="${LEGACY_ID}">${esc(legado?.nome||'Camisa de farda')}</option></select></div><div id="v1FardaOnlineHost"></div>`);
  onFardaOnlineProductChangeV1();
};
window.onFardaOnlineProductChangeV1=function(){
  const id=$('#v1FardaOnlineProduct')?.value;
  if(id===LEGACY_ID){closeModal();return PREV_ADD_ONLINE_V1();}
  const i=(state.catalogItems||[]).find(x=>x.id===id),variacoes=fardaVariacoes(i),host=$('#v1FardaOnlineHost');
  if(!host)return;
  if(!variacoes.length){host.innerHTML='<div class="alert">Este produto ainda não tem tamanhos cadastrados.</div>';return;}
  state.v1FardaVariacoes=variacoes;
  state.v1FardaCores=fardaCoresDistintas(variacoes);
  state.v1FardaCorAtual=state.v1FardaCores[0]||'';
  host.innerHTML=`${fardaColorChipsHtmlV1(state.v1FardaCores,'selectFardaOnlineCorV1')}<div id="v1FardaOnlineSizeGrid"></div><div class="fg"><label>Quantidade</label><input id="v1FardaOnlineQty" class="fi" type="number" min="1" max="10" value="1"></div><button class="btn btn-primary" style="width:100%" onclick="confirmOnlineFardaGenericoV1()">Adicionar ao carrinho</button>`;
  renderFardaOnlineSizeGridV1(id);
};
window.selectFardaOnlineCorV1=function(idx){
  state.v1FardaCorAtual=state.v1FardaCores[idx]||'';
  document.querySelectorAll('#v1FardaOnlineHost .v165-uniform-color').forEach((b,i)=>b.classList.toggle('selected',i===idx));
  renderFardaOnlineSizeGridV1($('#v1FardaOnlineProduct').value);
};
function renderFardaOnlineSizeGridV1(id){
  const host=$('#v1FardaOnlineSizeGrid');if(!host)return;
  const filtradas=fardaVariacoesPorCor(state.v1FardaVariacoes,state.v1FardaCorAtual);
  state.v1FardaVariacoesFiltradas=filtradas;
  host.innerHTML=fardaSizeGridHtmlV1(id,filtradas,'v1FardaOnlineChoice','selectFardaOnlineVariacaoV1');
  selectFardaOnlineVariacaoV1(0);
}
window.selectFardaOnlineVariacaoV1=function(idx){
  state.v1FardaSelecao=state.v1FardaVariacoesFiltradas[idx];
  document.querySelectorAll('#v1FardaOnlineSizeGrid .v165-uniform-size').forEach(b=>b.classList.remove('selected'));
  document.getElementById(`v1FardaOnlineChoice_${idx}`)?.classList.add('selected');
};
window.confirmOnlineFardaGenericoV1=function(){
  const id=$('#v1FardaOnlineProduct').value,i=(state.catalogItems||[]).find(x=>x.id===id),v=state.v1FardaSelecao;
  if(!i||!v)return appMessage('Selecione um tamanho.');
  const avail=fardaAvailable(id,v.tamanho,v.cor);
  if(avail<=0&&!podeEncomendarFardaV1(i))return appMessage(`${i.nome} (${fardaVarLabel(v)}) está esgotado e não aceita mais pedidos.`);
  const qty=Math.min(10,Math.max(1,Number($('#v1FardaOnlineQty')?.value||1))),unit=fardaPrice(id,v.tamanho,v.cor),prod=Math.max(0,qty-avail);
  state.v158OnlineSale.cart.push({tipo:'farda',modeloFardaId:i.id,catalogoItemId:i.id,nome:i.nome,tamanho:v.tamanho,modelo:v.cor,quantidade:qty,precoUnitarioCentavos:unit,statusAtendimento:prod?'aguardando_producao':'reservado_estoque',permitirProducao:true});
  closeModal();openModal('Nova venda online','<div id="v158OnlineHost"></div>');document.querySelector('.modal')?.classList.add('v151-modal-wide');renderOnlineStepV158?.();
};

/* -------- Pedido à fábrica (reposição independente, por produto/variação) --------
   Decisão do usuário: reposição de estoque é livre, decidida pela secretaria com base
   num estoque mínimo configurado em cada variação (campo "Estoque mínimo" acima) - nunca
   mais automática a partir do que os alunos foram comprando. Um único pedido à fábrica
   pode juntar linhas de produtos/variações diferentes (legado "Camisa de farda" incluso).
   Mora no Catálogo, perto de "+ Produto de farda", não mais em Pedidos. */
function fardaStockProdutoId(it){return it&&it.id===LEGACY_ID?(it.legacyUniformModelId||'camisa_padrao'):it?.id}
function fardaItemVariacoesGenerico(it){
  if(it&&it.id===LEGACY_ID){
    const child=(Array.isArray(it.tamanhosInfantis)&&it.tamanhosInfantis.length)?it.tamanhosInfantis:['4','6','8','10','12','14'];
    const adult=(Array.isArray(it.tamanhosAdultos)&&it.tamanhosAdultos.length)?it.tamanhosAdultos:['P','M','G','GG','XGG'];
    return [...child.map(t=>({tamanho:t,cor:''})),...adult.map(t=>({tamanho:t,cor:'feminino'})),...adult.map(t=>({tamanho:t,cor:'masculino'}))];
  }
  return fardaVariacoes(it);
}
function fardaVarLabelGeneric(v){
  if(!v.cor)return sizeLabelV1(v.tamanho);
  const corLabel=v.cor==='feminino'?'Feminino / Baby Look':v.cor==='masculino'?'Masculino':v.cor;
  return `${sizeLabelV1(v.tamanho)} · ${corLabel}`;
}
function allFardaItensParaFabrica(){return (state.catalogItems||[]).filter(x=>x.tipoOperacional==='fardamento'&&!x.substituidoPor&&(x.ativo!==false||x.id===LEGACY_ID))}
/* "Estoque ideal": projeta, por variação, o estoque depois de entregar tudo que já foi
   comprado (pago e ainda não entregue) e de receber tudo que já está pedido à fábrica
   (pendente/parcial). Se isso ficar abaixo do "Estoque mínimo" configurado, avisa quantas
   unidades a mais pedir à fábrica para fechar a conta - sem repetir o que já foi pedido. */
const estoqueIdealKeyV1=(pid,t,c)=>`${pid}::${String(t||'').toUpperCase()}::${String(c||'').toLowerCase()}`;
window.estoqueIdealKeyV1=estoqueIdealKeyV1;
/* Melhoria 5 do relatório pendente de 29/12 (segunda rodada): quando uma variação está sem
   estoque mas já existe pedido à fábrica em aberto (pendente/parcial) cobrindo ela, avisar
   "já encomendado à fábrica" em vez de só "sem estoque · produção" - usa a mesma correlação
   produto+tamanho+cor já usada pelo estoque ideal, só que sem cruzar com os pedidos_farda. */
async function fardaPendenteFabricaPorVariacaoV1(){
  const catalogById=new Map((state.catalogItems||[]).map(x=>[x.id,x])),pendenteFabrica=new Map();
  const pedidosFabricaSnap=await db.collection('pedidos_fabrica').limit(300).get();
  for(const d of pedidosFabricaSnap.docs){
    const p=d.data();
    if(!['pendente','parcial'].includes(p.status))continue;
    for(const it of (p.itens||[])){
      const restante=Math.max(0,Number(it.quantidadePedida||0)-Number(it.quantidadeRecebida||0));
      if(restante<=0)continue;
      const catalogItem=catalogById.get(it.catalogoItemId),pid=catalogItem?fardaStockProdutoId(catalogItem):it.catalogoItemId;
      const k=estoqueIdealKeyV1(pid,it.tamanho,it.cor||'');
      pendenteFabrica.set(k,(pendenteFabrica.get(k)||0)+restante);
    }
  }
  return pendenteFabrica;
}
window.fardaPendenteFabricaPorVariacaoV1=fardaPendenteFabricaPorVariacaoV1;
window.estoqueIdealStatusV1=async function(){
  const itens=allFardaItensParaFabrica();
  const [pedidosFarda,pendenteFabrica]=await Promise.all([
    typeof window.allCollectionRowsV221==='function'?window.allCollectionRowsV221('pedidos_farda',1000):db.collection('pedidos_farda').get().then(s=>s.docs.map(d=>d.data())),
    fardaPendenteFabricaPorVariacaoV1()
  ]);
  const obrigacoes=new Map();
  for(const o of (pedidosFarda||[])){
    if(!o||o.legado)continue;
    if(['entregue','cancelado'].includes(o.statusAtendimento))continue;
    if(!['pago','pago_com_saldo'].includes(o.statusPagamento))continue;
    const pid=o.modeloFardaId||'camisa_padrao',k=estoqueIdealKeyV1(pid,o.tamanho,o.modelo||'');
    obrigacoes.set(k,(obrigacoes.get(k)||0)+Math.max(0,Number(o.quantidade||1)));
  }
  const result=new Map();
  for(const it of itens){
    const pid=fardaStockProdutoId(it);
    for(const v of fardaItemVariacoesGenerico(it)){
      const k=estoqueIdealKeyV1(pid,v.tamanho,v.cor||''),s=fardaStock(pid,v.tamanho,v.cor)||{},minimo=Number(s.estoqueMinimo||0);
      if(minimo<=0)continue;
      const fisico=Number(s.quantidadeFisica||0),obrig=obrigacoes.get(k)||0,chegando=pendenteFabrica.get(k)||0,projetado=fisico-obrig+chegando,faltam=Math.max(0,minimo-projetado);
      result.set(k,{minimo,fisico,obrigacoes:obrig,chegando,projetado,faltam});
    }
  }
  return result;
};
/* -------- Alerta de estoque ideal ao entrar no sistema --------
   Pedido do usuário: aparecer sozinho ao entrar no sistema quando alguma variação de
   fardamento projeta ficar abaixo do estoque mínimo. Some quando a secretaria faz o
   pedido à fábrica (a projeção melhora sozinha, sem precisar de nada especial aqui) ou
   quando ela aperta "Não avisar mais" - que fica lembrado só até a falta aumentar de novo. */
const ESTOQUE_IDEAL_DISMISS_KEY_V1='piaget_estoque_ideal_dismissido_v1';
function estoqueIdealDismissedV1(){try{return JSON.parse(localStorage.getItem(ESTOQUE_IDEAL_DISMISS_KEY_V1)||'{}')}catch(e){return{}}}
function estoqueIdealSetDismissedV1(map){try{localStorage.setItem(ESTOQUE_IDEAL_DISMISS_KEY_V1,JSON.stringify(map))}catch(e){}}
window.dismissEstoqueIdealAlertaV1=function(key){
  const dismissed=estoqueIdealDismissedV1(),row=document.querySelector(`[data-estoque-ideal-key="${CSS.escape(key)}"]`),faltam=Number(row?.dataset.faltam||0);
  dismissed[key]=faltam;estoqueIdealSetDismissedV1(dismissed);row?.remove();
  if(!document.querySelector('[data-estoque-ideal-key]'))closeModal();
};
window.checkEstoqueIdealAlertaV1=async function(){
  if(!['secretaria','gestao','admin'].includes(state.user?.perfil))return;
  try{
    const status=await window.estoqueIdealStatusV1(),dismissed=estoqueIdealDismissedV1(),itensPorId=new Map((state.catalogItems||[]).map(x=>[fardaStockProdutoId(x),x]));
    const linhas=[...status.entries()].filter(([k,v])=>v.faltam>0&&Number(dismissed[k]||0)<v.faltam).sort((a,b)=>b[1].faltam-a[1].faltam);
    if(!linhas.length)return;
    const html=`<div class="alert warn">Essas variações de fardamento devem ficar abaixo do estoque mínimo mesmo somando o que já está pedido à fábrica.</div><div class="table-wrap" style="border:0;margin-top:10px"><table><thead><tr><th>Produto</th><th>Variação</th><th>Peça mais</th><th></th></tr></thead><tbody>${linhas.map(([k,v])=>{
      const [pid,tamanho,cor]=k.split('::'),it=itensPorId.get(pid);
      return `<tr data-estoque-ideal-key="${esc(k)}" data-faltam="${v.faltam}"><td>${esc(it?.nome||pid)}</td><td>${esc(fardaVarLabelGeneric({tamanho,cor}))}</td><td><strong>${v.faltam}</strong></td><td><button class="btn btn-light" onclick="dismissEstoqueIdealAlertaV1('${esc(k)}')">Não avisar mais</button></td></tr>`;
    }).join('')}</tbody></table></div><button class="btn btn-primary" style="width:100%;margin-top:14px" onclick="closeModal();openPedidoFabricaV1()">Fazer pedido à fábrica</button>`;
    openModal('Estoque de fardamento abaixo do ideal',html);
  }catch(e){console.warn('estoque-ideal-alerta',e)}
};
async function pendingFardaOrdersV1(){
  const raw=typeof window.allCollectionRowsV221==='function'?await window.allCollectionRowsV221('pedidos_farda',200):(await db.collection('pedidos_farda').where('statusAtendimento','==','aguardando_producao').limit(200).get()).docs.map(d=>({id:d.id,...d.data()}));
  return raw.filter(o=>!o.legado&&o.statusAtendimento==='aguardando_producao'&&['pago','pago_com_saldo'].includes(o.statusPagamento)).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||'')));
}

window.openPedidoFabricaV1=function(){
  state.v1PedidoFabricaLinhas=[];
  const itens=allFardaItensParaFabrica();
  if(!itens.length)return appMessage('Cadastre um produto de fardamento antes de fazer um pedido à fábrica.');
  openModal('Novo pedido à fábrica',`
    <div class="alert">Monte a lista do que vai pedir à fábrica. Isso não depende de pedidos de alunos - é uma reposição de estoque independente, decidida por você.</div>
    <div class="v160-editor-grid">
      <div class="fg"><label>Produto</label><select id="v1PfProduto" class="fi" onchange="renderPedidoFabricaVariacoesV1()">${itens.map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></div>
      <div class="fg"><label>Quantidade</label><input id="v1PfQtd" class="fi" type="number" min="1" value="1"></div>
    </div>
    <div id="v1PfVariacoesHost"></div>
    <button class="btn btn-light" style="width:100%;margin-top:10px" onclick="adicionarLinhaPedidoFabricaV1()">+ Adicionar linha ao pedido</button>
    <div id="v1PfLinhasHost" style="margin-top:14px"></div>
    <button class="btn btn-primary" style="width:100%;margin-top:14px" onclick="criarPedidoFabricaV1()">Criar pedido à fábrica</button>
  `);
  renderPedidoFabricaVariacoesV1();
  renderPedidoFabricaLinhasV1();
};
window.renderPedidoFabricaVariacoesV1=function(){
  const id=$('#v1PfProduto')?.value,it=fardaItemById(id),host=$('#v1PfVariacoesHost');if(!host||!it)return;
  const variacoes=fardaItemVariacoesGenerico(it);
  if(!variacoes.length){host.innerHTML='<div class="alert">Este produto ainda não tem tamanhos cadastrados.</div>';return;}
  state.v1PfVariacoesAtuais=variacoes;
  host.innerHTML=`<div class="fg"><label>Variação</label><select id="v1PfVariacao" class="fi">${variacoes.map((v,idx)=>`<option value="${idx}">${esc(fardaVarLabelGeneric(v))}</option>`).join('')}</select></div>`;
};
window.adicionarLinhaPedidoFabricaV1=function(){
  const id=$('#v1PfProduto')?.value,it=fardaItemById(id),idx=Number($('#v1PfVariacao')?.value||0),v=(state.v1PfVariacoesAtuais||[])[idx],qtd=Math.max(1,Number($('#v1PfQtd')?.value||1));
  if(!it||!v)return appMessage('Selecione um produto e uma variação.');
  state.v1PedidoFabricaLinhas=state.v1PedidoFabricaLinhas||[];
  state.v1PedidoFabricaLinhas.push({catalogoItemId:it.id,produtoNome:it.nome,tamanho:v.tamanho,cor:v.cor,quantidadePedida:qtd,quantidadeRecebida:0});
  renderPedidoFabricaLinhasV1();
};
window.removerLinhaPedidoFabricaV1=function(idx){
  (state.v1PedidoFabricaLinhas||[]).splice(idx,1);
  renderPedidoFabricaLinhasV1();
};
function renderPedidoFabricaLinhasV1(){
  const host=$('#v1PfLinhasHost');if(!host)return;
  const linhas=state.v1PedidoFabricaLinhas||[];
  if(!linhas.length){host.innerHTML='<div class="empty">Nenhuma linha adicionada ainda.</div>';return;}
  host.innerHTML=`<div class="table-wrap" style="border:0"><table><thead><tr><th>Produto</th><th>Variação</th><th>Quantidade</th><th></th></tr></thead><tbody>${linhas.map((l,idx)=>`<tr><td>${esc(l.produtoNome)}</td><td>${esc(fardaVarLabelGeneric(l))}</td><td>${l.quantidadePedida}</td><td><button class="btn btn-light" onclick="removerLinhaPedidoFabricaV1(${idx})">Remover</button></td></tr>`).join('')}</tbody></table></div>`;
}
window.criarPedidoFabricaV1=async function(){
  const linhas=state.v1PedidoFabricaLinhas||[];
  if(!linhas.length)return appMessage('Adicione ao menos uma linha ao pedido.');
  const actor=state.user||{},now=nowIso(),ref=db.collection('pedidos_fabrica').doc();
  await ref.set({id:ref.id,itens:linhas.map(l=>({...l})),status:'pendente',criadoPorId:actor.id||null,criadoPorNome:actor.nome||null,criadoEm:now,atualizadoEm:now},{merge:true});
  await audit?.('pedido_fabrica_criado',{pedidoId:ref.id,quantidadeLinhas:linhas.length,descricaoHumana:`${actor.nome||'Equipe'} criou um pedido à fábrica com ${linhas.length} linha(s).`});
  state.v1PedidoFabricaLinhas=[];
  closeModal();openPedidosFabricaListV1();toast('Pedido à fábrica criado.');
};

/* Melhoria 7 do relatório de 29/12: separar, nos indicadores de Pedidos, "aguardando produção"
   (pedido do aluno, sem relação estrutural com nenhum pedido à fábrica específico) de "peças
   em pedidos à fábrica" (quantidade ainda não recebida, somada entre os pedidos à fábrica em
   aberto). São conceitos diferentes: o estoque é reposto de forma independente do que os
   alunos compraram (ver nota em "Pedido à fábrica" acima). */
async function fardaPecasPendentesFabricaV1(){
  try{
    const all=await db.collection('pedidos_fabrica').limit(200).get();
    const abertos=all.docs.map(d=>d.data()).filter(p=>['pendente','parcial'].includes(p.status));
    return abertos.reduce((soma,p)=>soma+(p.itens||[]).reduce((s,it)=>s+Math.max(0,Number(it.quantidadePedida||0)-Number(it.quantidadeRecebida||0)),0),0);
  }catch(e){console.warn('farda-pecas-pendentes-fabrica-v1',e);return 0}
}
window.fardaPecasPendentesFabricaV1=fardaPecasPendentesFabricaV1;

window.openPedidosFabricaListV1=async function(){
  const all=await db.collection('pedidos_fabrica').limit(200).get();
  const pedidos=all.docs.map(d=>({id:d.id,...d.data()})).filter(p=>['pendente','parcial'].includes(p.status)).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||'')));
  openModal('Pedidos à fábrica em aberto',`<button class="btn btn-primary" style="width:100%;margin-bottom:12px" onclick="openPedidoFabricaV1()">+ Novo pedido à fábrica</button>${pedidos.length?pedidos.map(pedidoFabricaCardV1).join(''):'<div class="empty">Nenhum pedido à fábrica em aberto.</div>'}`);
  document.querySelector('.modal')?.classList.add('v151-modal-wide');
};
function pedidoFabricaCardV1(p){
  const itens=p.itens||[];
  return `<div class="card" style="margin-top:10px"><div class="card-head"><div class="card-title">${humanDate(p.criadoEm)}${p.criadoPorNome?` · ${esc(p.criadoPorNome)}`:''}</div><span class="badge ${p.status==='parcial'?'b-yellow':'b-blue'}">${p.status==='parcial'?'Parcial':'Pendente'}</span></div><div class="card-body">
  <div class="table-wrap" style="border:0"><table><thead><tr><th>Produto</th><th>Variação</th><th>Pedido</th><th>Recebido</th><th>Receber agora</th><th></th></tr></thead><tbody>${itens.map((it,idx)=>{
    const restante=Math.max(0,Number(it.quantidadePedida||0)-Number(it.quantidadeRecebida||0));
    if(restante<=0)return `<tr><td>${esc(it.produtoNome)}</td><td>${esc(fardaVarLabelGeneric(it))}</td><td>${it.quantidadePedida}</td><td>${it.quantidadeRecebida}</td><td colspan="2"><span class="badge b-green">Completo</span></td></tr>`;
    return `<tr><td>${esc(it.produtoNome)}</td><td>${esc(fardaVarLabelGeneric(it))}</td><td>${it.quantidadePedida}</td><td>${it.quantidadeRecebida}</td><td><input class="fi v1PfReceberQtd" type="number" min="1" max="${restante}" value="${restante}" data-pedido="${esc(p.id)}" data-item="${idx}" style="max-width:90px"></td><td><button class="btn btn-primary" onclick="receberItemPedidoFabricaV1('${esc(p.id)}',${idx})">Receber</button></td></tr>`;
  }).join('')}</tbody></table></div>
  ${itens.every(it=>Number(it.quantidadeRecebida||0)===0)?`<button class="btn btn-outline" style="margin-top:10px;color:var(--vermelho,#c0392b);border-color:var(--vermelho,#c0392b)" onclick="cancelarPedidoFabricaV1('${esc(p.id)}')">Cancelar pedido</button>`:''}
  </div></div>`;
}
window.receberItemPedidoFabricaV1=async function(pedidoId,itemIdx){
  const input=document.querySelector(`.v1PfReceberQtd[data-pedido="${pedidoId}"][data-item="${itemIdx}"]`);
  const inputQty=Math.max(1,Number(input?.value||0));
  const pedidoRef=db.collection('pedidos_fabrica').doc(pedidoId);
  const pedidoPreSnap=await pedidoRef.get();
  if(!pedidoPreSnap.exists)return appMessage('Pedido à fábrica não encontrado.');
  const itemPre=(pedidoPreSnap.data().itens||[])[itemIdx];
  if(!itemPre)return appMessage('Linha não encontrada neste pedido.');
  const it=fardaItemById(itemPre.catalogoItemId),produtoId=fardaStockProdutoId(it||{id:itemPre.catalogoItemId}),sid=uniformStockIdV120(produtoId,itemPre.tamanho,itemPre.cor);
  const pendentesClientes=(await pendingFardaOrdersV1()).filter(o=>(o.modeloFardaId||'camisa_padrao')===produtoId&&uniformStockIdV120(produtoId,o.tamanho,o.modelo||'')===sid);
  let changed=[],take=0;
  try{
    await db.runTransaction(async tx=>{
      const [pedidoSnap,stockSnap]=await Promise.all([tx.get(pedidoRef),tx.get(db.collection('estoques').doc(sid))]);
      if(!pedidoSnap.exists)throw new Error('Pedido à fábrica não encontrado.');
      const p=pedidoSnap.data(),itens=Array.isArray(p.itens)?p.itens.map(x=>({...x})):[],item=itens[itemIdx];
      if(!item)throw new Error('Linha não encontrada neste pedido.');
      const restante=Math.max(0,Number(item.quantidadePedida||0)-Number(item.quantidadeRecebida||0));
      take=Math.min(inputQty,restante);
      if(take<=0)throw new Error('Esta linha já foi totalmente recebida.');
      item.quantidadeRecebida=Number(item.quantidadeRecebida||0)+take;
      itens[itemIdx]=item;
      const tudoRecebido=itens.every(x=>Number(x.quantidadeRecebida||0)>=Number(x.quantidadePedida||0));
      tx.set(pedidoRef,{itens,status:tudoRecebido?'recebido':'parcial',recebidoEm:tudoRecebido?nowIso():null,atualizadoEm:nowIso()},{merge:true});

      const st=stockSnap.exists?stockSnap.data():{},physical=Number(st.quantidadeFisica||0),reserved=Number(st.quantidadeReservada||0);
      let remaining=take,allocated=0;
      for(const o of pendentesClientes){
        if(remaining<=0)break;
        const need=Math.max(0,Number(o.quantidadeAguardandoProducao??o.quantidade??1));if(!need)continue;
        const give=Math.min(remaining,need),left=need-give;allocated+=give;remaining-=give;
        tx.set(db.collection('pedidos_farda').doc(o.id),{quantidadeReservadaEstoque:Number(o.quantidadeReservadaEstoque||0)+give,quantidadeAguardandoProducao:left,estoqueReservado:(Number(o.quantidadeReservadaEstoque||0)+give)>0,statusAtendimento:left===0?'pronto_retirada':o.statusAtendimento,atualizadoEm:nowIso()},{merge:true});
        changed.push({...o,give,left});
      }
      tx.set(db.collection('estoques').doc(sid),{quantidadeFisica:physical+take,quantidadeReservada:reserved+allocated,atualizadoEm:nowIso()},{merge:true});
    });
  }catch(e){return appMessage(e.message||'Não foi possível confirmar o recebimento.')}
  for(const o of changed.filter(x=>x.left===0)){
    await createNotificationV134?.({tipo:'farda_pronta_retirada',titulo:'Farda disponível para retirada',mensagem:'O pedido de fardamento chegou e está reservado para retirada.',alunoId:o.alunoId,alunoNome:o.alunoNome,turma:o.turma,destinatariosAlunos:[o.alunoId],destinatariosPerfis:['secretaria','gestao','admin'],pedidoId:o.id,origem:'secretaria',acaoPrincipal:'abrir_pedido'});
  }
  await audit?.('pedido_fabrica_recebido',{pedidoId,itemIdx,quantidade:take,produtoId,estoqueId:sid,descricaoHumana:`${state.user?.nome||'Equipe'} recebeu ${take} unidade(s) de um pedido à fábrica.`});
  await loadCore();closeModal();openPedidosFabricaListV1();toast('Recebimento confirmado e estoque atualizado.');
};
window.cancelarPedidoFabricaV1=async function(pedidoId){
  if(!await appConfirm('Cancelar este pedido à fábrica? Nada foi recebido ainda.',{title:'Cancelar pedido à fábrica?',confirmLabel:'Cancelar pedido',danger:true}))return;
  await db.collection('pedidos_fabrica').doc(pedidoId).set({status:'cancelado',atualizadoEm:nowIso()},{merge:true});
  await audit?.('pedido_fabrica_cancelado',{pedidoId});
  toast('Pedido à fábrica cancelado.');openPedidosFabricaListV1();
};

/* Exportado para o painel dedicado de fardamento (28-fardamento-painel.js), que roda em
   outro arquivo/closure e precisa reaproveitar exatamente a mesma leitura de estoque e
   montagem de pedido à fábrica usadas aqui, em vez de duplicar a lógica. */
window.fardaStock=fardaStock;
window.fardaStockProdutoId=fardaStockProdutoId;
window.fardaItemVariacoesGenerico=fardaItemVariacoesGenerico;
window.fardaVarLabelGeneric=fardaVarLabelGeneric;
window.allFardaItensParaFabrica=allFardaItensParaFabrica;
window.pedidoFabricaCardV1=pedidoFabricaCardV1;
})();
