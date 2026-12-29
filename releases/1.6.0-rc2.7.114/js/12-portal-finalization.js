/* Escola Piaget — RC1.2: checkout, comprador, programação e diálogos operacionais */
const V157_VERSION='1.6.0-rc2.7.114';
const V157_DIALOG_KEEP=Symbol('dialog_keep');
const V157_FINAL_DELIVERY=new Set(['entregue','aluno_ausente','ausente','nao_entregue','cancelado','cancelado_responsavel','remarcado','encerrado']);
let v157DialogResolve=null;

function ensureSystemDialogV157(){
  let back=document.getElementById('systemDialogV157');
  if(back)return back;
  back=document.createElement('div');
  back.id='systemDialogV157';
  back.className='v157-dialog-back';
  back.setAttribute('aria-hidden','true');
  back.innerHTML='<section class="v157-dialog" role="dialog" aria-modal="true" aria-labelledby="v157DialogTitle"><header><strong id="v157DialogTitle">Atenção</strong><button type="button" class="v157-dialog-x" aria-label="Fechar">×</button></header><div class="v157-dialog-body" id="v157DialogBody"></div><footer id="v157DialogActions"></footer></section>';
  document.body.appendChild(back);
  back.querySelector('.v157-dialog-x').addEventListener('click',()=>closeSystemDialogV157(null));
  back.addEventListener('click',event=>{if(event.target===back)closeSystemDialogV157(null)});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&back.classList.contains('open'))closeSystemDialogV157(null)});
  return back;
}
function closeSystemDialogV157(value=null){
  const back=document.getElementById('systemDialogV157');
  if(back){back.classList.remove('open');back.setAttribute('aria-hidden','true')}
  document.body.classList.remove('v157-dialog-open');
  const resolve=v157DialogResolve;v157DialogResolve=null;if(resolve)resolve(value);
}
function openSystemDialogV157({title='Atenção',html='',buttons=[],wide=false,onReady=null,closeValue=null}={}){
  if(v157DialogResolve)closeSystemDialogV157(null);
  const back=ensureSystemDialogV157(),box=back.querySelector('.v157-dialog'),body=back.querySelector('#v157DialogBody'),actions=back.querySelector('#v157DialogActions');
  box.classList.toggle('wide',Boolean(wide));back.querySelector('#v157DialogTitle').textContent=title;body.innerHTML=html;actions.innerHTML='';
  return new Promise(resolve=>{
    v157DialogResolve=resolve;
    for(const config of buttons){
      const button=document.createElement('button');button.type='button';button.className=config.className||'btn btn-primary';button.textContent=config.label||'Continuar';
      button.addEventListener('click',async()=>{try{button.disabled=true;const result=config.onClick?await config.onClick({body,button,back}):config.value;if(result===V157_DIALOG_KEEP){button.disabled=false;return}closeSystemDialogV157(result===undefined?config.value:result)}catch(error){const host=body.querySelector('[data-dialog-error]');if(host){host.textContent=friendlySystemErrorV157(error);host.classList.remove('hidden')}else appMessage(friendlySystemErrorV157(error),{title:'Não foi possível concluir',tone:'danger'});button.disabled=false}});
      actions.appendChild(button);
    }
    back.classList.add('open');back.setAttribute('aria-hidden','false');document.body.classList.add('v157-dialog-open');
    requestAnimationFrame(()=>{const focus=body.querySelector('input:not([type="hidden"]),select,textarea,button')||actions.querySelector('button');focus?.focus();if(onReady)onReady({body,actions,back})});
  }).then(value=>value===undefined?closeValue:value);
}
function friendlySystemErrorV157(value,fallback='Não foi possível concluir a operação.'){
  const raw=String(value?.message||value||'').trim();if(!raw)return fallback;
  if(/firebase|firestore|permission[-_ ]?denied|failed[-_ ]?precondition|missing or insufficient permissions|collection\(|document\(|firebaseerror|network request failed|internal assertion/i.test(raw))return fallback;
  return raw.replace(/^error:\s*/i,'').replace(/^erro:\s*/i,'').trim()||fallback;
}
function appMessage(message,{title='Atenção',tone='info',buttonLabel='Entendi'}={}){
  const icon=tone==='danger'?'!':tone==='success'?'✓':'i',safe=friendlySystemErrorV157(message,String(message||'Não foi possível concluir a operação.'));
  return openSystemDialogV157({title,html:`<div class="v157-dialog-message ${tone}"><span>${icon}</span><p>${esc(safe)}</p></div>`,buttons:[{label:buttonLabel,className:'btn btn-primary',value:true}]});
}
function appConfirm(message,{title='Confirmar operação',confirmLabel='Confirmar',cancelLabel='Voltar',danger=false}={}){
  return openSystemDialogV157({title,html:`<div class="v157-dialog-message ${danger?'danger':'info'}"><span>${danger?'!':'?'}</span><p>${esc(String(message||''))}</p></div>`,buttons:[{label:cancelLabel,className:'btn btn-outline',value:false},{label:confirmLabel,className:danger?'btn btn-red':'btn btn-primary',value:true}]});
}
function appPrompt(message,{title='Informe os dados',label='Motivo',placeholder='',confirmLabel='Continuar'}={}){
  return openSystemDialogV157({title,html:`<p class="v157-dialog-copy">${esc(String(message||''))}</p><div class="fg"><label>${esc(label)}</label><textarea id="v157DialogPrompt" class="fi" rows="4" placeholder="${esc(placeholder)}"></textarea></div><div class="alert danger hidden" data-dialog-error></div>`,buttons:[{label:'Cancelar',className:'btn btn-outline',value:null},{label:confirmLabel,className:'btn btn-primary',onClick:({body})=>{const value=body.querySelector('#v157DialogPrompt')?.value.trim();if(!value){const error=body.querySelector('[data-dialog-error]');error.textContent='Preencha o campo para continuar.';error.classList.remove('hidden');return V157_DIALOG_KEEP}return value}}]});
}
window.appMessage=appMessage;window.appConfirm=appConfirm;window.appPrompt=appPrompt;

function cleanupLegacyCheckoutAttemptsV157(){
  try{for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&key.startsWith('vp_checkout_attempt_'))localStorage.removeItem(key)}}catch(error){}
}
cleanupLegacyCheckoutAttemptsV157();

function normalizeBuyerPhoneV157(value){const digits=String(value||'').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');return digits}
function normalizeBuyerV157(input={},student={}){return{name:String(input.name||input.nome||student.responsavelFinanceiro||'').trim(),phone_number:String(input.phone_number||input.phone||input.telefone||student.celularResponsavel||'').trim(),email:String(input.email||'').trim().toLowerCase()}}
function buyerIssuesV157(customer={}){const issues=[];if(customer.name.trim().length<3)issues.push('Informe o nome completo.');const digits=normalizeBuyerPhoneV157(customer.phone_number);if(![10,11].includes(digits.length))issues.push('Informe um telefone com DDD.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email))issues.push('Informe um e-mail válido.');return issues}
function buyerPhoneLabelV157(value){const d=normalizeBuyerPhoneV157(value);if(d.length===11)return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;if(d.length===10)return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;return value||'-'}
async function savedBuyerForCheckoutV157(student){const saved=typeof getSavedBuyerV151==='function'?await getSavedBuyerV151(student.id):typeof getSavedBuyerV141==='function'?await getSavedBuyerV141(student.id):{};return normalizeBuyerV157(saved,student)}
async function saveBuyerForCheckoutV157(student,customer){
  await db.collection('dados_pagamento_responsavel').doc(student.id).set({alunoId:student.id,alunoNome:student.nome,matricula:student.matricula||null,customer,atualizadoEm:nowIso(),atualizadoPorId:state.user?.id||'portal_responsavel',atualizadoPorNome:state.user?.nome||student.responsavelFinanceiro||'Responsável',atualizadoPorPerfil:state.user?.perfil||'responsavel'},{merge:true});
  await audit('dados_comprador_atualizados',{alunoId:student.id,descricao:'Dados do comprador conferidos antes do checkout.'}).catch(()=>{});
}
async function checkoutBuyerStepV157(student,{amountCentavos=0,description='Pagamento'}={}){
  const initial=await savedBuyerForCheckoutV157(student),complete=buyerIssuesV157(initial).length===0;
  const html=`<div class="v157-buyer-payment"><span>${esc(description)}</span><strong>${fmt(amountCentavos)}</strong></div><div id="v157BuyerSummary" class="v157-buyer-summary ${complete?'':'hidden'}"><div><strong id="v157BuyerSummaryName">${esc(initial.name)}</strong><span id="v157BuyerSummaryPhone">${esc(buyerPhoneLabelV157(initial.phone_number))}</span><span id="v157BuyerSummaryEmail">${esc(initial.email)}</span></div><button type="button" class="btn btn-light" id="v157BuyerEdit">Alterar</button></div><div id="v157BuyerEditor" class="${complete?'hidden':''}"><div class="${complete?'':'alert warn'}" id="v157BuyerInstruction">${complete?'':'Complete os dados para continuar.'}</div><div class="fg"><label>Nome completo</label><input id="v157BuyerName" class="fi" autocomplete="name" value="${esc(initial.name)}"></div><div class="form-row"><div class="fg"><label>Telefone</label><input id="v157BuyerPhone" class="fi" inputmode="tel" autocomplete="tel" value="${esc(initial.phone_number)}"></div><div class="fg"><label>E-mail</label><input id="v157BuyerEmail" class="fi" inputmode="email" autocomplete="email" value="${esc(initial.email)}"></div></div></div><div class="alert danger hidden" data-dialog-error></div>`;
  return openSystemDialogV157({title:'Dados do comprador',html,wide:true,onReady:({body})=>{body.querySelector('#v157BuyerEdit')?.addEventListener('click',()=>{body.querySelector('#v157BuyerSummary').classList.add('hidden');body.querySelector('#v157BuyerEditor').classList.remove('hidden');body.querySelector('#v157BuyerName')?.focus()})},buttons:[{label:'Voltar',className:'btn btn-outline',value:null},{label:'Continuar para o pagamento',className:'btn btn-green',onClick:async({body})=>{const editor=body.querySelector('#v157BuyerEditor'),editing=!editor.classList.contains('hidden'),customer=editing?normalizeBuyerV157({name:body.querySelector('#v157BuyerName').value,phone_number:body.querySelector('#v157BuyerPhone').value,email:body.querySelector('#v157BuyerEmail').value},student):initial,issues=buyerIssuesV157(customer);if(issues.length){const host=body.querySelector('[data-dialog-error]');host.innerHTML=issues.map(x=>`<div>${esc(x)}</div>`).join('');host.classList.remove('hidden');editor.classList.remove('hidden');body.querySelector('#v157BuyerSummary').classList.add('hidden');return V157_DIALOG_KEEP}await saveBuyerForCheckoutV157(student,customer);return customer}}]});
}
window.checkoutBuyerStepV157=checkoutBuyerStepV157;

function checkoutUrlV157(value){try{const url=new URL(String(value||''),location.origin);if(url.protocol!=='https:')return '';const host=url.hostname.toLowerCase();if(!(host==='infinitepay.io'||host.endsWith('.infinitepay.io')||host.endsWith('.infinitepay.com.br')||host.endsWith('.cloudwalk.io')))return '';return url.href}catch(error){return ''}}
function newCheckoutAttemptV157(){try{return crypto.randomUUID()}catch(error){return `piaget-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,11)}`}}
async function requestCheckoutV157(payload,{button=null,statusHost=null}={}){
  const idTentativa=newCheckoutAttemptV157(),body={...payload,idTentativa,forceNewLink:true,clientVersion:V157_VERSION};
  const original=button?.textContent||'',controller=new AbortController();let phaseTimer=null,timeout=null;
  if(button){button.disabled=true;button.textContent='Validando...';phaseTimer=setTimeout(()=>{if(button)button.textContent='Gerando pagamento...'},1800)}
  if(statusHost)statusHost.innerHTML='<div class="v151-inline-loader">Preparando o pagamento...</div>';
  try{
    timeout=setTimeout(()=>controller.abort(),30000);
    const headers={'Content-Type':'application/json','X-Piaget-Version':V157_VERSION};
    try{const current=typeof authObjV130==='function'?authObjV130()?.currentUser:null;if(current){const idToken=await current.getIdToken();if(idToken)headers.Authorization=`Bearer ${idToken}`}}catch(_){}
    const response=await fetch('/api/criar-checkout',{method:'POST',credentials:'same-origin',headers,body:JSON.stringify(body),signal:controller.signal}),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'Não foi possível criar o pagamento.');
    if(data.sem_checkout)return data;
    if(data.preparando)return data;
    const url=checkoutUrlV157(data.checkout_url);if(!url)throw new Error('A InfinitePay não devolveu um link de pagamento válido. Tente gerar novamente.');
    return {...data,checkout_url:url};
  }catch(error){
    if(error?.name==='AbortError'){const e=new Error('A geração demorou além do esperado. Consulte Pagamentos pendentes antes de tentar novamente.');e.checkoutPending=true;throw e}
    throw error;
  }finally{clearTimeout(timeout);clearTimeout(phaseTimer);if(button){button.disabled=false;button.textContent=original||'Continuar'}}
}
window.requestCheckoutV154=requestCheckoutV157;window.requestCheckoutV157=requestCheckoutV157;
async function redirectCheckoutV157(url,statusHost=null){if(statusHost)statusHost.innerHTML='<div class="v151-inline-loader">Abrindo o ambiente seguro da InfinitePay...</div>';await new Promise(resolve=>setTimeout(resolve,900));location.assign(url)}

async function openAccountPaymentV157(alunoId,context='staff'){
  const a=(state.students||[]).find(x=>x.id===alunoId)||(state.parentStudent?.id===alunoId?state.parentStudent:null);if(!a)return appMessage('Aluno não encontrado.',{tone:'danger'});
  const [acc,pending]=await Promise.all([getAccount(alunoId),pendingCheckoutsV141(alunoId)]),net=accountNetV141(acc),min=net<0?Math.abs(net):cfgV141().valorMinimoCheckoutPositivoCentavos,defaultValue=net<0?min:1000;
  openModal(net<0?'Regularizar saldo':'Adicionar crédito',`<div class="status-panel"><div class="small">${esc(a.turma)} · Matrícula ${esc(a.matricula)}</div><div class="big">${esc(a.nome)}</div><div class="small">Saldo atual: <strong>${fmtSignedV141(net)}</strong></div></div>${pending.length?`<div class="v141-alert-inline"><strong>Existe pagamento pendente.</strong><br>Você pode retomá-lo ou descartá-lo em Pagamentos pendentes.</div>`:''}<div class="alert">${net<0?`Valor mínimo para regularizar: <strong>${fmt(min)}</strong>.`:`Valor mínimo para adicionar crédito: <strong>${fmt(min)}</strong>.`}</div><div class="v141-chipbar"><button class="btn btn-light" onclick="$('#v141PayAmount').value='${(min/100).toFixed(2).replace('.',',')}'">Mínimo</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='10,00'">R$ 10</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='20,00'">R$ 20</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='30,00'">R$ 30</button><button class="btn btn-light" onclick="$('#v141PayAmount').value='50,00'">R$ 50</button></div><div class="fg"><label>Valor do pagamento</label><input id="v141PayAmount" class="fi" inputmode="decimal" value="${(defaultValue/100).toFixed(2).replace('.',',')}"></div><div class="actions" style="margin-top:14px"><button class="btn btn-green" id="v157AccountContinue" onclick="confirmAccountCheckoutV157('${alunoId}','${context}')">Continuar</button><button class="btn btn-outline" onclick="closeModal()">Cancelar</button></div><div id="v141CheckoutResult"></div>`);
}
function checkoutActorV1710(student){
  const user=state.user;
  if(user)return{id:user.id||user.uid||'equipe',nome:user.nome||user.email||'Equipe Piaget',perfil:user.perfil||'equipe'};
  return{id:'portal_responsavel',nome:student?.responsavelFinanceiro||'Responsável',perfil:'responsavel'};
}
async function showGeneratedCheckoutFallbackV1710(url,data={}){
  return openSystemDialogV157({title:'Link de pagamento gerado',html:`<div class="alert success"><strong>Pagamento preparado com sucesso.</strong><br>Use o botão abaixo para abrir o ambiente seguro da InfinitePay.</div><div class="fg"><label>Link</label><input class="fi" value="${esc(url)}" readonly onclick="this.select()"></div>${data.order_nsu?`<div class="muted">NSU: ${esc(data.order_nsu)}</div>`:''}`,buttons:[{label:'Fechar',className:'btn btn-outline',value:true},{label:'Abrir checkout',className:'btn btn-primary',onClick:()=>{window.open(url,'_blank','noopener');return true}}]});
}
async function confirmAccountCheckoutV157(alunoId,context='staff'){
  let host=null,button=null;
  try{
    const a=(state.students||[]).find(x=>x.id===alunoId)||(state.parentStudent?.id===alunoId?state.parentStudent:null);
    if(!a)throw new Error('Aluno não encontrado. Reabra a conta e tente novamente.');
    const amountInput=document.getElementById('v141PayAmount');
    if(!amountInput)throw new Error('A tela de pagamento foi fechada. Reabra a cobrança e tente novamente.');
    const acc=await getAccount(alunoId),amount=parseBRL(amountInput.value),net=accountNetV141(acc),min=net<0?Math.abs(net):cfgV141().valorMinimoCheckoutPositivoCentavos;
    if(amount<min){await appMessage(net<0?`O valor mínimo para regularizar este saldo é ${fmt(min)}.`:`O valor mínimo para adicionar crédito é ${fmt(min)}.`,{tone:'danger'});return}
    const pending=await pendingCheckoutsV141(alunoId),active=pending.filter(x=>x.checkoutUrl&&['preparando_link','aguardando_pagamento'].includes(x.status));
    if(active.length){const ok=await appConfirm('Já existe uma cobrança pendente para este aluno. Ao continuar, uma nova cobrança será criada e a anterior poderá ser descartada em Pagamentos pendentes.',{title:'Gerar nova cobrança?',confirmLabel:'Gerar nova',cancelLabel:'Voltar'});if(!ok)return}
    const customer=await checkoutBuyerStepV157(a,{amountCentavos:amount,description:net<0?'Regularização de saldo':'Adicionar crédito'});
    if(!customer)return;
    const actor=checkoutActorV1710(a);
    button=document.getElementById('v157AccountContinue');
    host=document.getElementById('v141CheckoutResult');
    const data=await requestCheckoutV157({tipo:'entrada_conta_aluno',alunoId,valorCentavos:amount,comprador:{nome:customer.name,telefone:customer.phone_number,email:customer.email},salvarComprador:false,criadoPorId:actor.id,criadoPorNome:actor.nome,criadoPorPerfil:actor.perfil},{button,statusHost:host});
    if(data.preparando){if(!host)toast('Pagamento em preparação. Consulte Pagamentos pendentes.');return}
    const url=checkoutUrlV157(data.checkout_url);
    if(!url)throw new Error('O link ainda não está disponível. Consulte Pagamentos pendentes.');
    if(context==='responsavel'){await redirectCheckoutV157(url,host);return}
    if(host){host.innerHTML=`<div class="v141-payment-link"><strong>Link gerado</strong><div class="actions" style="margin-top:8px"><button class="btn btn-light" onclick="navigator.clipboard.writeText('${esc(url)}');toast('Link copiado.')">Copiar link</button><button class="btn btn-primary" onclick="window.open('${esc(url)}','_blank')">Abrir checkout</button></div><div class="v141-mini">NSU: ${esc(data.order_nsu||'')}</div></div>`;toast('Link de pagamento gerado.');}
    else await showGeneratedCheckoutFallbackV1710(url,data);
  }catch(error){
    console.error('confirmAccountCheckoutV157:',error);
    host=host||document.getElementById('v141CheckoutResult');
    const message=error?.message||'Não foi possível gerar o pagamento.';
    if(host)host.innerHTML=`<div class="alert danger"><strong>Pagamento não gerado.</strong><br>${esc(friendlySystemErrorV157(error,message))}</div>`;
    await appMessage(message,{title:'Pagamento não gerado',tone:'danger'});
  }finally{
    if(button){button.disabled=false;if(!button.textContent||/validando|gerando|preparando/i.test(button.textContent))button.textContent='Continuar'}
  }
}
window.checkoutActorV1710=checkoutActorV1710;
window.openAccountPaymentV141=openAccountPaymentV157;window.confirmAccountCheckoutV141=confirmAccountCheckoutV157;window.confirmAccountCheckoutV157=confirmAccountCheckoutV157;

async function submitParentOrderV157(){
  const button=$('#v150ConfirmOrderBtn'),statusHost=$('#v154OrderCheckoutStatus'),student=state.v151OrderStudent||state.parentStudent,staff=state.v151OrderContext==='staff';
  try{
    if(staff){const method=$('#v151ScheduledMethod').value,received=parseBRL($('#v151ScheduledReceived').value),dest=document.querySelector('input[name="v151ScheduledChange"]:checked')?.value||'devolver',actor=state.user||{};if(button){button.disabled=true;button.textContent='Registrando...'}const response=await fetch('/api/registrar-operacao-presencial',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operacao:'pedido_cantina_programado',alunoId:student.id,pedido:state.v150OrderPayload,usarSaldo:Boolean(state.v154OrderUseBalance),formaPagamento:method,valorRecebidoCentavos:received,destinoTroco:dest,criadoPorId:actor.id,criadoPorNome:actor.nome,criadoPorPerfil:actor.perfil})}),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Não foi possível registrar o pedido.');state.v151OrderStudent=null;state.v151OrderContext=null;closeModal();toast('Pedido programado e pagamento registrado.');renderVendasV151();return}
    const calc=orderPaymentCalcV154(),payload={tipo:'pedido_cantina',alunoId:student.id,usarSaldo:Boolean(state.v154OrderUseBalance),pedido:state.v150OrderPayload,criadoPorId:'portal_responsavel',criadoPorNome:student.responsavelFinanceiro||'Responsável',criadoPorPerfil:'responsavel'};
    if(calc.external===0){if(button){button.disabled=true;button.textContent='Confirmando pedido...'}if(statusHost)statusHost.innerHTML='<div class="v151-inline-loader">Confirmando com o saldo da conta...</div>';payload.idTentativa=balanceAttemptV156('cantina',student.id,state.v150OrderPayload);const response=await fetch('/api/confirmar-pedido-saldo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Não foi possível confirmar o pedido com o saldo.');clearBalanceAttemptV156('cantina',student.id,state.v150OrderPayload);closeModal();toast(data.pedido_confirmado?'Pedido confirmado.':'Pedido enviado para revisão.');await renderParentPortal();return}
    const customer=await checkoutBuyerStepV157(student,{amountCentavos:calc.external,description:'Pedido da cantina'});if(!customer)return;payload.comprador={nome:customer.name,telefone:customer.phone_number,email:customer.email};const data=await requestCheckoutV157(payload,{button,statusHost});if(data.preparando)return;const url=checkoutUrlV157(data.checkout_url);if(!url)throw new Error('O link ainda não está disponível. Consulte Pagamentos pendentes.');await redirectCheckoutV157(url,statusHost);
  }catch(error){if(statusHost)statusHost.innerHTML=`<div class="alert danger">${esc(error.message||'Não foi possível concluir o pedido.')}</div>`;else appMessage(error.message||'Não foi possível concluir o pedido.',{tone:'danger'})}finally{if(button){button.disabled=false;button.textContent=staff?'Confirmar pedido e pagamento':(state.v154OrderReview&&orderPaymentCalcV154().external===0?'Confirmar pedido':'Reservar e ir ao pagamento')}}
}
window.submitParentOrderV150=submitParentOrderV157;window.submitParentOrderV151=submitParentOrderV157;window.submitParentOrderV157=submitParentOrderV157;

async function submitParentUniformV157(){
  const a=state.parentStudent,model=(state.uniformModels||[]).find(x=>x.id===$('#v151UniformModel').value),button=$('#v154UniformSubmit'),statusHost=$('#v154UniformCheckoutStatus'),calc=state.v156UniformCalc||{},farda={modeloId:model.id,tamanho:$('#v151UniformSize').value,genero:$('#v151UniformGender').value,quantidade:Number($('#v151UniformQty').value||1)},payload={tipo:'pedido_farda',alunoId:a.id,usarSaldo:Boolean(state.v154UniformUseBalance),farda,criadoPorId:'portal_responsavel',criadoPorNome:a.responsavelFinanceiro||'Responsável',criadoPorPerfil:'responsavel'};
  try{if(Number(calc.external||0)===0){if(button){button.disabled=true;button.textContent='Confirmando pedido...'}payload.idTentativa=balanceAttemptV156('farda',a.id,farda);const response=await fetch('/api/confirmar-pedido-saldo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Não foi possível confirmar o pedido com o saldo.');clearBalanceAttemptV156('farda',a.id,farda);closeModal();toast('Pedido de fardamento confirmado.');renderParentPortal();return}const customer=await checkoutBuyerStepV157(a,{amountCentavos:Number(calc.external||0),description:'Pedido de fardamento'});if(!customer)return;payload.comprador={nome:customer.name,telefone:customer.phone_number,email:customer.email};const data=await requestCheckoutV157(payload,{button,statusHost});if(data.preparando)return;const url=checkoutUrlV157(data.checkout_url);if(!url)throw new Error('O link ainda não está disponível. Consulte Pagamentos pendentes.');await redirectCheckoutV157(url,statusHost)}catch(error){if(statusHost)statusHost.innerHTML=`<div class="alert danger">${esc(error.message||'Não foi possível concluir o pedido.')}</div>`;else appMessage(error.message||'Não foi possível concluir o pedido.',{tone:'danger'})}finally{if(button){button.disabled=false;button.textContent=Number(calc.external||0)===0?'Confirmar pedido':'Revisar e pagar'}}
}
window.submitParentUniformV151=submitParentUniformV157;window.submitParentUniformV157=submitParentUniformV157;

function deliveryStatusLabelV157(status){return({pendente_entrega:'Pendente',confirmado:'Confirmado',entregue:'Entregue',aluno_ausente:'Aluno ausente',ausente:'Aluno ausente',nao_entregue:'Não entregue',cancelado:'Cancelado',cancelado_responsavel:'Cancelado pelo responsável',remarcado:'Remarcado',encerrado:'Encerrado'})[status]||normalizeHumanV151(status||'pendente')}
function deliveryStatusBadgeV157(status){const cls=['confirmado','entregue'].includes(status)?'b-green':V157_FINAL_DELIVERY.has(status)?'b-red':'b-yellow';return `<span class="badge ${cls}">${esc(deliveryStatusLabelV157(status))}</span>`}
async function loadParentProgramsV157(){
  if(state.parentStudent&&!state.user&&typeof window.familyDataApiV228==='function'){
    const out=await window.familyDataApiV228('programs',{today:dateKey()});
    return{orders:Array.isArray(out.orders)?out.orders:[],occ:Array.isArray(out.occ)?out.occ:[]};
  }
  const students=state.parentFamily?.alunos?.length?state.parentFamily.alunos:[state.parentStudent].filter(Boolean),today=dateKey(),future=[];for(const a of students){let cursor=null,usedFallback=false;while(true){try{let q=db.collection('ocorrencias_entrega').where('alunoId','==',a.id).where('dataChave','>=',today).orderBy('dataChave','asc').limit(100);if(cursor)q=q.startAfter(cursor);const snap=await q.get();future.push(...snap.docs.map(d=>({id:d.id,...d.data()})));if(snap.docs.length<100)break;cursor=snap.docs[snap.docs.length-1]}catch(indexError){if(usedFallback)throw indexError;usedFallback=true;future.splice(0,future.length,...future.filter(x=>String(x.alunoId)!==String(a.id)));cursor=null;while(true){let q=db.collection('ocorrencias_entrega').where('alunoId','==',a.id).limit(200);if(cursor)q=q.startAfter(cursor);const snap=await q.get();future.push(...snap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>String(x.dataChave||'')>=today));if(snap.docs.length<200)break;cursor=snap.docs[snap.docs.length-1]}break}}}const orderIds=[...new Set(future.filter(x=>!V157_FINAL_DELIVERY.has(x.status)).map(x=>x.pedidoId).filter(Boolean))],orders=[],occ=[];for(let i=0;i<orderIds.length;i+=30){const part=orderIds.slice(i,i+30),orderSnaps=await Promise.all(part.map(id=>db.collection('pedidos').doc(id).get()));for(const d of orderSnaps)if(d.exists&&d.data()?.tipoPedido==='cantina')orders.push({id:d.id,...d.data()})}for(const order of orders){let cursor=null;while(true){let q=db.collection('ocorrencias_entrega').where('pedidoId','==',order.id).limit(100);if(cursor)q=q.startAfter(cursor);const snap=await q.get();occ.push(...snap.docs.map(d=>({id:d.id,...d.data()})));if(snap.docs.length<100)break;cursor=snap.docs[snap.docs.length-1]}}const seen=new Map(occ.map(x=>[x.id,x]));for(const x of future)seen.set(x.id,x);return{orders,occ:[...seen.values()]}}

async function openParentProgramsV157(){openModal('Programação de lanches','<div class="v151-inline-loader">Carregando programação...</div>');try{const data=await loadParentProgramsV157(),active=data.orders.filter(order=>data.occ.some(row=>row.pedidoId===order.id&&!V157_FINAL_DELIVERY.has(row.status)&&row.dataChave>=dateKey()));state.v156ProgramData=data;$('#modalBody').innerHTML=active.length?`<div class="v151-list">${active.map(order=>{const future=data.occ.filter(row=>row.pedidoId===order.id&&!V157_FINAL_DELIVERY.has(row.status)&&row.dataChave>=dateKey()).sort((a,b)=>a.dataChave.localeCompare(b.dataChave));return `<button class="v151-order-card v156-program-card" onclick="openParentProgramDetailV157('${order.id}')"><div><h4>${order.modalidade==='mensal'?'Programação mensal':order.modalidade==='semanal'?'Programação semanal':'Lanche programado'}</h4><p>${future.length} entrega(s) futura(s) · ${future[0]?datePtV151(future[0].dataChave):'-'}</p></div><span>Ver detalhes →</span></button>`}).join('')}</div>`:'<div class="empty">Nenhuma programação ativa.</div>'}catch(error){$('#modalBody').innerHTML='<div class="alert danger">Não foi possível carregar a programação.</div>'}}
async function openParentProgramDetailV157(orderId){let data=state.v156ProgramData;if(!data){data=await loadParentProgramsV157();state.v156ProgramData=data}const order=data.orders.find(x=>x.id===orderId),rows=data.occ.filter(x=>x.pedidoId===orderId).sort((a,b)=>a.dataChave.localeCompare(b.dataChave));if(!order)return;openModal('Detalhes da programação',`<div class="v156-program-summary"><strong>${esc(order.alunoNome||state.parentStudent.nome)}</strong><span>${rows.length} entrega(s) · ${fmt(order.totalCentavos||0)}</span></div><div class="v151-list">${rows.map(row=>{const future=row.dataChave>dateKey()&&!V157_FINAL_DELIVERY.has(row.status);return `<div class="v156-program-day"><div><strong>${datePtV151(row.dataChave,true)}</strong><div class="muted">${(row.itens||[]).map(item=>`${item.quantidade}× ${esc(item.nome)}`).join(', ')||'-'} · ${fmt(row.valorCentavos||0)}</div><div style="margin-top:5px">${deliveryStatusBadgeV157(row.status)}</div>${row.status==='cancelado_responsavel'&&row.creditadoCentavos?`<div class="v157-program-note">${fmt(row.creditadoCentavos)} devolvidos para a conta.</div>`:''}${row.status==='remarcado'&&row.remarcadoPara?`<div class="v157-program-note">Nova data: ${datePtV151(row.remarcadoPara)}</div>`:''}</div>${future?`<div class="actions"><button class="btn btn-outline" onclick="openRescheduleProgramV157('${row.id}','${row.dataChave}','${orderId}')">Alterar data</button><button class="btn btn-red" onclick="cancelProgramDayV157('${row.id}','${orderId}')">Cancelar</button></div>`:''}</div>`}).join('')}</div><div class="v1523-compact-help"><span>Somente entregas futuras e pendentes podem ser alteradas.</span>${infoButton('Alterações da programação','A remarcação depende da disponibilidade do estoque. Ao cancelar, o valor da entrega volta para a conta do aluno.')}</div>`)}
function openRescheduleProgramV157(id,current,orderId){openModal('Alterar data da entrega',`<div class="fg"><label>Nova data</label><input id="v157NewProgramDate" class="fi" type="date" min="${window.PiagetPortalUtils.addDays(dateKey(),1)}" value="${current}"></div><div class="alert danger hidden" id="v157ProgramError"></div><div class="actions"><button class="btn btn-outline" onclick="openParentProgramDetailV157('${orderId}')">Voltar</button><button class="btn btn-primary" id="v157ProgramSave" onclick="saveRescheduleProgramV157('${id}','${orderId}')">Salvar nova data</button></div>`)}
async function saveRescheduleProgramV157(id,orderId){const date=$('#v157NewProgramDate')?.value,errorHost=$('#v157ProgramError'),button=$('#v157ProgramSave');if(!date)return;if(button){button.disabled=true;button.textContent='Salvando...'}try{const response=await fetch('/api/gerenciar-programacao-lanche',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'remarcar',ocorrenciaId:id,novaData:date,alunoId:state.parentStudent.id,criadoPorId:'portal_responsavel',criadoPorNome:state.parentStudent.responsavelFinanceiro||'Responsável',criadoPorPerfil:'responsavel'})}),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Não foi possível alterar a data.');toast('Data alterada.');state.v156ProgramData=await loadParentProgramsV157();openParentProgramDetailV157(orderId)}catch(error){errorHost.textContent=error.message;errorHost.classList.remove('hidden')}finally{if(button){button.disabled=false;button.textContent='Salvar nova data'}}}
async function cancelProgramDayV157(id,orderId){const ok=await appConfirm('O valor desta entrega voltará para a conta do aluno e o item será liberado no estoque.',{title:'Cancelar entrega?',confirmLabel:'Cancelar e devolver valor',cancelLabel:'Manter entrega',danger:true});if(!ok)return;try{const response=await fetch('/api/gerenciar-programacao-lanche',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'cancelar',ocorrenciaId:id,alunoId:state.parentStudent.id,criadoPorId:'portal_responsavel',criadoPorNome:state.parentStudent.responsavelFinanceiro||'Responsável',criadoPorPerfil:'responsavel'})}),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Não foi possível cancelar a entrega.');toast('Entrega cancelada e valor devolvido.');state.v156ProgramData=await loadParentProgramsV157();await renderParentPortal();openParentProgramDetailV157(orderId)}catch(error){appMessage(error.message,{title:'Não foi possível cancelar',tone:'danger'})}}
window.openParentProgramsV156=openParentProgramsV157;window.openParentProgramsV157=openParentProgramsV157;window.openParentProgramDetailV156=openParentProgramDetailV157;window.openParentProgramDetailV157=openParentProgramDetailV157;window.openRescheduleProgramV156=openRescheduleProgramV157;window.openRescheduleProgramV157=openRescheduleProgramV157;window.saveRescheduleProgramV156=saveRescheduleProgramV157;window.saveRescheduleProgramV157=saveRescheduleProgramV157;window.cancelProgramDayV156=cancelProgramDayV157;window.cancelProgramDayV157=cancelProgramDayV157;

async function discardParentPendingV157(orderNsu){const a=state.parentStudent;if(!a)return appMessage('Aluno não identificado.',{tone:'danger'});const ok=await appConfirm('A cobrança sairá da lista de pendentes. Não utilize mais o link antigo. Se ele for pago depois, o valor será creditado na conta do aluno sem repetir o pedido.',{title:'Descartar cobrança?',confirmLabel:'Descartar cobrança',cancelLabel:'Manter cobrança',danger:true});if(!ok)return;try{const response=await fetch('/api/descartar-cobranca',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_nsu:orderNsu,alunoId:a.id,descartadoPorNome:a.responsavelFinanceiro||'Responsável'})}),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Não foi possível descartar a cobrança.');toast(data.alreadyDiscarded?'A cobrança já estava descartada.':'Cobrança descartada.');openParentPendingPaymentsV154()}catch(error){appMessage(error.message,{title:'Não foi possível descartar',tone:'danger'})}}
window.discardParentPendingV155=discardParentPendingV157;window.discardParentPendingV157=discardParentPendingV157;
