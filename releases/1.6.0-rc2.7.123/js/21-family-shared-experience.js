/* Escola Piaget — RC2.7.2
   Experiência familiar compartilhada: visão consolidada, carrinho multi-aluno,
   filtros por aluno e acesso do Meu Piaget incorporado a Alunos e Contas. */
(()=>{
'use strict';
const VERSION='1.6.0-rc2.7.123';
const BASE_REVIEW=window.reviewParentOrderV150;
const BASE_UNIFORM=window.openParentUniformV151;
const BASE_RENDER_USERS=window.renderUsuariosAcessosV130;
const BASE_NOTIFICATIONS=window.openNotificationsPanelV134;

function familyStudents(){
  const rows=state.parentFamily?.alunos?.length?state.parentFamily.alunos:(state.v160Sale?.familyStudents?.length?state.v160Sale.familyStudents:[]);
  return rows.length?rows:[state.parentStudent].filter(Boolean);
}
function parentFamilyStudents(){return state.parentFamily?.alunos?.length?state.parentFamily.alunos:[state.parentStudent].filter(Boolean)}
function familyStudent(id,rows=familyStudents()){return rows.find(a=>String(a.id)===String(id))||null}
function familyKey(a={}){return String(a.contaFinanceiraId||a.responsavelFinanceiroId||'')}
function staffFamilyStudents(a){if(!a)return[];const key=familyKey(a);if(!key)return[a];return (state.students||[]).filter(x=>x.ativo!==false&&familyKey(x)===key).sort((x,y)=>String(x.nome||'').localeCompare(String(y.nome||''),'pt-BR'))}
function familyAccountBlockedV174(acc={}){if(typeof window.isBlockedV141==='function')return window.isBlockedV141(acc);if(typeof window.isBlockedV143==='function')return window.isBlockedV143(acc);return Boolean(acc?.bloqueioManual||acc?.bloqueioSaldoSemanal||acc?.bloqueadoPorLimite)}
function js(v){return String(v??'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\r?\n/g,' ')}
function studentTag(a){return `<span class="v172-student-tag">${esc(a?.nome||'Aluno')}${a?.turma?` · ${esc(a.turma)}`:''}</span>`}
function filterBar(rows,current='todos',handler='setFamilyViewFilterV172'){if(rows.length<2)return'';return `<div class="v172-filter-bar"><button class="btn ${current==='todos'?'btn-primary':'btn-light'}" onclick="${handler}('todos')">Todos</button>${rows.map(a=>`<button class="btn ${String(current)===String(a.id)?'btn-primary':'btn-light'}" onclick="${handler}('${js(a.id)}')">${esc(a.nome.split(' ')[0]||a.nome)}</button>`).join('')}</div>`}
function rowBelongs(row,id){if(id==='todos')return true;if(String(row?.alunoId||'')===String(id))return true;if(Array.isArray(row?.alunosIds)&&row.alunosIds.map(String).includes(String(id)))return true;if(Array.isArray(row?.itens)&&row.itens.some(x=>String(x?.alunoId||'')===String(id)))return true;return false}
function findStudentName(id,rows=familyStudents()){return familyStudent(id,rows)?.nome||''}
function dedupe(rows){const m=new Map();for(const r of rows||[])m.set(`${r._collection||''}:${r.id}`,r);return [...m.values()]}
const FAMILY_QUERY_TTL_V220=30000;
async function queryByFamily(collection,rows,{arrayField='alunosIds'}={}){
  if(typeof window.queryFamilyRecordsV221==='function')return window.queryFamilyRecordsV221(collection,rows,{arrayField,mode:'compact'});
  /* Defesa para páginas antigas que eventualmente sejam abertas sem a camada 26:
     mescla vínculo familiar novo + aliases antigos + registros legados do aluno.
     Falha de Firestore nunca é convertida em "zero registros". */
  const rid=String(state.parentFamily?.responsavelId||familyKey(rows?.[0]||{})||''),cacheKey=`${collection}:${rid}:${(rows||[]).map(a=>a.id).join(',')}:${arrayField||''}`;
  state.v220FamilyQueryCache=state.v220FamilyQueryCache||new Map();const cached=state.v220FamilyQueryCache.get(cacheKey);
  if(cached&&Date.now()-cached.at<FAMILY_QUERY_TTL_V220)return cached.rows;
  const out=[],tasks=[],paged=async baseQuery=>{const docs=[];let cursor=null;while(true){let q=baseQuery.limit(120);if(cursor)q=q.startAfter(cursor);const snap=await q.get();docs.push(...snap.docs);if(snap.size<120)break;cursor=snap.docs[snap.docs.length-1]}return docs};
  const pushDocs=docs=>{for(const d of docs)out.push({id:d.id,...d.data(),_collection:collection})};
  if(rid){
    tasks.push(paged(db.collection(collection).where('responsavelFinanceiroId','==',rid)));
    tasks.push(paged(db.collection(collection).where('responsavelId','==',rid)));
  }
  for(const a of rows||[]){
    if(!a?.id)continue;
    tasks.push(paged(db.collection(collection).where('alunoId','==',a.id)));
    if(arrayField)tasks.push(paged(db.collection(collection).where(arrayField,'array-contains',a.id)));
  }
  const docs=await Promise.all(tasks);docs.forEach(pushDocs);
  const result=dedupe(out).sort((a,b)=>String(b.atualizadoEm||b.pagoEm||b.criadoEm||b.dataChave||'').localeCompare(String(a.atualizadoEm||a.pagoEm||a.criadoEm||a.dataChave||'')));
  state.v220FamilyQueryCache.set(cacheKey,{at:Date.now(),rows:result});return result;
}
function buyerPrimary(){return parentFamilyStudents()[0]||state.parentStudent}

/* =========================================================
   MEU PIAGET — família é a visão padrão, aluno é filtro.
   ========================================================= */
window.renderParentPortal=renderParentPortal=async function(){
  const rows=parentFamilyStudents();if(!rows.length)return window.renderMeuPiagetLoginV167?.();
  const primary=rows[0];state.parentStudent=primary;
  try{show('parentScreen')}catch(_){ };
  $('#connectionPill')?.classList.add('hidden');$('#userPill')?.classList.add('hidden');$('#switchUserBtn').textContent='Sair';$('#switchUserBtn').classList.remove('hidden');$('#v151MenuBtn')?.classList.add('hidden');
  ensureNotificationBellV134?.();refreshNotificationBadgeV134?.();
  const acc=await getAccount(primary.id);if(state.parentFamily)state.parentFamily.conta=acc;const net=typeof netV151==='function'?netV151(acc):Number(acc.saldoContaCentavos||0),blocked=Boolean(acc.bloqueioManual||acc.bloqueioSaldoSemanal||acc.bloqueadoPorLimite),shared=rows.length>1;
  const people=rows.map(a=>`<div class="v172-family-student"><strong>${esc(a.nome)}</strong><span>${esc(a.turma||'-')} · Matrícula ${esc(a.matricula||'-')}</span></div>`).join('');
  const cards=[['💳',net<0?'Pagar saldo':'Adicionar crédito',shared?'Conta financeira da família':'Conta financeira',"openParentPaymentV151()"],['🍽️','Programar lanches',shared?'Para um ou vários alunos':'Dia, semana ou mês',"openParentOrderV151('semanal')"],['👕','Comprar fardamento',shared?'Escolha para qual aluno':'Modelo, tamanho e quantidade',"openParentUniformV151()"],['📦','Pedidos da família',shared?'Todos os alunos em uma visão':'Acompanhar pedidos e entregas',"openParentOrdersV151()"],['🔗','Pagamentos pendentes','Continuar, atualizar ou descartar',"openParentPendingPaymentsV154()"],['📑','Movimentações',shared?'Extrato conjunto com filtro por aluno':'Extrato e comprovantes',"openParentMovementsV151()"],['👤','Dados do comprador','Quem fará o pagamento',"openParentBuyerV151()"],['🔐','Autorizações e limite',shared?'Limite compartilhado da família':'Compras sem saldo e limite',"openParentAuthorizationV151()"],['🔑','Senha de acesso','Criar ou alterar a senha',"openParentAccessVClean()"]];
  $('#parentScreen').innerHTML=`<div class="parent-wrap"><div class="v151-parent-head"><div><h2>${shared?'Minha família':esc(primary.nome)}</h2><p style="margin:5px 0 0;opacity:.78">${shared?`${rows.length} alunos vinculados ao mesmo acesso`:`${esc(primary.turma)} · Matrícula ${esc(primary.matricula)}`}</p><div style="margin-top:9px"><span class="badge ${net<0?'b-yellow':'b-green'}">${net<0?'Pendente':'Regular'}</span>${blocked?'<span style="font-size:12px;opacity:.82;margin-left:7px">Conta bloqueada</span>':''}</div></div><div class="v151-balance v156-balance-compact"><small>${shared?'Saldo da família':'Saldo da conta'} ${infoButton('Saldo compartilhado',shared?'Crédito e saldo em aberto pertencem à conta financeira da família. Cada pedido continua identificado pelo aluno.':'Valor positivo é crédito disponível. Valor negativo é saldo em aberto.')}</small><strong>${signedV151(net)}</strong><button type="button" class="v156-extrato-link" onclick="openParentMovementsV151()">Ver extrato</button></div></div>${shared?`<div class="v172-family-strip">${people}</div>`:''}<div id="v151ParentNotice" class="v151-parent-notice"></div><div class="v151-parent-grid">${cards.map((c,i)=>`<button class="v151-menu-card" onclick="${c[3]}"><span class="ico">${c[0]}</span><strong>${esc(c[1])}</strong><span>${esc(c[2])}</span>${i===8?'<span id="parentAccessStatusClean" class="parent-access-status-clean"></span>':''}</button>`).join('')}</div></div>`;
  loadParentNoticeFamilyV172().catch(()=>{});loadParentAccessStatusClean?.(primary.id).catch(()=>{});enhancePasswordFieldsV156?.();
  const qsV178=new URLSearchParams(location.search);if(qsV178.get('retornoCheckout')==='1'&&!state.v178CheckoutReturnShown){state.v178CheckoutReturnShown=true;setTimeout(()=>toast('Pagamento processado. Saldo e pedidos foram atualizados.'),250);qsV178.delete('retornoCheckout');const clean=`${location.pathname}${qsV178.toString()?`?${qsV178}`:''}${location.hash||''}`;history.replaceState({},'',clean)}
};
async function familyStatusRowsV221(collection,rows,statusField,statuses){
  if(!state.user&&(state.parentFamily||state.parentStudent)&&typeof window.queryFamilyRecordsV221==='function'){
    const all=await window.queryFamilyRecordsV221(collection,rows,{mode:'full'});
    return all.filter(x=>statuses.includes(String(x?.[statusField]||'')));
  }
  const rid=String(state.parentFamily?.responsavelId||familyKey(rows?.[0]||{})||''),specs=[],add=(field,value,array=false)=>{if(value&&!specs.some(x=>x.field===field&&String(x.value)===String(value)))specs.push({field,value,array})};
  if(rid){add('responsavelFinanceiroId',rid);add('responsavelId',rid)}for(const a of rows||[]){if(a?.id){add('alunoId',a.id);}}
  const out=[];try{for(const sp of specs){let cursor=null;while(true){let q=db.collection(collection);q=sp.array?q.where(sp.field,'array-contains',sp.value):q.where(sp.field,'==',sp.value);q=q.where(statusField,'in',statuses).limit(60);if(cursor)q=q.startAfter(cursor);const snap=await q.get();out.push(...snap.docs.map(d=>({id:d.id,...d.data(),_collection:collection})));if(snap.size<60)break;cursor=snap.docs[snap.docs.length-1]}}return dedupe(out)}catch(indexError){console.warn('familyStatusRowsV221 fallback',collection,indexError?.message||indexError);const all=typeof window.queryFamilyRecordsV221==='function'?await window.queryFamilyRecordsV221(collection,rows,{mode:'full'}):await queryByFamily(collection,rows);return all.filter(x=>statuses.includes(String(x?.[statusField]||'')))}}
async function loadParentNoticeFamilyV172(){const host=$('#v151ParentNotice'),rows=parentFamilyStudents();if(!host)return;try{const [payments,orders]=await Promise.all([familyStatusRowsV221('pagamentos_checkout',rows,'status',['preparando_link','aguardando_pagamento','erro_timeout','erro_gerar_link','erro_sem_url','pagamento_localizado_processando','pagamento_localizado_aguardando_processamento']),familyStatusRowsV221('pedidos',rows,'statusPedido',['confirmado','reservado'])]),acc=state.parentFamily?.conta||{},pending=payments.length,deliveries=orders.length,net=typeof netV151==='function'?netV151(acc):Number(acc?.saldoContaCentavos||0),weeklyBlocked=Boolean(acc?.bloqueioSaldoSemanal)&&net<0;host.innerHTML=`${weeklyBlocked?`<button class="alert danger v175-regularize-alert" onclick="openParentPaymentV151()"><strong>Conta bloqueada por pendência — Regularize agora</strong><span>Saldo em aberto de ${fmt(Math.abs(net))}. Pague para liberar a conta automaticamente.</span></button>`:''}${pending?`<button class="alert warn v154-pending-alert" style="margin-top:${weeklyBlocked?8:0}px" onclick="openParentPendingPaymentsV154()"><strong>${pending} pagamento(s) pendente(s).</strong> Toque para abrir.</button>`:''}${deliveries?`<button class="alert v156-program-alert" style="margin-top:${weeklyBlocked||pending?8:0}px" onclick="openParentOrdersV151()"><strong>${deliveries} programação(ões) de lanche ativa(s).</strong><span>Ver pedidos →</span></button>`:''}`;}catch(e){console.warn('parent-notice-v221',e);host.innerHTML=`<div class="alert warn"><strong>Não foi possível atualizar os avisos agora.</strong><br><span class="muted">${esc(e.message||'Falha de consulta.')}</span></div>`}}

window.loadParentAccessStatusClean=async function(){const host=document.getElementById('parentAccessStatusClean'),rid=state.parentFamily?.responsavelId;if(!host||!rid)return;try{const d=await window.PiagetFamilyV167.securityApiV176('family_access_status');host.textContent=d.ativo?'Senha ativa':'Primeiro acesso pendente'}catch(_){host.textContent='Gerenciar acesso'}};
window.openParentAccessVClean=function(){openModal('Senha de acesso',`<div class="alert">Esta senha é única para a conta familiar. A recuperação por esquecimento continua sendo liberada pela Secretaria.</div><div class="fg" style="margin-top:12px"><label>Nova senha</label><input id="v172NewFamilyPass" class="fi" type="password" autocomplete="new-password"></div><div class="fg"><label>Confirmar nova senha</label><input id="v172NewFamilyPass2" class="fi" type="password" autocomplete="new-password"></div><button class="btn btn-primary" style="width:100%" onclick="saveFamilyPasswordV172()">Alterar senha</button>`);enhancePasswordFieldsV156?.()};
window.saveFamilyPasswordV172=async function(){const p1=$('#v172NewFamilyPass')?.value||'',p2=$('#v172NewFamilyPass2')?.value||'';if(p1!==p2)return appMessage('As senhas não coincidem.');if(p1.length<6)return appMessage('Use uma senha com pelo menos 6 caracteres.');try{await window.PiagetFamilyV167.familyApiV167('alterar_senha',{senha:p1});closeModal();toast('Senha alterada.');renderParentPortal()}catch(e){appMessage(e.message)}};

/* Pagamentos pendentes também pertencem à visão familiar. */
const PENDING_STATUS_V221=new Set(['preparando_link','aguardando_pagamento','erro_timeout','erro_gerar_link','erro_sem_url','pagamento_localizado_processando','pagamento_localizado_aguardando_processamento']);
async function loadParentPendingPaymentsV221({reset=false,targetExtra=30}={}){
  const rows=parentFamilyStudents();
  if(typeof window.loadFamilyHistoryWindowV221!=='function'){
    const payments=await queryByFamily('pagamentos_checkout',rows);state.v172PendingPayments=payments.filter(p=>PENDING_STATUS_V221.has(p.status)).sort((x,y)=>String(y.criadoEm||'').localeCompare(String(x.criadoEm||'')));state.v221PendingDone=true;return;
  }
  const before=reset?0:(state.v172PendingPayments||[]).length,target=before+Math.max(1,targetExtra);let h;
  do{h=await window.loadFamilyHistoryWindowV221('parent_pending_payments','pagamentos_checkout',rows,{orderField:'criadoEm',pageSize:30,reset:reset&&!h});state.v172PendingPayments=h.merged.filter(p=>PENDING_STATUS_V221.has(p.status)).sort((x,y)=>String(y.criadoEm||'').localeCompare(String(x.criadoEm||'')));if(h.done||state.v172PendingPayments.length>=target)break}while(true);
  state.v221PendingDone=Boolean(h?.done);
}
window.openParentPendingPaymentsV154=async function(){
  openModal('Pagamentos pendentes',`<div class="v151-inline-loader">Carregando pagamentos...</div>`);
  try{await loadParentPendingPaymentsV221({reset:true,targetExtra:30});state.v172PendingFilter='todos';renderParentPendingPaymentsV172()}catch(e){$('#modalBody').innerHTML=`<div class="alert danger"><strong>Não foi possível consultar os pagamentos.</strong><br>${esc(e.message)}</div><div class="actions"><button class="btn btn-light" onclick="openParentPendingPaymentsV154()">Tentar novamente</button></div>`}
};
window.loadMoreParentPendingPaymentsV221=async function(){try{await loadParentPendingPaymentsV221({targetExtra:30});renderParentPendingPaymentsV172()}catch(e){appMessage(e.message,{title:'Não foi possível carregar mais pagamentos',tone:'danger'})}};

function pendingStudentLabelV172(p,rows){
  const ids=Array.isArray(p.alunosIds)&&p.alunosIds.length?p.alunosIds:[p.alunoId].filter(Boolean);
  if(ids.length>1)return `${ids.length} alunos`;
  const a=familyStudent(ids[0],rows);
  return a?.nome||p.alunoNome||'Conta familiar';
}
window.setPendingFilterV172=function(id){state.v172PendingFilter=id;renderParentPendingPaymentsV172()};
function paymentInConfirmationV218(p={}){return p.statusAplicacao!=='aplicado'&&p.conciliacaoStatus==='aguardando_retorno_infinitepay'&&p.identificadoresPendentes!==false}
function parentPendingStatusV218(p={}){if(paymentInConfirmationV218(p))return '<span class="badge b-yellow">Pagamento em confirmação</span>';return statusBadgeV151(p.status)}
function renderParentPendingPaymentsV172(){
  const rows=parentFamilyStudents(),filter=state.v172PendingFilter||'todos',all=state.v172PendingPayments||[],list=all.filter(p=>rowBelongs(p,filter));
  const host=$('#modalBody');if(!host)return;
  host.innerHTML=`${filterBar(rows,filter,'setPendingFilterV172')}${list.length?`<div class="v151-list">${list.map(p=>{
    const expires=typeof pendingExpiryV154==='function'?pendingExpiryV154(p):0,expired=expires>0&&expires<=Date.now(),confirming=paymentInConfirmationV218(p),canContinue=Boolean(p.checkoutUrl)&&!expired&&!confirming,canDiscard=!confirming&&['preparando_link','aguardando_pagamento','erro_timeout','erro_gerar_link','erro_sem_url'].includes(p.status),studentLabel=pendingStudentLabelV172(p,rows),discardStudent=p.alunoId||rows[0]?.id||'';
    return `<div class="v154-payment-card"><div>${studentTag({nome:studentLabel})}<strong>${esc(p.descricao||methodLabelV151(p.tipo))}</strong><div class="muted">${humanDate(p.criadoEm)} · ${fmt(p.totalCentavos||0)}</div><div style="margin-top:6px">${expired&&!confirming?'<span class="badge b-red">Reserva expirada</span>':parentPendingStatusV218(p)}</div>${confirming?'<div class="alert warn" style="margin-top:8px"><strong>Estamos confirmando este pagamento.</strong><br>Se você já pagou, não é necessário realizar um novo pagamento agora. Assim que a confirmação for concluída, o pedido e o comprovante ficarão disponíveis.</div>':''}${expires&&!expired&&!confirming?`<div class="v154-countdown" data-expiry="${esc(p.reservaExpiraEm)}"></div>`:''}</div><div class="actions">${canContinue?`<button class="btn btn-primary" onclick="location.href='${esc(p.checkoutUrl)}'">Continuar pagamento</button>`:''}${p.status==='preparando_link'&&!p.checkoutUrl?`<button class="btn btn-light" onclick="openParentPendingPaymentsV154()">Atualizar</button>`:''}<button class="btn btn-outline" onclick="verifyParentPendingV154('${js(p.orderNsu||p.id)}','${js(p.transactionNsu||'')}','${js(p.invoiceSlug||'')}')">Verificar confirmação</button>${canDiscard?`<button class="btn btn-red" onclick="discardParentFamilyPendingV172('${js(p.orderNsu||p.id)}','${js(discardStudent)}')">Descartar cobrança</button>`:''}${expired&&!confirming&&p.tipo==='pedido_cantina'?`<button class="btn btn-orange" onclick="closeModal();openParentOrderV151('semanal')">Refazer pedido</button>`:''}</div></div>`;
  }).join('')}</div>`:'<div class="empty">Nenhum pagamento pendente neste filtro.</div>'}${state.v221PendingDone?'<div class="tiny-v130" style="margin-top:10px">Fim dos registros consultados.</div>':'<div class="actions" style="margin-top:12px"><button class="btn btn-light" onclick="loadMoreParentPendingPaymentsV221()">Carregar mais pagamentos</button></div>'}`;
  if(typeof startPendingCountdownsV154==='function')startPendingCountdownsV154();
}
window.discardParentFamilyPendingV172=async function(orderNsu,alunoId){
  const a=familyStudent(alunoId,parentFamilyStudents())||buyerPrimary();if(!a)return appMessage('Aluno não identificado.');
  const pending=(state.v172PendingPayments||[]).find(p=>String(p.orderNsu||p.id)===String(orderNsu));if(paymentInConfirmationV218(pending||{}))return appMessage('Este pagamento está em confirmação. Se você já pagou, não faça outro pagamento e aguarde a verificação da escola.');
  const ok=await appConfirm('A cobrança sairá da lista de pendentes. Não utilize mais o link antigo. Se ele for pago depois, o valor será creditado na conta familiar sem repetir o pedido.',{title:'Descartar cobrança?',confirmLabel:'Descartar cobrança',cancelLabel:'Manter cobrança',danger:true});
  if(!ok)return;
  try{
    const resp=await fetch('/api/descartar-cobranca',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_nsu:orderNsu,alunoId:a.id,descartadoPorNome:a.responsavelFinanceiro||'Responsável'})});
    const data=await resp.json().catch(()=>({}));if(!resp.ok)throw new Error(data.error||'Não foi possível descartar a cobrança.');
    toast(data.alreadyDiscarded?'A cobrança já estava descartada.':'Cobrança descartada.');openParentPendingPaymentsV154();
  }catch(e){appMessage(e.message)}
};



/* Cobrança de saldo/crédito usa linguagem da conta familiar quando houver vínculo. */
window.openAccountPaymentV141=async function(alunoId,context='staff'){
  const a=(state.students||[]).find(x=>String(x.id)===String(alunoId))||familyStudent(alunoId,parentFamilyStudents());if(!a)return appMessage('Aluno não encontrado.');
  const linked=context==='responsavel'?parentFamilyStudents():staffFamilyStudents(a),shared=linked.length>1;
  const [acc,pending]=await Promise.all([getAccount(alunoId),pendingCheckoutsV141(alunoId)]);
  const net=accountNetV141(acc),min=net<0?Math.abs(net):cfgV141().valorMinimoCheckoutPositivoCentavos,defaultValue=net<0?min:1000;
  /* Os dados do comprador (nome/telefone/e-mail) não entram aqui — são tratados num passo
     dedicado logo depois de "Continuar" (checkoutBuyerStepV157, 12-portal-finalization.js),
     que é quem de fato salva e reaproveita esses dados. Campos duplicados aqui só ficavam
     parecendo configuráveis sem nunca serem lidos pelo envio. */
  openModal(net<0?'Regularizar saldo':'Adicionar crédito',`<div class="status-panel"><div class="small">${shared?`${linked.length} alunos vinculados`:`${esc(a.turma||'-')} · Matrícula ${esc(a.matricula||'-')}`}</div><div class="big">${shared?'Conta familiar':esc(a.nome)}</div>${shared?`<div class="small">${linked.map(x=>esc(x.nome)).join(' · ')}</div>`:''}<div class="small">Saldo atual: <strong>${fmtSignedV141(net)}</strong></div></div>${pending.length?`<div class="v141-alert-inline"><strong>Já existe link pendente.</strong><br>Você pode gerar outro. Se mais de um link for pago, todos os valores entram na mesma conta financeira.</div>`:''}<div class="alert">${net<0?`Valor mínimo para regularizar: <strong>${fmt(min)}</strong>.`:`Valor mínimo para adicionar crédito: <strong>${fmt(min)}</strong>.`}</div><div class="v141-chipbar"><button class="btn btn-light" onclick="$('#v141PayAmount').value='${(min/100).toFixed(2).replace('.',',')}'">Mínimo</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='10,00'">R$ 10</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='20,00'">R$ 20</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='30,00'">R$ 30</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='50,00'">R$ 50</button></div><div class="fg"><label>Valor do pagamento</label><input id="v141PayAmount" class="fi" inputmode="decimal" value="${(defaultValue/100).toFixed(2).replace('.',',')}"></div><div class="actions" style="margin-top:14px"><button class="btn btn-green" id="v157AccountContinue" onclick="confirmAccountCheckoutV141('${js(alunoId)}','${js(context)}')">Continuar</button><button class="btn btn-outline" onclick="closeModal()">Cancelar</button></div><div id="v141CheckoutResult"></div>`);
};
window.openParentPaymentV151=function(){const a=buyerPrimary();if(a)return openAccountPaymentV141(a.id,'responsavel')};

/* =========================================================
   LANCHES — um fluxo, vários alunos, cópia da programação.
   ========================================================= */
function recipientCheckboxes(rows,prefix='v172Rec'){return rows.map((a,i)=>`<label class="v172-recipient-choice"><input type="checkbox" id="${prefix}${i}" value="${esc(a.id)}" ${i===0?'checked':''}><span><strong>${esc(a.nome)}</strong><small>${esc(a.turma||'')}</small></span></label>`).join('')}
function selectedRecipientIds(prefix,rows){return rows.map((a,i)=>document.getElementById(`${prefix}${i}`)?.checked?a.id:null).filter(Boolean)}
window.openParentOrderV151=openParentOrderV151=function(mode='semanal'){
  const rows=parentFamilyStudents();
  if(rows.length<=1){state.v151OrderContext='parent';state.v151OrderStudent=rows[0]||state.parentStudent;state.v154OrderUseBalance=false;state.v1523OrderDraft=null;return window.openParentOrderV150(mode)}
  openModal('Para quem você quer programar?',`<div class="alert">Você pode programar para um ou mais alunos e pagar tudo em uma única operação.</div><div class="v172-recipient-grid" style="margin-top:12px">${recipientCheckboxes(rows,'v172ParentRec')}</div><button class="btn btn-primary" style="width:100%;margin-top:14px" onclick="startParentFamilySnackV172('${js(mode)}')">Continuar</button>`);
};
window.startParentFamilySnackV172=function(mode){const rows=parentFamilyStudents(),ids=selectedRecipientIds('v172ParentRec',rows);if(!ids.length)return appMessage('Selecione ao menos um aluno.');state.v172ParentSnack={ids,index:0,mode,lines:[],drafts:[],lastStudent:null};launchParentSnackStudentV172(false)};
function launchParentSnackStudentV172(copy){const f=state.v172ParentSnack;if(!f)return;const target=familyStudent(f.ids[f.index],parentFamilyStudents());if(!target)return;state.v151OrderContext='family_multi_snack';state.v151OrderStudent=target;state.v150OrderMode=f.mode;if(copy&&f.drafts[f.index-1])state.v1523OrderDraft=JSON.parse(JSON.stringify(f.drafts[f.index-1]));else state.v1523OrderDraft=null;window.openParentOrderV150(f.mode,Boolean(copy&&state.v1523OrderDraft));setTimeout(()=>{const b=$('#v1523ReviewOrderBtn');if(b)b.textContent=f.index<f.ids.length-1?'Salvar e continuar':'Revisar compra da família';const title=$('#modalTitle');if(title)title.textContent=`Lanches — ${target.nome}`},0)}
function plannerLineForStudentV172(student){if(!student)throw new Error('Não foi possível identificar o aluno desta programação. Feche esta janela e tente novamente.');const selection=window.PiagetOrderPlanner?.getSelection?.();if(!selection?.items?.length||!selection.deliveryCount)throw new Error('Selecione ao menos um dia e adicione um produto.');if(selection.items.some(x=>x.quantity<1||x.quantity>10))throw new Error('A quantidade de cada produto por dia deve ficar entre 1 e 10.');const draft=window.PiagetOrderPlanner.saveDraft(),dates=selection.dates||[...new Set(selection.items.map(x=>x.date))].sort();return{draft,line:{alunoId:student.id,alunoNome:student.nome,turma:student.turma||null,turno:student.turno||null,matricula:student.matricula||null,responsavelFinanceiroId:student.responsavelFinanceiroId||student.contaFinanceiraId||null,tipo:'programacao_lanche',tipoOperacional:'programacao_lanche',nome:'Programação de lanches',categoria:'Cantina',quantidade:1,precoUnitarioCentavos:selection.total,totalCentavos:selection.total,pedido:{modalidade:state.v150OrderMode,itens:selection.items.map(x=>({dataChave:x.date,produtoId:x.productId,quantidade:x.quantity}))},metadados:{modalidade:state.v150OrderMode,quantidadeEntregas:selection.deliveryCount,quantidadeItens:selection.itemCount,primeiraData:dates[0],ultimaData:dates[dates.length-1]},diasResumo:selection.items},selection}}
async function captureParentSnackV172(){const f=state.v172ParentSnack,target=familyStudent(f.ids[f.index],parentFamilyStudents());const {draft,line}=plannerLineForStudentV172(target);f.lines[f.index]=line;f.drafts[f.index]=draft;f.lastStudent=target;if(f.index<f.ids.length-1){const next=familyStudent(f.ids[f.index+1],parentFamilyStudents());f.index++;openModal(`Programação de ${next.nome}`,`<div class="alert"><strong>${esc(target.nome)} já está pronto.</strong><br>Você pode copiar a mesma programação para ${esc(next.nome)} e alterar só o que for diferente.</div><div class="actions" style="margin-top:14px"><button class="btn btn-primary" onclick="launchParentSnackCopyV172(true)">Copiar programação de ${esc(target.nome)}</button><button class="btn btn-outline" onclick="launchParentSnackCopyV172(false)">Montar do zero</button></div>`);return}return reviewParentFamilySnackV172()}
window.launchParentSnackCopyV172=function(copy){launchParentSnackStudentV172(Boolean(copy))};
async function reviewParentFamilySnackV172(){const f=state.v172ParentSnack,primary=buyerPrimary(),acc=await getAccount(primary.id),net=typeof netV151==='function'?netV151(acc):Number(acc.saldoContaCentavos||0),total=f.lines.reduce((s,x)=>s+Number(x.totalCentavos||0),0);state.v172FamilySnackUseBalance=net>0;const grouped=f.lines.map(x=>`<div class="v172-family-review-row">${studentTag(familyStudent(x.alunoId,parentFamilyStudents()))}<div><strong>${x.metadados.quantidadeEntregas} entrega(s)</strong><span>${fmt(x.totalCentavos)}</span></div></div>`).join('');openModal('Revisar lanches da família',`<div class="v172-family-review">${grouped}</div><div class="v150-modal-summary" style="margin-top:12px"><div><span>Total dos lanches</span><strong>${fmt(total)}</strong></div><div><span>Saldo da família</span><strong>${signedV151(net)}</strong></div></div><label class="switch-line" style="margin-top:12px"><div><strong>Usar saldo disponível</strong><div class="muted">O crédito é compartilhado pela família.</div></div><input id="v172FamilyUseBalance" type="checkbox" ${net>0?'checked':'disabled'} onchange="state.v172FamilySnackUseBalance=this.checked"></label><div id="v172FamilySnackStatus" style="margin-top:10px"></div><button id="v172FamilySnackCheckout" class="btn btn-green" style="width:100%;margin-top:12px" onclick="submitParentFamilySnackV172()">Continuar para o pagamento</button>`)}
window.submitParentFamilySnackV172=async function(){const f=state.v172ParentSnack,primary=buyerPrimary(),btn=$('#v172FamilySnackCheckout'),host=$('#v172FamilySnackStatus');if(!f?.lines?.length)return;try{const acc=await getAccount(primary.id);if(state.parentFamily)state.parentFamily.conta=acc;const net=typeof netV151==='function'?netV151(acc):Number(acc.saldoContaCentavos||0),total=f.lines.reduce((s,x)=>s+Number(x.totalCentavos||0),0),use=Boolean(state.v172FamilySnackUseBalance)&&net>0,credit=use?Math.min(Math.max(0,net),total):0,debt=Math.max(0,-net),external=total-credit+debt;let customer=null;if(external>0){customer=await checkoutBuyerStepV157(primary,{amountCentavos:external,description:'Lanches da família'});if(!customer)return}const payload={tipo:'venda_online_secretaria',alunoId:primary.id,alunosIds:f.ids,itens:f.lines,usarSaldo:use,comprador:customer?{nome:customer.name,telefone:customer.phone_number,email:customer.email}:undefined,criadoPorId:'portal_responsavel',criadoPorNome:primary.responsavelFinanceiro||'Responsável',criadoPorPerfil:'responsavel'};if(btn){btn.disabled=true;btn.textContent=external>0?'Preparando pagamento...':'Confirmando...'}const data=await requestCheckoutV154(payload,{button:btn,statusHost:host});if(data.preparando)return;if(data.sem_checkout){state.v172ParentSnack=null;closeModal();toast('Lanches programados.');return renderParentPortal()}if(!data.checkout_url)throw new Error('O link de pagamento ainda não está disponível.');location.href=data.checkout_url}catch(e){if(host)host.innerHTML=`<div class="alert danger">${esc(e.message)}</div>`;else appMessage(e.message)}};

/* O planejador chama sempre este nome global. Interceptamos somente sequências familiares. */
window.reviewParentOrderV150=async function(){
  const btn=$('#v1523ReviewOrderBtn');if(btn?.disabled)return;if(btn){btn.dataset.origText=btn.dataset.origText||btn.textContent;btn.disabled=true;btn.textContent='Adicionando...'}
  if(state.v151OrderContext==='family_multi_snack'&&state.v172ParentSnack){try{return await captureParentSnackV172()}catch(e){const h=$('#v1523PlannerStatus');if(h)h.innerHTML=`<div class="alert danger">${esc(e.message)}</div>`;else appMessage(e.message);if(btn){btn.disabled=false;btn.textContent=btn.dataset.origText}return}}
  if(state.v151OrderContext==='mixed_sale'&&state.v172SaleSnack?.active){try{return await captureSaleSnackV172()}catch(e){const h=$('#v1523PlannerStatus');if(h)h.innerHTML=`<div class="alert danger">${esc(e.message)}</div>`;else appMessage(e.message);if(btn){btn.disabled=false;btn.textContent=btn.dataset.origText}return}}
  try{return await BASE_REVIEW()}finally{if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent=btn.dataset.origText}}
};

/* =========================================================
   SECRETARIA — mesmo carrinho pode conter vários alunos.
   ========================================================= */
window.openSaleSnackRecipientsV172=function(mode='avulso'){
  const st=state.v160Sale,rows=window.saleFamilyStudentsV172?.(st)||[];if(!st?.student)return appMessage('Selecione um aluno.');if(rows.length<=1)return window.openSnackPlannerV163(mode,null,rows[0]?.id||st.student.id);
  openModal('Para quem é a programação?',`<div class="alert">Selecione um ou mais alunos desta conta familiar.</div><div class="v172-recipient-grid" style="margin-top:12px">${recipientCheckboxes(rows,'v172SaleRec')}</div><button class="btn btn-primary" style="width:100%;margin-top:14px" onclick="startSaleFamilySnackV172('${js(mode)}')">Continuar</button>`);
};
window.startSaleFamilySnackV172=function(mode){const st=state.v160Sale,rows=window.saleFamilyStudentsV172?.(st)||[],ids=selectedRecipientIds('v172SaleRec',rows);if(!ids.length)return appMessage('Selecione ao menos um aluno.');state.v172SaleSnack={active:true,ids,index:0,mode,drafts:[],lastStudent:null};launchSaleSnackV172(false)};
function launchSaleSnackV172(copy){const f=state.v172SaleSnack,rows=window.saleFamilyStudentsV172?.(state.v160Sale)||[],target=familyStudent(f.ids[f.index],rows);if(copy&&f.drafts[f.index-1])state.v1523OrderDraft=JSON.parse(JSON.stringify(f.drafts[f.index-1]));else state.v1523OrderDraft=null;state.v151OrderStudent=target;state.v151OrderContext='mixed_sale';state.v163SnackEditIndex=null;window.openParentOrderV150(f.mode,Boolean(copy&&state.v1523OrderDraft));setTimeout(()=>{const b=$('#v1523ReviewOrderBtn');if(b)b.textContent=f.index<f.ids.length-1?'Adicionar e continuar':'Adicionar ao carrinho';const t=$('#modalTitle');if(t)t.textContent=`Lanches — ${target.nome}`},0)}
window.launchSaleSnackCopyV172=function(copy){launchSaleSnackV172(Boolean(copy))};
async function captureSaleSnackV172(){const f=state.v172SaleSnack,st=state.v160Sale,rows=window.saleFamilyStudentsV172?.(st)||[],target=familyStudent(f.ids[f.index],rows),{draft,line}=plannerLineForStudentV172(target);st.cart.push(line);st.payments=[];st.operation='catalogo';window.saveSaleDraftV178?.();f.drafts[f.index]=draft;f.lastStudent=target;if(f.index<f.ids.length-1){const next=familyStudent(f.ids[f.index+1],rows);f.index++;openModal(`Programação de ${next.nome}`,`<div class="alert"><strong>${esc(target.nome)} já foi adicionado ao carrinho.</strong><br>Copie a programação para ${esc(next.nome)} ou monte uma diferente.</div><div class="actions" style="margin-top:14px"><button class="btn btn-primary" onclick="launchSaleSnackCopyV172(true)">Copiar programação de ${esc(target.nome)}</button><button class="btn btn-outline" onclick="launchSaleSnackCopyV172(false)">Montar do zero</button></div>`);return}state.v172SaleSnack=null;state.v151OrderStudent=null;state.v151OrderContext=null;state.v1523OrderDraft=null;state.v160Sale.step=2;returnToSaleModalV160()}

/* =========================================================
   PEDIDOS / MOVIMENTAÇÕES / PAGAMENTOS / NOTIFICAÇÕES — agregados.
   ========================================================= */
window.openParentMovementsV151=async function(){const rows=parentFamilyStudents();openModal(rows.length>1?'Movimentações da família':'Movimentações da conta','<div class="v151-inline-loader">Carregando...</div>');try{const [moves,checkouts]=await Promise.all([queryByFamily('movimentos_conta',rows),queryByFamily('pagamentos_checkout',rows)]);state.v172ParentMoves=moves.sort((a,b)=>String(b.criadoEm||'').localeCompare(String(a.criadoEm||'')));state.v172ParentCheckouts=checkouts;state.v172MoveFilter='todos';renderParentMovesV172()}catch(e){$('#modalBody').innerHTML=`<div class="alert danger">${esc(e.message)}</div>`}};
window.setParentMoveFilterV172=function(id){state.v172MoveFilter=id;renderParentMovesV172()};
function renderParentMovesV172(){const students=parentFamilyStudents(),filter=state.v172MoveFilter||'todos',all=state.v172ParentMoves||[],rows=all.filter(x=>rowBelongs(x,filter));$('#modalBody').innerHTML=`${filterBar(students,filter,'setParentMoveFilterV172')}<div class="v151-list">${rows.map(m=>{const v=movementAmountV151(m),name=m.alunoNome||findStudentName(m.alunoId,students),multi=Array.isArray(m.alunosIds)&&m.alunosIds.length>1;return `<div class="v151-ledger-card"><div><strong>${humanDate(m.criadoEm)}</strong>${students.length>1?`<div>${multi?'<span class="v172-student-tag">Operação familiar</span>':studentTag(familyStudent(m.alunoId,students)||{nome:name})}</div>`:''}</div><div><strong>${esc(movementLabelV151(m))}</strong><div class="muted" style="font-size:12px">${movementDescriptionV151(m)}</div>${m.saldoDepoisCentavos!==undefined?`<div class="muted" style="font-size:11px">Saldo da família após: ${signedV151(m.saldoDepoisCentavos)}</div>`:''}</div><div class="amount ${v>=0?'in':'out'}">${signedV151(v)}</div></div>`}).join('')||'<div class="empty">Nenhuma movimentação neste filtro.</div>'}</div>`}

window.openParentOrdersV151=async function(focusId=''){const students=parentFamilyStudents();openModal(students.length>1?'Pedidos da família':'Meus pedidos','<div class="v151-inline-loader">Carregando...</div>');try{const [p,f,o]=await Promise.all([queryByFamily('pedidos',students),queryByFamily('pedidos_farda',students),queryByFamily('pedidos_operacionais',students)]),rows=[...p.map(x=>({...x,tipoPedido:'cantina'})),...f.map(x=>({...x,tipoPedido:'farda'})),...o.map(x=>({...x,tipoPedido:'operacional'}))].sort((a,b)=>String(b.criadoEm||'').localeCompare(String(a.criadoEm||'')));state.v172ParentOrders=rows;state.v172OrderFilter='todos';if(focusId){const target=rows.find(x=>x.id===focusId);if(target&&target.tipoPedido!=='operacional')return openParentOrderDetailV151(target.tipoPedido,target.id)}renderParentOrdersV172()}catch(e){$('#modalBody').innerHTML=`<div class="alert danger">${esc(e.message)}</div>`}};
window.setParentOrderFilterV172=function(id){state.v172OrderFilter=id;renderParentOrdersV172()};
function familyOrderProgramLabelV178(o={}){if(o.tipoPedido!=='cantina')return'';const dates=[...new Set((Array.isArray(o.dias)?o.dias:[]).map(x=>String(x.dataChave||'').slice(0,10)).filter(Boolean).concat((Array.isArray(o.itens)?o.itens:[]).map(x=>String(x.dataChave||'').slice(0,10)).filter(Boolean)))].sort();if(!dates.length){const one=String(o.dataChave||o.dataEntrega||'').slice(0,10);if(one)dates.push(one)}if(!dates.length)return'';const fmtDate=v=>{const [y,m,d]=v.split('-');return y&&m&&d?`${d}/${m}/${y}`:v};if(dates.length===1)return `Programado para ${fmtDate(dates[0])}`;return `Programado de ${fmtDate(dates[0])} a ${fmtDate(dates[dates.length-1])} · ${dates.length} entrega(s)`}
function renderParentOrdersV172(){const students=parentFamilyStudents(),filter=state.v172OrderFilter||'todos',rows=(state.v172ParentOrders||[]).filter(x=>rowBelongs(x,filter));$('#modalBody').innerHTML=`${filterBar(students,filter,'setParentOrderFilterV172')}<div class="v151-list">${rows.map(o=>{const name=o.alunoNome||findStudentName(o.alunoId,students),status=o.statusAtendimento||o.statusPedido||o.statusPagamento||'confirmado',title=o.tipoPedido==='farda'?(o.produto||'Fardamento'):o.tipoPedido==='cantina'?(o.modalidade==='mensal'?'Lanches do mês':o.modalidade==='semanal'?'Lanches da semana':'Lanche programado'):(o.nome||'Pedido'),program=familyOrderProgramLabelV178(o);const onclick=o.tipoPedido==='operacional'?`openFamilyOperationalOrderV172('${js(o.id)}')`:`openParentOrderDetailV151('${js(o.tipoPedido)}','${js(o.id)}')`;return `<button class="v151-order-card v178-order-card" onclick="${onclick}"><div><h4>${esc(title)}</h4>${students.length>1?studentTag(familyStudent(o.alunoId,students)||{nome:name}):''}<div class="v178-order-meta"><span class="muted">Pedido em ${humanDate(o.criadoEm)} · ${fmt(o.totalCentavos||0)}</span>${program?`<span class="v178-order-program">${esc(program)}</span>`:''}</div><span class="v178-order-detail">Detalhar <span aria-hidden="true">›</span></span></div><div>${statusBadgeV151(status)}</div></button>`}).join('')||'<div class="empty">Nenhum pedido neste filtro.</div>'}</div>`}
window.openFamilyOperationalOrderV172=function(id){const o=(state.v172ParentOrders||[]).find(x=>x.id===id);if(!o)return;openModal('Detalhes do pedido',`<div class="v162-detail-hero"><div><small>${esc(o.alunoNome||findStudentName(o.alunoId,parentFamilyStudents()))}</small><strong>${esc(o.nome||'Pedido')}</strong><span>${humanDate(o.criadoEm)}</span></div><strong>${fmt(o.totalCentavos||0)}</strong></div><div class="v162-detail-grid"><div><small>Status</small><strong>${esc(statusLabelV151(o.statusAtendimento||o.statusPagamento||'-'))}</strong></div><div><small>Quantidade</small><strong>${Number(o.quantidade||1)}</strong></div></div>`)};

/* Fardamento: para família, escolha o destinatário antes de abrir o fluxo já validado. */
window.openParentUniformV151=function(){const rows=parentFamilyStudents();if(rows.length<=1){state.parentStudent=rows[0]||state.parentStudent;return BASE_UNIFORM()}openModal('Para quem é o fardamento?',`<div class="v172-recipient-grid">${rows.map(a=>`<button class="v172-recipient-card" onclick="openParentUniformForV172('${js(a.id)}')"><strong>${esc(a.nome)}</strong><span>${esc(a.turma||'')}</span></button>`).join('')}</div>`)};
window.openParentUniformForV172=function(id){const target=familyStudent(id,parentFamilyStudents());if(!target)return;state.parentStudent=target;BASE_UNIFORM()};

/* Notificações da família: todas primeiro, filtro opcional por aluno. */
window.openNotificationsPanelV134=async function(){if(state.user)return BASE_NOTIFICATIONS();const students=parentFamilyStudents(),rows=(await loadNotificationsForUserV134(120)).slice(0,80);state.v172FamilyNotifications=rows;state.v172NotifFilter='todos';renderFamilyNotificationsV172()};
window.setFamilyNotificationFilterV172=function(id){state.v172NotifFilter=id;renderFamilyNotificationsV172()};
function renderFamilyNotificationsV172(){const students=parentFamilyStudents(),filter=state.v172NotifFilter||'todos',rows=(state.v172FamilyNotifications||[]).filter(n=>filter==='todos'||String(n.alunoId||'')===String(filter)||(n.destinatariosAlunos||[]).map(String).includes(String(filter)));openModal('Notificações',`${filterBar(students,filter,'setFamilyNotificationFilterV172')}<div class="actions" style="margin-bottom:12px"><button class="btn btn-outline" onclick="markAllNotificationsReadV134()">Marcar todas como lidas</button></div><div class="notif-wrap-v134">${rows.length?rows.map(n=>notificationHtmlV134(n,true)).join(''):'<div class="empty-soft">Nenhuma notificação neste filtro.</div>'}</div>`)}

/* =========================================================
   ALUNOS E CONTAS — conta familiar para Secretaria/Gestão/Cantina.
   ========================================================= */
async function getFamilyDataV172(id){
  const primary=(state.students||[]).find(x=>x.id===id),students=staffFamilyStudents(primary);if(!primary)return null;
  const account=await getAccount(id);
  return{primary,students,account,moves:[],orders:[],uniforms:[],operational:[],occurrences:[],links:[],checkouts:[],sales:[],_tabLoaded:{},_tabDone:{},_tabLoading:{}};
}
window.openStudentDetails=openStudentDetails=async function(id){openModal('Conta familiar','<div class="v151-inline-loader">Carregando visão compartilhada...</div>');try{const d=await getFamilyDataV172(id);if(!d)throw new Error('Aluno não encontrado.');state.v172StaffFamily=d;state.v172StaffFamilyFilter='todos';state.v172StaffFamilyTab=state.user?.perfil==='cantina'?'lanches':'resumo';renderStaffFamilyShellV172()}catch(e){$('#modalBody').innerHTML=`<div class="alert danger">${esc(e.message)}</div>`}};
function renderStaffFamilyShellV172(){const d=state.v172StaffFamily,shared=d.students.length>1,role=state.user?.perfil,cantina=role==='cantina';$('#modalTitle').textContent=cantina?'Alunos vinculados':'Conta familiar';$('#modalBody').innerHTML=`<div class="v162-student-head"><div><span>${shared?`${d.students.length} alunos vinculados`:`${esc(d.primary.turma||'-')} · Matrícula ${esc(d.primary.matricula||'-')}`}</span><strong>${shared?'Conta compartilhada':esc(d.primary.nome)}</strong><small>Responsável financeiro: ${esc(d.primary.responsavelFinanceiro||'-')}</small></div>${cantina?'':`<span class="badge ${familyAccountBlockedV174(d.account)?'b-red':'b-green'}">${familyAccountBlockedV174(d.account)?'Conta bloqueada':'Conta liberada'}</span>`}</div><div class="v172-linked-grid">${d.students.map(a=>`<div>${studentTag(a)}<small>Matrícula ${esc(a.matricula||'-')}</small></div>`).join('')}</div>${filterBar(d.students,state.v172StaffFamilyFilter,'setStaffFamilyFilterV172')}<div class="v162-student-tabs">${cantina?`<button class="active" onclick="setStaffFamilyTabV172('lanches')">Lanches</button><button onclick="setStaffFamilyTabV172('pedidos')">Pedidos</button>`:`<button class="active" onclick="setStaffFamilyTabV172('resumo')">Resumo</button><button onclick="setStaffFamilyTabV172('lanches')">Lanches</button><button onclick="setStaffFamilyTabV172('pedidos')">Pedidos</button><button onclick="setStaffFamilyTabV172('movimentos')">Movimentações</button>`}</div><div id="v172StaffFamilyBody"></div>`;document.querySelector('.modal')?.classList.add('v162-modal-wide');
  /* A tela em si fecha normalmente. Só um detalhe aberto a partir daqui (ex.: Detalhar de
     uma movimentação) troca o X para "voltar", preservando a conta familiar em vez de
     perder o contexto inteiro ao fechar o detalhe. */
  const x=document.querySelector('#modalBack .modal-head .x');if(x){x.setAttribute('onclick','closeModal()');x.setAttribute('aria-label','Fechar')}
  renderStaffFamilyTabV172()}
window.returnToStaffFamilyV172=function(){if(!state.v172StaffFamily)return closeModal();renderStaffFamilyShellV172()};
window.openFamilyMovementDetailV172=async function(id){await window.openMovementDetailV162(id,'staff');const x=document.querySelector('#modalBack .modal-head .x');if(x){x.setAttribute('onclick','returnToStaffFamilyV172()');x.setAttribute('aria-label','Voltar para a conta familiar')}};
window.setStaffFamilyFilterV172=function(id){state.v172StaffFamilyFilter=id;renderStaffFamilyTabV172()};
window.setStaffFamilyTabV172=function(tab){state.v172StaffFamilyTab=tab;document.querySelectorAll('.v162-student-tabs button').forEach(b=>b.classList.toggle('active',b.textContent.toLowerCase().startsWith(tab==='movimentos'?'movimenta':tab)));renderStaffFamilyTabV172()};
function opStudentTag(row,d){const a=familyStudent(row.alunoId,d.students);return d.students.length>1?studentTag(a||{nome:row.alunoNome||'Aluno'}):''}
function dayLabelV173(day){try{return new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'})}catch(_){return String(day||'-')}}
/* Mostra "o que foi pago" (itens) e "como se deu" (forma de pagamento, via methodLabelV151 -
   mesma tradução já usada no extrato da família no Meu Piaget) direto na linha, sem precisar
   abrir Detalhar — a movimentação já carrega os dois dados desde o lançamento original
   (registrar-operacao-presencial / confirmação InfinitePay). compositeDescV173 só cobre o
   valor da operação, não os itens, por isso completamos com movementItemsLabelV173 quando a
   linha é uma compra consolidada. */
function movementItemsLabelV173(x){
  const items=Array.isArray(x.itens)?x.itens:[];if(!items.length)return '';
  const label=items.map(i=>`${Number(i.quantidade||1)>1?`${i.quantidade}× `:''}${i.nome||'Item'}`).slice(0,4).join(', ');
  return items.length>4?`${label}…`:label
}
async function loadStaffFamilyTabV221(tab,{more=false}={}){
  const d=state.v172StaffFamily;if(!d)return;
  d._tabLoaded=d._tabLoaded||{};d._tabDone=d._tabDone||{};d._tabLoading=d._tabLoading||{};
  if(d._tabLoading[tab])return d._tabLoading[tab];if(d._tabLoaded[tab]&&!more)return;
  const task=(async()=>{
    if(typeof window.loadFamilyHistoryWindowV221!=='function'){
      if(tab==='resumo'){const [occ,ord,uni,op]=await Promise.all([queryByFamily('ocorrencias_entrega',d.students,{arrayField:null}),queryByFamily('pedidos',d.students),queryByFamily('pedidos_farda',d.students),queryByFamily('pedidos_operacionais',d.students)]);d.occurrences=occ;d.orders=ord;d.uniforms=uni;d.operational=op;d._tabDone[tab]=true}
      else if(tab==='lanches'){const [occ,cons]=await Promise.all([queryByFamily('ocorrencias_entrega',d.students,{arrayField:null}),queryByFamily('movimentos_conta',d.students)]);d.occurrences=occ;d.consumosAvulsos=cons.filter(m=>String(m.subtipo||'')==='consumo_cantina');d._tabDone[tab]=true}
      else if(tab==='movimentos'){d.moves=await queryByFamily('movimentos_conta',d.students);d._tabDone[tab]=true}
      else{[d.orders,d.uniforms,d.operational]=await Promise.all([queryByFamily('pedidos',d.students),queryByFamily('pedidos_farda',d.students),queryByFamily('pedidos_operacionais',d.students)]);d._tabDone[tab]=true}
    }else if(tab==='resumo'){
      const compact=window.queryFamilyRecordsV221||queryByFamily;
      const [occ,ord,uni,op]=await Promise.all([
        compact('ocorrencias_entrega',d.students,{arrayField:null,mode:'compact',limit:8}),compact('pedidos',d.students,{mode:'compact',limit:8}),compact('pedidos_farda',d.students,{mode:'compact',limit:8}),compact('pedidos_operacionais',d.students,{mode:'compact',limit:8})
      ]);d.occurrences=occ;d.orders=ord;d.uniforms=uni;d.operational=op;d._tabDone[tab]=true;
    }else if(tab==='lanches'){
      const [h,hc]=await Promise.all([
        window.loadFamilyHistoryWindowV221('staff_family_lanches','ocorrencias_entrega',d.students,{arrayField:null,orderField:'criadoEm',pageSize:30,reset:!more}),
        window.loadFamilyHistoryWindowV221('staff_family_lanches_consumo','movimentos_conta',d.students,{orderField:'criadoEm',pageSize:30,reset:!more})
      ]);d.occurrences=h.merged;d.consumosAvulsos=(hc.merged||[]).filter(m=>String(m.subtipo||'')==='consumo_cantina');d._tabDone[tab]=h.done&&hc.done;
    }else if(tab==='movimentos'){
      const h=await window.loadFamilyHistoryWindowV221('staff_family_movimentos','movimentos_conta',d.students,{orderField:'criadoEm',pageSize:30,reset:!more});d.moves=h.merged;d._tabDone[tab]=h.done;
    }else if(tab==='pedidos'){
      const [o,u,p]=await Promise.all([
        window.loadFamilyHistoryWindowV221('staff_family_orders','pedidos',d.students,{orderField:'criadoEm',pageSize:30,reset:!more}),
        window.loadFamilyHistoryWindowV221('staff_family_uniforms','pedidos_farda',d.students,{orderField:'criadoEm',pageSize:30,reset:!more}),
        window.loadFamilyHistoryWindowV221('staff_family_operational','pedidos_operacionais',d.students,{orderField:'criadoEm',pageSize:30,reset:!more})
      ]);d.orders=o.merged;d.uniforms=u.merged;d.operational=p.merged;d._tabDone[tab]=o.done&&u.done&&p.done;
    }
    d._tabLoaded[tab]=true;
  })().finally(()=>{delete d._tabLoading[tab]});d._tabLoading[tab]=task;return task;
}
window.loadMoreStaffFamilyTabV221=async function(){const d=state.v172StaffFamily,tab=state.v172StaffFamilyTab;if(!d||!tab)return;const h=$('#v172StaffFamilyBody');if(h)h.insertAdjacentHTML('beforeend','<div id="v221FamilyMoreLoader" class="v151-inline-loader">Carregando mais...</div>');try{await loadStaffFamilyTabV221(tab,{more:true});renderStaffFamilyTabV172({skipLoad:true})}catch(e){document.getElementById('v221FamilyMoreLoader')?.remove();appMessage(e.message,{title:'Não foi possível carregar mais registros',tone:'danger'})}};
async function renderStaffFamilyTabV172({skipLoad=false}={}){
  const d=state.v172StaffFamily,h=$('#v172StaffFamilyBody');if(!d||!h)return;const tab=state.v172StaffFamilyTab||'resumo';
  if(!skipLoad&&!d._tabLoaded?.[tab]){h.innerHTML='<div class="v151-inline-loader">Carregando este bloco...</div>';try{await loadStaffFamilyTabV221(tab)}catch(e){h.innerHTML=`<div class="alert danger"><strong>Não foi possível carregar este bloco.</strong><br>${esc(e.message||'Falha de consulta.')}</div><div class="actions"><button class="btn btn-light" onclick="renderStaffFamilyTabV172()">Tentar novamente</button></div>`;return}}
  const f=state.v172StaffFamilyFilter||'todos',moves=(d.moves||[]).filter(x=>rowBelongs(x,f)),occ=(d.occurrences||[]).filter(x=>rowBelongs(x,f)),orders=[...(d.orders||[]).map(x=>({...x,tipoPedido:'cantina'})),...(d.uniforms||[]).map(x=>({...x,tipoPedido:'farda'})),...(d.operational||[]).map(x=>({...x,tipoPedido:'operacional'}))].filter(x=>rowBelongs(x,f)).sort((a,b)=>String(b.criadoEm||'').localeCompare(String(a.criadoEm||''))),more=!d._tabDone?.[tab]&&tab!=='resumo',moreHtml=more?'<div class="actions" style="margin-top:12px"><button class="btn btn-light" onclick="loadMoreStaffFamilyTabV221()">Carregar mais histórico</button></div>':'<div class="tiny-v130" style="margin-top:10px">Fim dos registros carregados.</div>';
  if(tab==='resumo'){
    const net=typeof accountNet==='function'?accountNet(d.account):Number(d.account.saldoContaCentavos||0),canAccess=['secretaria','gestao','admin'].includes(state.user?.perfil),creditRows=(d.students||[]).map(a=>{const origin=String(a.origemAutorizacaoConsumo||''),parentOwns=origin==='responsavel'||String(d.account.origemAutorizacaoConsumo||'')==='responsavel',adminRule=typeof a.consumoCreditoAutorizado==='boolean'&&!parentOwns,authorized=adminRule?Boolean(a.consumoCreditoAutorizado):Boolean(d.account.autorizadoSemSaldo),limit=adminRule?Number(a.limiteConsumoCentavos||0):Number(d.account.limiteFiadoCentavos||0),source=adminRule?(origin==='administrativa_pre_implantacao'?'Pré-implantação':'Administrativa'):(parentOwns?'Responsável':'Sem regra administrativa individual');return{a,authorized,limit,source,adminRule,parentOwns}});
    h.innerHTML=`<div class="v162-balance-grid"><div><small>Saldo da família</small><strong class="${net>=0?'v162-positive':'v162-negative'}">${net>=0?'+':''}${fmt(net)}</strong></div><div><small>Crédito disponível</small><strong>${fmt(Math.max(0,net))}</strong></div><div><small>Saldo em aberto</small><strong>${fmt(Math.max(0,-net))}</strong></div><div><small>Limite compartilhado</small><strong>${fmt(d.account.limiteFiadoCentavos||0)}</strong></div></div><details class="v172-actions-menu"><summary class="btn btn-primary">Ações ▾</summary><div class="v172-actions-panel"><button class="btn btn-primary" onclick="openAccountPaymentV141('${js(d.primary.id)}','staff')">Gerar cobrança</button><button class="btn btn-green" onclick="registerManualPaymentV141('${js(d.primary.id)}')">Registrar pagamento</button><button class="btn btn-outline" onclick="toggleManualBlock('${js(d.primary.id)}',${!familyAccountBlockedV174(d.account)})">${familyAccountBlockedV174(d.account)?'Desbloquear conta':'Bloquear conta'}</button>${canAccess?`<button class="btn btn-orange" onclick="openManualOpenOperationV173('${js(d.primary.id)}')">Lançar pendência anterior</button><button class="btn btn-light" onclick="openEditResponsibleV223('${js(d.primary.id)}')">Editar responsável</button><button class="btn btn-light" onclick="openEditBuyerV227('${js(d.primary.id)}')">Editar comprador padrão</button><button class="btn btn-light" onclick="openPagadoresManagerV1('${js(d.primary.id)}')">Pagadores salvos</button><button class="btn btn-light" onclick="openResponsibleAccessManagerV130('${js(d.primary.id)}')">Acesso Meu Piaget</button><button class="btn btn-light" onclick="quickSendResetLinkV1('${js(d.primary.id)}')">Enviar link de redefinição de senha</button><button class="btn btn-light" onclick="downloadFirstAccessCardV172('${js(d.primary.id)}')">Baixar primeiro acesso</button>`:''}</div></details>${canAccess?`<section style="margin-top:16px"><div class="card-title">Autorização de consumo por aluno</div><div class="muted" style="margin-bottom:8px">A escola pode manter uma autorização administrativa individual enquanto o responsável ainda não assumiu essa configuração. Quando ele alterar a autorização no Meu Piaget, a regra familiar passa a prevalecer.</div>${creditRows.map(r=>`<div class="v162-mini-card"><div><strong>${esc(r.a.nome||'Aluno')}</strong><span>${esc(r.source)} · ${r.authorized?'Liberado':'Bloqueado'}${r.authorized?` · limite ${fmt(r.limit)}`:''}</span></div><button class="btn btn-light" onclick="openStudentCreditV223('${js(r.a.id)}')">${r.parentOwns?'Ver regra':'Editar autorização'}</button></div>`).join('')||'<div class="empty-soft">Nenhum aluno vinculado.</div>'}</section>`:''}<div class="v162-overview-grid" style="margin-top:16px"><section><div class="card-title">Próximos lanches</div>${occ.filter(x=>String(x.dataChave||'')>=dateKey()).sort((a,b)=>String(a.dataChave||'').localeCompare(String(b.dataChave||''))).slice(0,5).map(x=>`<div class="v162-mini-card"><div>${opStudentTag(x,d)}<strong>${esc(x.dataChave||'-')}</strong><span>${(x.itens||[]).map(i=>`${i.quantidade||1}× ${esc(i.nome||'Item')}`).join(', ')}</span></div><span class="badge">${esc(statusLabelV151(x.status||'pendente'))}</span></div>`).join('')||'<div class="empty-soft">Nenhum lanche programado.</div>'}</section><section><div class="card-title">Pedidos recentes</div>${orders.slice(0,5).map(x=>`<div class="v162-mini-card"><div>${opStudentTag(x,d)}<strong>${esc(x.nome||x.produto||'Pedido')}</strong><span>${humanDate(x.criadoEm)} · ${fmt(x.totalCentavos||0)}</span></div></div>`).join('')||'<div class="empty-soft">Nenhum pedido.</div>'}</section></div>`;return
  }

  if(tab==='lanches'){
    /* Programação (ocorrencias_entrega) e consumo avulso de cantina são dois sistemas que
       não se falam — juntos aqui, na mesma lista cronológica, com data+hora e valor de cada
       item, é o que deixa visível (sem precisar clicar em nada) se o mesmo lanche está sendo
       contado duas vezes. */
    const avulsos=(d.consumosAvulsos||[]).filter(x=>rowBelongs(x,f)),combined=[...occ.map(x=>({...x,_origem:'Programação'})),...avulsos.map(x=>({...x,_origem:'Consumo avulso'}))].sort((a,b)=>String(b.criadoEm||'').localeCompare(String(a.criadoEm||'')));
    h.innerHTML=(combined.length?combined.map(x=>{
      const valor=x._origem==='Consumo avulso'?Math.abs(Number(x.valorCentavos||0)):Number(x.valorCentavos||(x.itens||[]).reduce((s,i)=>s+Number(i.totalCentavos||0),0));
      return `<div class="v162-mini-card"><div>${opStudentTag(x,d)}<strong>${(x.itens||[]).map(i=>`${i.quantidade||1}× ${esc(i.nome||'Item')}`).join(', ')||'Lanche'}</strong><span>${humanDate(x.criadoEm)} · ${x._origem} · ${fmt(valor)}</span></div>${x._origem==='Programação'?`<span class="badge">${esc(statusLabelV151(x.status||'-'))}</span>`:''}</div>`;
    }).join(''):'<div class="empty">Nenhum lanche neste filtro.</div>')+moreHtml;return
  }
  if(tab==='pedidos'){h.innerHTML=(orders.length?orders.map(x=>{const type=x.tipoPedido==='farda'?'farda':x.tipoPedido==='operacional'?'operacional':'cantina';return `<div class="v162-mini-card"><div>${opStudentTag(x,d)}<strong>${esc(x.nome||x.produto||(type==='cantina'?'Pedido de cantina':'Pedido'))}</strong><span>${humanDate(x.criadoEm)} · ${fmt(x.totalCentavos||0)}</span></div><span class="badge">${esc(statusLabelV151(x.statusAtendimento||x.statusPedido||x.statusPagamento||'-'))}</span><button class="btn btn-light" onclick="openAdminOrderDetailV162('${type}','${js(x.id)}')">Detalhar</button></div>`}).join(''):'<div class="empty">Nenhum pedido neste filtro.</div>')+moreHtml;return}
  if(tab==='movimentos'){
    /* Compra + pagamento da mesma venda viram uma linha só (uma operação econômica = um
       lançamento na tela), em vez de dois lançamentos crus desencontrados. Consolida sobre
       o conjunto completo antes de filtrar por aluno, para não quebrar o pareamento quando
       a família tem mais de um aluno vinculado. Agrupado em blocos por dia, estilo extrato
       bancário, com o saldo de fechamento de cada dia. */
    const consolidated=window.consolidateFamilyMovementsV173(d.moves||[]).filter(x=>rowBelongs(x,f)).sort((a,b)=>String(b.criadoEm||'').localeCompare(String(a.criadoEm||'')));
    const dayGroups=[];for(const x of consolidated){const day=String(x.dataChave||String(x.criadoEm||'').slice(0,10)||'-'),last=dayGroups[dayGroups.length-1];if(last&&last.day===day)last.rows.push(x);else dayGroups.push({day,rows:[x]})}
    h.innerHTML=(dayGroups.length?dayGroups.map(({day,rows})=>{
      const closing=rows[0]?.saldoDepoisCentavos,rowsHtml=rows.map(x=>{
        const composite=Boolean(x._composite),impact=composite?Number(x.impactoSaldoCentavos||0):movementAmountV151(x),title=composite?window.compositeTitleV173(x):movementLabelV151(x),detailId=composite?(x._purchase?.id||x.id):x.id,formaLabel=methodLabelV151(x.formaPagamento||x.origem),descParts=[composite?window.compositeDescV173(x):movementDescriptionV151(x),composite?movementItemsLabelV173(x):''].filter(Boolean);
        return `<div class="v173-ledger-row"><div>${opStudentTag(x,d)}<strong>${esc(title)}</strong><span>${humanDate(x.criadoEm)}${formaLabel&&formaLabel!=='-'?` · ${esc(formaLabel)}`:''}</span>${descParts.length?`<small class="muted">${esc(descParts.join(' · '))}</small>`:''}</div><div class="v173-ledger-value"><strong class="${impact>=0?'v162-positive':'v162-negative'}">${signedV151(impact)}</strong><button class="btn btn-light" onclick="openFamilyMovementDetailV172('${js(detailId)}')">Detalhar</button></div></div>`;
      }).join('');
      return `<div class="v173-day-block"><div class="v173-day-head"><strong>${esc(dayLabelV173(day))}</strong>${closing!==undefined&&closing!==null?`<span>Saldo do dia <strong class="${closing>=0?'v162-positive':'v162-negative'}">${signedV151(closing)}</strong></span>`:''}</div>${rowsHtml}</div>`;
    }).join(''):'<div class="empty">Nenhuma movimentação neste filtro.</div>')+moreHtml;return
  }
}
window.renderStaffFamilyTabV172=renderStaffFamilyTabV172;

/* =========================================================
   ACESSO DA FAMÍLIA DENTRO DE ALUNOS E CONTAS.
   ========================================================= */

window.openResponsibleAccessManagerV130=async function(alunoId){
  const a=(state.students||[]).find(x=>String(x.id)===String(alunoId));if(!a)return;
  const rid=familyKey(a);if(!rid)return appMessage('Prepare a base oficial de responsáveis antes de gerenciar este acesso.');
  try{
    const [ac,reqs,links]=await Promise.all([
      db.collection('responsaveis_acesso').doc(rid).get(),
      db.collection('solicitacoes_reset_responsavel').where('responsavelId','==',rid).get(),
      db.collection('reset_senha_responsavel').where('responsavelId','==',rid).get()
    ]);
    const data=ac?.exists?ac.data():null,children=staffFamilyStudents(a),hasPassword=Boolean(data?.senhaHash),active=Boolean(data?.ativo&&hasPassword);
    const status=!hasPassword?'Primeiro acesso pendente':active?'Senha ativa':'Acesso bloqueado';
    openModal('Acesso ao Meu Piaget',`<div class="mini-breakdown"><span><span>Conta familiar</span><strong>${children.length} aluno(s)</strong></span><span><span>Status</span><strong>${status}</strong></span>${data?.ultimoAcessoEm?`<span><span>Último acesso</span><strong>${humanDate(data.ultimoAcessoEm)}</strong></span>`:''}</div><div class="v167-linked-students">${children.map(x=>`<div class="student-row"><div><strong>${esc(x.nome)}</strong><div class="muted">${esc(x.turma||'-')} · ${esc(x.matricula||'-')}</div></div></div>`).join('')}</div><div class="alert" style="margin-top:12px">O login é único para esta família. O comprador de uma operação pode ser outra pessoa.</div><div class="actions" style="margin-top:14px"><button class="btn btn-primary" onclick="generateParentResetLinkV130('${js(alunoId)}')">Gerar link de redefinição</button><button class="btn btn-light" onclick="downloadFirstAccessCardV172('${js(alunoId)}')">Baixar primeiro acesso</button>${hasPassword&&!active?`<button class="btn btn-green" onclick="reactivateFamilyAccessV172('${js(alunoId)}')">Desbloquear acesso</button>`:`<button class="btn btn-red" onclick="blockParentAccessV130('${js(alunoId)}')">Bloquear acesso</button>`}</div><div id="parentResetLinkHostV130" style="margin-top:14px"></div><div class="tiny-v130" style="margin-top:12px">Solicitações históricas: ${reqs.docs.length} · Links gerados: ${links.docs.length}</div>`);
  }catch(e){console.warn('responsible-access-v221',e);appMessage(`Não foi possível carregar o histórico de acesso: ${e.message||'falha de leitura'}`)}
};
/* RC2.7.79: atalho de um clique pedido pela secretaria - "Acesso Meu Piaget" já abria a tela
   certa, mas exigia um segundo clique em "Gerar link de redefinição" lá dentro. Esse botão faz
   os dois passos de uma vez: abre a mesma tela (com o histórico de solicitações) e já deixa o
   link pronto pra copiar. */
window.quickSendResetLinkV1=async function(alunoId){
  await openResponsibleAccessManagerV130(alunoId);
  await generateParentResetLinkV130(alunoId);
};
window.reactivateFamilyAccessV172=async function(alunoId){
  const a=(state.students||[]).find(x=>String(x.id)===String(alunoId)),rid=familyKey(a);if(!rid)return;
  try{await staffApiV167('/api/gestao-familias',{acao:'reativar_acesso',responsavelId:rid});closeModal();toast('Acesso familiar desbloqueado.')}catch(e){appMessage(e.message)}
};

window.downloadFirstAccessCardV172=async function(alunoId){
  const a=(state.students||[]).find(x=>x.id===alunoId);if(!a)return;const rid=familyKey(a);if(!rid)return appMessage('Responsável financeiro não identificado.');
  try{
    const r=await db.collection('responsaveis_financeiros').doc(rid).get(),resp=r.exists?r.data():{},children=staffFamilyStudents(a),url=typeof familyPublicUrlV178==='function'?familyPublicUrlV178('/'):'https://meupiaget.com.br/';
    await ensureJsPdfV175();
    const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'});let y=typeof window.drawFamilyDocumentHeaderV178==='function'?await window.drawFamilyDocumentHeaderV178(pdf,'Primeiro acesso ao Meu Piaget','Acesso digital da família · Escola Piaget'):28;
    pdf.setTextColor(28,34,55);pdf.setFont('helvetica','bold');pdf.setFontSize(11);pdf.text(children.length>1?`Conta familiar · ${children.length} alunos vinculados`:`Aluno: ${a.nome}`,15,y);y+=8;
    if(children.length>1){pdf.setFont('helvetica','normal');pdf.setFontSize(8.5);pdf.setTextColor(92,99,120);const names=children.map(x=>`${x.nome} (${x.turma||'-'})`).join(' · '),wrapped=pdf.splitTextToSize(names,178);pdf.text(wrapped,15,y);y+=Math.max(9,wrapped.length*4.5)}
    pdf.setFillColor(247,248,253);pdf.setDrawColor(229,232,243);pdf.roundedRect(15,y,180,54,3,3,'FD');pdf.setTextColor(92,99,120);pdf.setFont('helvetica','bold');pdf.setFontSize(7.5);pdf.text('RESPONSÁVEL FINANCEIRO',21,y+8);pdf.setTextColor(28,34,55);pdf.setFontSize(10.5);pdf.text(pdf.splitTextToSize(resp.nome||a.responsavelFinanceiro||'Responsável cadastrado',166),21,y+14);
    pdf.setTextColor(92,99,120);pdf.setFontSize(7.5);pdf.text('CPF PARA LOGIN',21,y+27);pdf.setTextColor(28,34,55);pdf.setFontSize(10);pdf.text(`Use o CPF completo do responsável financeiro · final ${resp.cpfFinal||'----'}`,21,y+33);
    pdf.setTextColor(92,99,120);pdf.setFontSize(7.5);pdf.text('MATRÍCULA PARA O PRIMEIRO ACESSO',21,y+43);pdf.setTextColor(44,56,150);pdf.setFontSize(14);pdf.text(String(a.matricula||'-'),21,y+50);y+=64;
    pdf.setTextColor(44,56,150);pdf.setFont('helvetica','bold');pdf.setFontSize(11);pdf.text('Como entrar',15,y);y+=7;pdf.setTextColor(60,66,84);pdf.setFont('helvetica','normal');pdf.setFontSize(9);
    const steps=['1. Toque no botão abaixo para abrir o Meu Piaget.','2. Escolha “Primeiro acesso”.','3. Informe o CPF completo do responsável financeiro e a matrícula indicada acima. Se houver mais de um aluno vinculado, a matrícula de qualquer um deles também pode ser usada.','4. Crie sua senha definitiva. Nos próximos acessos, use o CPF e a senha criada.'];
    for(const step of steps){const w=pdf.splitTextToSize(step,172);pdf.text(w,18,y);y+=w.length*4.7+3}
    y+=3;pdf.setFillColor(44,56,150);pdf.roundedRect(15,y,84,12,2,2,'F');pdf.setTextColor(255);pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.textWithLink('ABRIR MEU PIAGET',57,y+7.5,{url,align:'center'});try{const qr=await qrDataUrlV110(url);if(qr)pdf.addImage(qr,'PNG',164,y-2,24,24)}catch(_){ }pdf.setTextColor(92,99,120);pdf.setFont('helvetica','normal');pdf.setFontSize(7.5);pdf.text('meupiaget.com.br',106,y+7);y+=25;
    pdf.setFillColor(252,249,241);pdf.setDrawColor(255,152,31);pdf.roundedRect(15,y,180,23,3,3,'FD');pdf.setTextColor(60,66,84);pdf.setFontSize(8.5);pdf.text(pdf.splitTextToSize('Se você já tiver feito o primeiro acesso, entre normalmente com o CPF do responsável e a senha criada. Em caso de dificuldade ou esquecimento, entre em contato com a Secretaria para receber um link de redefinição.',170),20,y+7);
    pdf.save(`meu-piaget-primeiro-acesso-${String(a.matricula||a.id)}.pdf`);toast('PDF de primeiro acesso gerado.');
  }catch(e){appMessage(e.message)}
};

/* Usuários e Acessos fica exclusivamente para usuários internos e somente Gestão. */
window.renderUsuariosAcessosV130=async function(){if(!['admin','gestao'].includes(state.user?.perfil))return navigate('alunos');try{const users=(typeof window.allCollectionRowsV221==='function'?await window.allCollectionRowsV221('usuarios_acesso',100):(await db.collection('usuarios_acesso').get()).docs.map(d=>({id:d.id,...d.data()}))).sort((a,b)=>String(a.nome||'').localeCompare(String(b.nome||''),'pt-BR'));$('#mainContent').innerHTML=pageHeader('Usuários e acessos','Perfis internos da Equipe Piaget.',`<button class="btn btn-primary" onclick="openUserProfileV130()">Novo perfil</button>`)+`<div class="grid g2"><div class="card"><div class="card-head"><div class="card-title">Equipe interna</div></div><div class="card-body"><div class="alert">Gerencie aqui somente acessos de Gestão, Secretaria e Cantina. O acesso das famílias fica em <strong>Alunos e Contas</strong>.</div><div style="margin-top:12px">${users.map(u=>userRowHtmlV130(u)).join('')||'<div class="empty">Nenhum usuário configurado.</div>'}</div></div></div><div class="card"><div class="card-head"><div class="card-title">Permissões por perfil</div></div><div class="card-body"><div class="perm-grid-v130">${['admin','gestao','secretaria','cantina'].map(p=>`<div class="perm-chip-v130"><strong>${roleLabelV130(p)}</strong><br>${permissionListV166(p).join(', ')}</div>`).join('')}</div></div></div></div>`}catch(e){$('#mainContent').innerHTML=pageHeader('Usuários e acessos','Falha ao carregar perfis internos.')+`<div class="alert danger"><strong>Não foi possível carregar os usuários.</strong><br>${esc(e.message||'Falha de consulta.')}</div><button class="btn btn-primary" onclick="renderUsuariosAcessosV130()">Tentar novamente</button>`}};

/* CSS isolado */
const style=document.createElement('style');style.textContent=`
.v172-family-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin:12px 0}.v172-family-student,.v172-linked-grid>div{border:1px solid #e6e8f2;border-radius:12px;padding:10px;background:#fff}.v172-family-student strong,.v172-linked-grid strong{display:block}.v172-family-student span,.v172-linked-grid small{display:block;color:#667085;font-size:12px;margin-top:3px}.v172-filter-bar{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0}.v172-filter-bar .btn{padding:7px 11px}.v172-student-tag{display:inline-flex;align-items:center;background:#eef0ff;color:#29358e;border-radius:999px;padding:3px 8px;font-size:11px;font-weight:700;margin:3px 0}.v172-recipient-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}.v172-recipient-choice{display:flex;gap:10px;align-items:center;border:1px solid #e5e7eb;border-radius:12px;padding:12px;cursor:pointer}.v172-recipient-choice input{width:20px;height:20px}.v172-recipient-choice span,.v172-recipient-choice small{display:block}.v172-recipient-card{border:1px solid #e5e7eb;border-radius:12px;background:#fff;padding:14px;text-align:left;cursor:pointer}.v172-recipient-card strong,.v172-recipient-card span{display:block}.v172-recipient-card span{color:#667085;margin-top:4px}.v172-family-review{display:grid;gap:8px}.v172-family-review-row{display:flex;justify-content:space-between;align-items:center;border:1px solid #e8e9f1;border-radius:12px;padding:12px}.v172-family-review-row>div:last-child{text-align:right}.v172-family-review-row span{display:block}.v172-order-button{width:100%;border:0;text-align:left;background:#fff;cursor:pointer}.v178-order-card{text-align:left}.v178-order-meta{display:flex;flex-direction:column;gap:4px;margin-top:6px}.v178-order-program{font-size:12px;font-weight:700;color:#2c3896}.v178-order-detail{display:inline-flex;align-items:center;gap:4px;margin-top:9px;font-size:12px;font-weight:800;color:#2c3896}.v172-linked-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin:12px 0}
@media(max-width:640px){.v172-family-strip,.v172-recipient-grid,.v172-linked-grid{grid-template-columns:1fr}.v172-family-review-row{align-items:flex-start;gap:8px}}
`;document.head.appendChild(style);

window.renderParentOrdersV172=renderParentOrdersV172;
window.PiagetFamilySharedV172={VERSION,familyStudents,parentFamilyStudents,staffFamilyStudents};
})();
