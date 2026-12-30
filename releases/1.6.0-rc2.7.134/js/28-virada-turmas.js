/* Virada de turmas 2026 -> 2027 (admin apenas).
   Tela só monta prévia e chama a API; quem decide o que grava é o handler
   no servidor (server/handler-virada-turmas.js), nunca o cliente. */
(function(){
'use strict';

async function viradaApiV1(acao, body){
  const token=await auth.currentUser?.getIdToken?.();
  const r=await fetch(`/api/familias?modulo=virada-turmas&acao=${encodeURIComponent(acao)}`,{
    method:'POST',
    headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
    body:JSON.stringify(body||{})
  });
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.ok)throw new Error(d.error||'Não foi possível concluir a operação.');
  return d;
}

function downloadJsonV1(filename,obj){
  const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function studentTableV1(title,rows,cols){
  if(!rows.length)return '';
  return `<div class="card-title" style="margin:16px 0 8px">${esc(title)} (${rows.length})</div><div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${cols.map(c=>`<td>${esc(c.value(r)??'-')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function renderPreviewV1(p){
  const host=$('#v1ViradaPreview');if(!host)return;
  state.v1ViradaPreview=p;
  const r=p.resumo;
  const bloqueado=r.naoReconhecidos>0;
  const resumoCards=[
    ['Promovidos uma série',r.promovidos],['Concluíram o 9º ano (ficam inativos)',r.concluintes9ano],
    ['Já em 2027, normalizados',r.normalizados2027],['Já em 2027, sem mudança',r.semMudanca2027],
    ['Inativos 2026 (sem alteração)',r.inativosSemAlteracao],['Duplicatas (só listadas)',r.duplicatas],
    ['Não reconhecidos',r.naoReconhecidos]
  ];
  const turmaRows=Object.entries(p.porTurma2027).sort((a,b)=>a[1]===b[1]?a[0].localeCompare(b[0],'pt-BR'):0);
  const totalTurma=Object.values(p.porTurma2027).reduce((s,v)=>s+v,0);
  host.innerHTML=`
    <div class="grid g2" style="margin-top:12px">${resumoCards.map(([label,v])=>`<div class="card"><div class="card-body"><small class="muted">${esc(label)}</small><div style="font-size:22px;font-weight:800">${v}</div></div></div>`).join('')}</div>
    ${bloqueado?`<div class="alert danger" style="margin-top:14px"><strong>Execução bloqueada</strong><br>${r.naoReconhecidos} aluno(s) com turma não reconhecida pelo sistema. Corrija a turma deles antes de executar a virada.</div>`:''}
    <div class="card-title" style="margin:16px 0 8px">Prévia por turma em 2027 (total ${totalTurma})</div>
    <div class="table-wrap"><table><thead><tr><th>Turma 2027</th><th>Alunos</th></tr></thead><tbody>${turmaRows.map(([t,v])=>`<tr><td>${esc(t)}</td><td>${v}</td></tr>`).join('')}</tbody></table></div>
    <div class="actions" style="margin-top:14px">
      <button class="btn btn-light" onclick="baixarBackupJsonViradaV1()">Baixar backup atual (JSON)</button>
      <button class="btn btn-red" ${bloqueado?'disabled':''} onclick="confirmarExecucaoViradaV1()">Executar virada 2027</button>
    </div>
    ${studentTableV1('Não reconhecidos',p.naoReconhecidos,[{label:'Nome',value:x=>x.nome},{label:'Matrícula',value:x=>x.matricula},{label:'Turma atual',value:x=>x.turma},{label:'Motivo',value:x=>x.motivo}])}
    ${studentTableV1('Duplicatas (mesma matrícula)',p.duplicatas,[{label:'Nome',value:x=>x.nome},{label:'Matrícula',value:x=>x.matricula},{label:'Turma',value:x=>x.turma}])}
    ${studentTableV1('Concluíram o 9º ano (ficam 2026, inativo)',p.concluintes9ano,[{label:'Nome',value:x=>x.nome},{label:'Matrícula',value:x=>x.matricula}])}
    ${studentTableV1('Normalizados (já eram 2027)',p.normalizados2027,[{label:'Nome',value:x=>x.nome},{label:'Matrícula',value:x=>x.matricula},{label:'De',value:x=>`${x.de.turma||'-'} · ${x.de.turno||'-'}`},{label:'Para',value:x=>`${x.para.turma} · ${x.para.turno}`}])}
    ${studentTableV1('Promovidos',p.promovidos,[{label:'Nome',value:x=>x.nome},{label:'Matrícula',value:x=>x.matricula},{label:'De (2026)',value:x=>x.de.turma},{label:'Para (2027)',value:x=>x.para.turma}])}
  `;
}

window.carregarPreviaViradaV1=async function(){
  const host=$('#v1ViradaPreview');if(host)host.innerHTML='<div class="v151-inline-loader">Calculando prévia (não grava nada)...</div>';
  try{ renderPreviewV1(await viradaApiV1('preview')); }
  catch(e){ if(host)host.innerHTML=`<div class="alert danger">${esc(e.message)}</div>`; }
};

window.baixarBackupJsonViradaV1=function(){
  const p=state.v1ViradaPreview;if(!p)return;
  downloadJsonV1(`backup-alunos-virada-2027-${new Date().toISOString().slice(0,10)}.json`,p.baseAtual);
  toast('Backup JSON baixado.');
};

window.confirmarExecucaoViradaV1=function(){
  openModal('Confirmar execução da virada',`
    <div class="alert danger"><strong>Atenção:</strong> isso grava de verdade nos ${(state.v1ViradaPreview?.totalAlunos)||''} cadastros de alunos. Um backup completo é feito antes, e dá para desfazer depois.</div>
    <div class="fg"><label>Digite exatamente <code>CONFIRMAR VIRADA 2027</code> para confirmar</label><input class="fi" id="v1ViradaConfirmText" autocomplete="off"></div>
    <div id="v1ViradaExecMsg"></div>
    <button class="btn btn-red" style="width:100%;margin-top:10px" onclick="executarViradaV1()">Executar agora</button>
  `);
};

window.executarViradaV1=async function(){
  const confirmacao=$('#v1ViradaConfirmText')?.value||'',msg=$('#v1ViradaExecMsg');
  if(msg)msg.innerHTML='';
  try{
    const d=await viradaApiV1('executar',{confirmacao});
    closeModal();
    toast('Virada executada com sucesso.');
    renderViradaTurmasV1();
  }catch(e){ if(msg)msg.innerHTML=`<div class="alert danger">${esc(e.message)}</div>`; }
};

window.confirmarDesfazerViradaV1=function(backupId){
  openModal('Desfazer virada de turmas',`
    <div class="alert danger"><strong>Atenção:</strong> isso restaura os ${'alunos'} ao estado salvo no backup <code>${esc(backupId)}</code>, desfazendo a promoção de série.</div>
    <div class="fg"><label>Digite exatamente <code>DESFAZER VIRADA 2027</code> para confirmar</label><input class="fi" id="v1ViradaDesfazerText" autocomplete="off"></div>
    <div id="v1ViradaDesfazerMsg"></div>
    <button class="btn btn-red" style="width:100%;margin-top:10px" onclick="executarDesfazerViradaV1('${safeJs(backupId)}')">Desfazer agora</button>
  `);
};

window.executarDesfazerViradaV1=async function(backupId){
  const confirmacao=$('#v1ViradaDesfazerText')?.value||'',msg=$('#v1ViradaDesfazerMsg');
  if(msg)msg.innerHTML='';
  try{
    await viradaApiV1('desfazer',{confirmacao,backupId});
    closeModal();
    toast('Virada desfeita. Os cadastros voltaram ao estado anterior.');
    renderViradaTurmasV1();
  }catch(e){ if(msg)msg.innerHTML=`<div class="alert danger">${esc(e.message)}</div>`; }
};

window.renderViradaTurmasV1=async function(){
  $('#mainContent').innerHTML=pageHeader('Virada de turmas 2026 → 2027','Promove os ativos de 2026 uma série, marca quem concluiu o 9º ano e normaliza quem já está em 2027. Só admin. Nada é gravado sem confirmação explícita.')+
    `<div class="card"><div class="card-body" id="v1ViradaStatus"><div class="v151-inline-loader">Carregando status...</div></div></div>
     <div id="v1ViradaPreview"></div>`;
  try{
    const s=await viradaApiV1('status');
    const host=$('#v1ViradaStatus');
    if(s.executada){
      host.innerHTML=`<div class="alert"><strong>Virada já executada</strong><br>Em ${humanDate(s.marco?.executadoEm)} por ${esc(s.marco?.criadoPorNome||'-')}. Backup: <code>${esc(s.marco?.backupId||'')}</code>.</div><button class="btn btn-outline" onclick="confirmarDesfazerViradaV1('${safeJs(s.marco?.backupId||'')}')">Desfazer virada</button>`;
    }else{
      host.innerHTML=`<div>Base atual: ${s.totalAlunosAtual} cadastros de alunos. A virada ainda não foi executada.</div><button class="btn btn-primary" style="margin-top:10px" onclick="carregarPreviaViradaV1()">Carregar prévia (não grava nada)</button>`;
    }
  }catch(e){ $('#v1ViradaStatus').innerHTML=`<div class="alert danger">${esc(e.message)}</div>`; }
};
})();
