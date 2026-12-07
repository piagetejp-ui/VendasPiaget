const crypto=require('crypto');
const {initFirebase,json,parseBody,nowIso,discardCheckout,audit}=require('./_utils');
const {verifyStaff}=require('./_family-utils');
function baseUrl(req){try{return new URL(String(process.env.PUBLIC_FAMILY_BASE_URL||'https://meupiaget.com.br')).origin}catch(_){return 'https://meupiaget.com.br'}}
function hash(t){return crypto.createHash('sha256').update(String(t||'')).digest('hex')}

module.exports=async function handler(req,res){
  if(req.method!=='POST')return json(res,405,{ok:false,error:'Método não permitido.'});
  try{
    const db=initFirebase(),b=parseBody(req);
    const staff=await verifyStaff(db,req,['admin','gestao','secretaria']);
    const action=String(b.acao||'cancelar');

    if(action==='cancelar_cobranca'){
      const result=await discardCheckout(db,{
        orderNsu:b.orderNsu,
        alunoId:b.alunoId,
        descartadoPorId:staff.id,
        descartadoPorNome:staff.nome||b.criadoPorNome||'Secretaria',
        descartadoPorPerfil:staff.perfil||'secretaria',
        motivoDescarte:'Cobrança pendente cancelada pela secretaria/gestão.'
      });
      return json(res,200,result);
    }

    const id=String(b.id||''),ref=db.collection('vendas_online_links').doc(id),snap=await ref.get();
    if(!snap.exists)return json(res,404,{ok:false,error:'Link não encontrado.'});
    const d=snap.data(),now=nowIso();
    if(['pago','pago_revisao'].includes(d.status))return json(res,409,{ok:false,error:'Um pagamento confirmado não pode ser cancelado ou substituído.'});

    if(action==='cancelar'){
      if(d.orderNsu)await discardCheckout(db,{orderNsu:d.orderNsu,alunoId:d.alunoId,descartadoPorId:staff.id,descartadoPorNome:staff.nome||b.criadoPorNome||'Secretaria',descartadoPorPerfil:staff.perfil||'secretaria'}).catch(()=>{});
      await ref.set({status:'cancelado',canceladoEm:now,canceladoPorId:staff.id||b.criadoPorId||null,canceladoPorNome:staff.nome||b.criadoPorNome||'Secretaria',atualizadoEm:now},{merge:true});
      await audit(db,'venda_online_link_cancelado',{alunoId:d.alunoId,alunoNome:d.alunoNome,responsavelFinanceiroId:d.responsavelFinanceiroId,vendaOnlineId:id,orderNsu:d.orderNsu||null,valorCentavos:d.totalCentavos||0,usuarioId:staff.id,usuarioNome:staff.nome,usuarioPerfil:staff.perfil,descricaoHumana:`${staff.nome||'Equipe'} cancelou uma cobrança online pendente.`});
      return json(res,200,{ok:true,status:'cancelado'});
    }

    if(action==='renovar'){
      if(d.orderNsu)await discardCheckout(db,{orderNsu:d.orderNsu,alunoId:d.alunoId,descartadoPorId:staff.id,descartadoPorNome:staff.nome||b.criadoPorNome||'Secretaria',descartadoPorPerfil:staff.perfil||'secretaria'}).catch(()=>{});
      const token=crypto.randomBytes(24).toString('base64url'),newId=`VOL-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,url=`${baseUrl(req)}/pagamento.html?id=${encodeURIComponent(newId)}&token=${encodeURIComponent(token)}`,expires=new Date(Date.now()+24*60*60*1000).toISOString(),copy={...d,id:newId,tokenHash:hash(token),urlInterna:url,status:'link_gerado',checkoutUrl:null,orderNsu:null,pedidoId:null,criadoEm:now,atualizadoEm:now,expiraEm:expires,renovadoDe:id};
      delete copy.abertoEm;delete copy.canceladoEm;
      await db.collection('vendas_online_links').doc(newId).set(copy);
      await ref.set({status:'substituido',substituidoPor:newId,substituidoEm:now,atualizadoEm:now},{merge:true});
      await audit(db,'venda_online_link_renovado',{alunoId:d.alunoId,alunoNome:d.alunoNome,responsavelFinanceiroId:d.responsavelFinanceiroId,vendaOnlineId:newId,linkAnteriorId:id,valorCentavos:d.totalCentavos||0,usuarioId:staff.id,usuarioNome:staff.nome,usuarioPerfil:staff.perfil,descricaoHumana:`${staff.nome||'Equipe'} substituiu uma cobrança online por um novo link.`});
      return json(res,200,{ok:true,id:newId,url,expira_em:expires});
    }

    return json(res,400,{ok:false,error:'Ação inválida.'});
  }catch(e){
    console.error('gerenciar-venda-online',e);
    return json(res,e.status||500,{ok:false,error:e.message||'Não foi possível atualizar o link.'});
  }
};
