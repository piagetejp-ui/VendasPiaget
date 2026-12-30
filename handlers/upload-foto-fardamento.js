/* Upload da foto de um produto de fardamento, para o pai conseguir visualizar o que está
   comprando na página pública (fardamento.html). Sobe pelo servidor (Admin SDK), não pelo
   cliente direto no Storage: evita ter que escrever e manter regras de segurança do Storage
   só para isto - a mesma verificação de papel (verifyStaff) de qualquer outra escrita do
   catálogo já é suficiente aqui. */
const { initFirebase, json, parseBody, nowIso, getStorageBucket } = require('../server/_utils');
const { verifyStaff } = require('../server/_family-utils');

const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 3 * 1024 * 1024;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Método não permitido.' });
  try {
    const db = initFirebase();
    const body = parseBody(req);
    const staff = await verifyStaff(db, req, ['admin', 'gestao', 'secretaria']);
    const itemId = String(body.itemId || '');
    if (!itemId) return json(res, 400, { ok: false, error: 'Produto inválido.' });

    if (body.acao === 'remover') {
      const ref = db.collection('catalogo_itens').doc(itemId);
      if (!(await ref.get()).exists) return json(res, 404, { ok: false, error: 'Produto não encontrado.' });
      await ref.set({ fotoUrl: '', fotoAtualizadaEm: nowIso(), fotoAtualizadaPorId: staff.authUid, fotoAtualizadaPorNome: staff.nome || '' }, { merge: true });
      return json(res, 200, { ok: true, fotoUrl: '' });
    }

    const mimeType = String(body.mimeType || '');
    const base64 = String(body.fotoBase64 || '');
    const ext = MIME_EXT[mimeType];
    if (!ext) return json(res, 400, { ok: false, error: 'Envie uma imagem JPEG, PNG ou WebP.' });
    if (!base64) return json(res, 400, { ok: false, error: 'Nenhuma imagem enviada.' });

    const buffer = Buffer.from(base64, 'base64');
    if (!buffer.length) return json(res, 400, { ok: false, error: 'Não foi possível ler a imagem enviada.' });
    if (buffer.length > MAX_BYTES) return json(res, 400, { ok: false, error: 'Imagem muito grande (máximo 3 MB).' });

    const itemRef = db.collection('catalogo_itens').doc(itemId);
    const itemSnap = await itemRef.get();
    if (!itemSnap.exists) return json(res, 404, { ok: false, error: 'Produto não encontrado.' });

    const bucket = getStorageBucket();
    const path = `fardamento_fotos/${itemId}_${Date.now().toString(36)}.${ext}`;
    const file = bucket.file(path);
    await file.save(buffer, { contentType: mimeType, metadata: { cacheControl: 'public, max-age=31536000' } });
    await file.makePublic();
    const fotoUrl = `https://storage.googleapis.com/${bucket.name}/${path}`;

    const now = nowIso();
    await itemRef.set({ fotoUrl, fotoAtualizadaEm: now, fotoAtualizadaPorId: staff.authUid, fotoAtualizadaPorNome: staff.nome || '' }, { merge: true });
    return json(res, 200, { ok: true, fotoUrl });
  } catch (e) {
    console.error('upload-foto-fardamento', e);
    return json(res, e.status || 500, { ok: false, error: e.message || 'Não foi possível enviar a imagem.' });
  }
};
