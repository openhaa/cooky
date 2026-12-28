// Ficha do cliente (contato, alergias, gostos, cozinha da casa) e pacotes.
import * as R from './regras.js';
import * as K from './cozinha.js';
import { telefoneWhats } from './nota-orcamento.js';

let X, busca = '';
export const prepararClientes = (u) => { X = u; };
const acha = (id) => X.E.clientes.find((c) => c.id === id);
const CONTATO = ['documento', 'whatsapp', 'email', 'cep', 'municipio', 'endereco'];
const valorDe = (s) => { const t = String(s ?? '').trim(); const v = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return Number.isFinite(v) && v > 0 ? R.centavos(v) : null; };
export const campo = (esc, rot, nome, valor, { tipo = 'text', extra = '', dica = '' } = {}) => `<label class="campo"><span>${rot}</span><input type="${tipo}" name="${nome}" value="${esc(valor ?? '')}" ${extra}>${dica ? `<small class="fraco">${dica}</small>` : ''}</label>`;
export const area = (esc, rot, nome, valor, dica = '') => `<label class="campo"><span>${rot}</span><textarea name="${nome}" placeholder="${esc(dica)}">${esc(valor ?? '')}</textarea></label>`;
const marcas = (esc, nome, titulo, opcoes, atuais = []) => `<fieldset><legend>${titulo}</legend><div class="chips">${opcoes.map(([k, n]) => `<label class="chip"><input type="checkbox" name="${nome}" value="${esc(k)}" ${atuais.includes(k) ? 'checked' : ''}>${esc(n)}</label>`).join('')}</div></fieldset>`;
export const semTabelas = (titulo) => `<h1 style="margin-bottom:14px">${titulo}</h1><div class="faixa alerta">Falta criar as tabelas desta parte no banco. O André precisa rodar o arquivo <b>banco/trabalhos.sql</b> uma vez no Supabase. O resto do site continua funcionando.</div>`;

/** Selos de alergia e restrição, usados também na agenda. */
export function selosAlimentares(c) {
  const d = c?.dados || {}, nomes = (lista, ks) => lista.filter(([k]) => (ks || []).includes(k)).map(([, n]) => n);
  const al = [...nomes(K.ALERGIAS, d.alergias), ...String(d.alergiasOutras || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean)];
  return [...al.map((n) => `<span class="selo alerta">alergia: ${X.esc(n.toLowerCase())}</span>`), ...nomes(K.RESTRICOES, d.restricoes).map((n) => `<span class="selo lilas">${X.esc(n.toLowerCase())}</span>`)].join('');
}

export function telaClientes(arg) {
  if (X.E.semTrabalhos) return semTabelas('Clientes');
  if (arg) return acha(arg) ? telaFicha(acha(arg)) : '<div class="vazio">Cliente não encontrado. <a href="#clientes">Voltar</a></div>';
  const soltos = deOrcamentos();
  return `<div class="linha" style="margin-bottom:12px"><h1>Clientes</h1><button class="btn primario pequeno" id="novoCliente">Novo cliente</button></div>
    ${soltos.length ? `<div class="faixa info">Já aparecem em orçamentos e ainda não têm ficha: ${soltos.map((c, i) => `<a href="#" data-solto="${i}">${X.esc(c.nome)}</a>`).join(', ')}.</div>` : ''}
    ${X.E.clientes.length ? `<input type="search" id="buscaCliente" placeholder="Buscar cliente" aria-label="Buscar cliente" value="${X.esc(busca)}" style="margin-bottom:12px">` : ''}
    <section class="cartao" id="listaClientes">${listaClientes()}</section>`;
}
function listaClientes() {
  const b = K.normaliza(busca);
  const l = X.E.clientes.filter((c) => K.normaliza(c.nome).includes(b)).sort((x, y) => !!x.dados?.arquivado - !!y.dados?.arquivado || x.nome.localeCompare(y.nome, 'pt-BR'));
  if (!l.length) return `<div class="vazio">${X.E.clientes.length ? 'Nenhum cliente com esse nome.' : 'Nenhum cliente ainda. A ficha guarda contato, alergias, gostos e o que a cozinha da casa tem.'}</div>`;
  return `<ul class="lista">${l.map((c) => {
    const prox = X.E.trabalhos.filter((t) => t.cliente_id === c.id && t.status === 'agendado' && t.data_fim >= R.hojeLocal()).sort((a, z) => a.data.localeCompare(z.data))[0];
    return `<li class="clicavel" data-ir="clientes/${X.esc(c.id)}" style="grid-template-columns:1fr auto"><div class="det"><div>${X.esc(c.nome)}</div><div class="trab-selos">${selosAlimentares(c)}</div></div>
      <div class="fraco">${c.dados?.arquivado ? 'arquivado' : prox ? `próximo: ${R.dataCurta(prox.data)}` : ''}</div></li>`; }).join('')}</ul>`;
}
function deOrcamentos() {
  const tem = new Set(X.E.clientes.map((c) => K.normaliza(c.nome))), m = new Map();
  for (const o of X.E.orcamentos || []) { const n = o.cliente?.nome?.trim(); if (n && !tem.has(K.normaliza(n))) m.set(K.normaliza(n), o.cliente); }
  return [...m.values()];
}

function telaFicha(c) {
  const d = c.dados || {}, tel = telefoneWhats(d.whatsapp), hoje = R.hojeLocal();
  const ts = X.E.trabalhos.filter((t) => t.cliente_id === c.id).sort((a, b) => b.data.localeCompare(a.data));
  const pacotes = X.E.pacotes.filter((p) => p.cliente_id === c.id).sort((a, b) => a.encerrado - b.encerrado || b.inicio.localeCompare(a.inicio));
  const linha = (r, v) => (v ? `<tr><td class="mudo">${r}</td><td class="trab-texto">${X.esc(v)}</td></tr>` : '');
  const selos = selosAlimentares(c);
  return `<a href="#clientes" class="btn pequeno fantasma" style="margin-bottom:8px">‹ Clientes</a>
    <div class="linha"><h1>${X.esc(c.nome)}</h1>${d.arquivado ? '<span class="selo">arquivado</span>' : ''}</div>
    <div class="trab-selos" style="margin:8px 0 14px">${selos || '<span class="fraco">Nenhuma alergia ou restrição anotada.</span>'}</div>
    <div class="botoes" style="margin-bottom:14px"><button class="btn primario" id="marcar">Marcar trabalho</button>${tel ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${tel}">WhatsApp</a>` : ''}
      ${d.endereco ? `<a class="btn" target="_blank" rel="noopener" href="https://maps.apple.com/?q=${encodeURIComponent([d.endereco, d.municipio].filter(Boolean).join(', '))}">Mapa</a>` : ''}<button class="btn" id="editar">Editar ficha</button></div>
    <section class="cartao"><h2>Ficha</h2><table class="tabela-dados trab-ficha">${linha('Gosta de', d.gosta)}${linha('Não gosta de', d.naoGosta)}${linha('A cozinha tem', (d.equipamentos || []).join(', '))}
      ${linha('CPF ou CNPJ', d.documento)}${linha('WhatsApp', d.whatsapp)}${linha('E-mail', d.email)}${linha('Endereço', [d.endereco, d.municipio, d.cep].filter(Boolean).join(', '))}${linha('Observações', d.obs)}</table>
      ${[d.gosta, d.naoGosta, d.documento, d.whatsapp, d.email, d.endereco, d.obs, ...(d.equipamentos || [])].some(Boolean) ? '' : '<p class="fraco" style="margin:0">Só o nome por enquanto. Toque em Editar ficha para completar.</p>'}</section>
    <section class="cartao"><div class="linha"><h2>Pacotes</h2><button class="btn pequeno" id="novoPacote">Novo pacote</button></div>
      ${pacotes.length ? pacotes.map((p) => {
        const u = K.usoDoPacote(p, X.E.trabalhos, hoje);
        return `<div class="trab-pacote"><button type="button" class="trab-linha" data-pacote="${X.esc(p.id)}"><span><b>${X.esc(p.nome)}</b><small class="fraco">${u.usados} de ${p.total} dias usados${u.agendados ? `, ${u.agendados} na agenda` : ''}${p.validade ? ` · vale até ${R.dataBR(p.validade)}` : ''}</small></span>
          ${p.encerrado ? '<span class="selo">encerrado</span>' : u.renovar ? '<span class="selo alerta">hora de renovar</span>' : `<span class="selo lilas">${u.livres >= 0 ? `${u.livres} livres` : `${-u.livres} a mais`}</span>`}</button>
          <div class="barra"><i style="width:${Math.min(100, (u.usados / p.total) * 100)}%"></i></div></div>`; }).join('') : '<p class="fraco" style="margin:8px 0 0">Para quem contrata vários dias de uma vez. O Cooky conta os usados e avisa quando renovar.</p>'}</section>
    <section class="cartao"><h2>Trabalhos</h2>${ts.length ? `<ul class="lista">${ts.map((t) => X.itemTrabalho(t)).join('')}</ul>` : '<p class="fraco" style="margin:0">Nenhum trabalho ainda.</p>'}</section>
    <div class="botoes">${ts.length || pacotes.length ? `<button class="btn fantasma pequeno" id="arquivar">${d.arquivado ? 'Tirar do arquivo' : 'Arquivar cliente'}</button>` : '<button class="btn fantasma pequeno perigo" id="excluir">Excluir cliente</button>'}</div>`;
}

export function ligarClientes(arg) {
  if (X.E.semTrabalhos) return;
  const { $, D, tenta } = X, c = arg && acha(arg);
  X.ligarLinhas();
  if (!arg) {
    $('#novoCliente').onclick = () => formCliente();
    X.app.querySelectorAll('[data-solto]').forEach((a) => { a.onclick = (ev) => { ev.preventDefault(); formCliente(null, deOrcamentos()[a.dataset.solto]); }; });
    const b = $('#buscaCliente'); if (b) b.oninput = () => { busca = b.value; $('#listaClientes').innerHTML = listaClientes(); X.ligarLinhas(); };
    return;
  }
  if (!c) return;
  $('#editar').onclick = () => formCliente(c);
  $('#marcar').onclick = () => X.novoTrabalho({ cliente: c });
  $('#novoPacote').onclick = () => formPacote(c);
  X.app.querySelectorAll('[data-pacote]').forEach((b) => { b.onclick = () => formPacote(c, X.E.pacotes.find((p) => p.id === b.dataset.pacote)); });
  const ar = $('#arquivar'); if (ar) ar.onclick = () => tenta(async () => { await D.salvar('clientes', { id: c.id, dados: { ...c.dados, arquivado: !c.dados?.arquivado } }); await X.recarregar(); X.render(); }, c.dados?.arquivado ? 'Cliente de volta' : 'Cliente arquivado');
  const ex = $('#excluir'); if (ex) ex.onclick = async () => {
    if (!(await X.confirmar('Excluir cliente?', `A ficha de ${X.esc(c.nome)} será apagada.`, 'Excluir', true))) return;
    await tenta(async () => { await D.excluir('clientes', c.id); await X.recarregar(); location.hash = '#clientes'; }, 'Cliente excluído');
  };
}

export function formCliente(c = null, inicial = {}, aoSalvar = null) {
  const { esc, $, D, tenta, aviso } = X, d = c?.dados || inicial || {}, f = (...a) => campo(esc, ...a);
  X.abrirDialogo(`<h2>${c ? 'Editar ficha' : 'Novo cliente'}</h2><form id="fcli" class="pilha" autocomplete="off">
    ${f('Nome ou razão social', 'nome', c?.nome || inicial?.nome, { extra: 'required' })}
    ${marcas(esc, 'alergias', 'Alergias', K.ALERGIAS, d.alergias)}${f('Outras alergias', 'alergiasOutras', d.alergiasOutras, { extra: 'placeholder="Ex.: kiwi, mostarda"' })}
    ${marcas(esc, 'restricoes', 'Restrições', K.RESTRICOES, d.restricoes)}
    <div class="grade-2">${area(esc, 'Gosta de', 'gosta', d.gosta)}${area(esc, 'Não gosta de', 'naoGosta', d.naoGosta)}</div>
    ${marcas(esc, 'equipamentos', 'O que a cozinha da casa tem', K.EQUIPAMENTOS.map((e) => [e, e]), d.equipamentos)}
    <div class="grade-2">${f('WhatsApp (com DDD)', 'whatsapp', d.whatsapp, { tipo: 'tel' })}${f('CPF ou CNPJ', 'documento', d.documento, { extra: 'inputmode="numeric"' })}</div>
    ${f('E-mail', 'email', d.email, { tipo: 'email' })}<div class="grade-2">${f('CEP', 'cep', d.cep, { extra: 'inputmode="numeric"' })}${f('Município/UF', 'municipio', d.municipio)}</div>
    ${f('Endereço', 'endereco', d.endereco)}${area(esc, 'Observações', 'obs', d.obs, 'Portaria, animais, crianças, onde estacionar')}
    <div class="acoes"><button type="button" class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario">Salvar</button></div></form>`, (dl) => {
    $('#cancelar', dl).onclick = X.fecharDialogo;
    $('#fcli', dl).onsubmit = async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target), nome = fd.get('nome').trim();
      if (!nome) return aviso('Informe o nome.', true);
      if (!c && X.E.clientes.some((x) => K.normaliza(x.nome) === K.normaliza(nome))) return aviso('Já existe uma ficha com esse nome.', true);
      const dados = { ...(c?.dados || {}), ...Object.fromEntries([...CONTATO, 'alergiasOutras', 'gosta', 'naoGosta', 'obs'].map((k) => [k, fd.get(k).trim()])),
        ...Object.fromEntries(['alergias', 'restricoes', 'equipamentos'].map((k) => [k, fd.getAll(k)])) };
      const bt = ev.target.querySelector('button.primario'); bt.disabled = true;
      try {
        await tenta(async () => { const s = await D.salvar('clientes', { ...(c ? { id: c.id } : {}), nome, dados }); X.fecharDialogo(); await X.recarregar();
          if (aoSalvar) aoSalvar(s); else if (c) X.render(); else location.hash = '#clientes/' + s.id; }, 'Ficha salva');
      } catch { bt.disabled = false; }
    };
  });
}

function formPacote(c, p = null) {
  const { esc, $, D, tenta, aviso } = X, f = (...a) => campo(esc, ...a);
  const nome = K.normaliza(c.nome), orcs = (X.E.orcamentos || []).filter((o) => o.id === p?.orcamento_id || (K.normaliza(o.cliente?.nome) === nome && ['aprovado', 'nota_emitida', 'pago'].includes(o.status)));
  X.abrirDialogo(`<h2>${p ? 'Editar pacote' : 'Novo pacote'}</h2><form id="fpac" class="pilha" autocomplete="off">
    ${f('Nome', 'nome', p?.nome, { extra: 'required placeholder="Ex.: 5 dias de marmitas"' })}
    <div class="grade-2">${f('Quantos dias', 'total', p?.total, { extra: 'inputmode="numeric" required' })}${f('Início', 'inicio', p?.inicio || R.hojeLocal(), { tipo: 'date', extra: 'required' })}</div>
    ${f('Vale até (opcional)', 'validade', p?.validade, { tipo: 'date' })}
    ${orcs.length ? `<label class="campo"><span>Orçamento deste pacote</span><select name="orcamento_id"><option value="">Nenhum</option>${orcs.map((o) => `<option value="${esc(o.id)}" ${o.id === p?.orcamento_id ? 'selected' : ''}>nº ${esc(o.numero)}, ${R.moeda(o.valor)}</option>`).join('')}</select><small class="fraco">Com um orçamento escolhido, valor e pagamento ficam nele.</small></label>` : ''}
    <div class="grade-2" id="dinheiro">${f('Valor (R$)', 'valor', p?.valor ? String(p.valor).replace('.', ',') : '', { extra: 'inputmode="decimal"' })}${f('Pago em', 'pago_em', p?.pago_em, { tipo: 'date' })}</div>
    ${p ? `<label class="orc-marca"><input type="checkbox" name="encerrado" ${p.encerrado ? 'checked' : ''}> <span>Pacote encerrado</span></label>` : ''}
    <div class="acoes">${p ? '<button type="button" class="btn perigo fantasma esq" id="excluir">Excluir</button>' : ''}<button type="button" class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario">Salvar</button></div></form>`, (dl) => {
    const fm = $('#fpac', dl), mostra = () => { $('#dinheiro', dl).hidden = !!fm.orcamento_id?.value; };
    mostra(); if (fm.orcamento_id) fm.orcamento_id.onchange = mostra;
    $('#cancelar', dl).onclick = X.fecharDialogo;
    fm.onsubmit = async (ev) => {
      ev.preventDefault(); const v = Object.fromEntries(new FormData(fm)), total = Math.round(Number(v.total));
      if (!(total > 0)) return aviso('Informe quantos dias tem o pacote.', true);
      const orc = v.orcamento_id || null;
      await tenta(async () => { await D.salvar('pacotes', { ...(p ? { id: p.id } : {}), cliente_id: c.id, orcamento_id: orc, nome: v.nome.trim(), total, inicio: v.inicio, validade: v.validade || null,
        valor: orc ? null : valorDe(v.valor), pago_em: orc ? null : v.pago_em || null, encerrado: !!v.encerrado }); X.fecharDialogo(); await X.recarregar(); X.render(); }, 'Pacote salvo');
    };
    const ex = $('#excluir', dl); if (ex) ex.onclick = async () => {
      if (!(await X.confirmar('Excluir pacote?', 'Os trabalhos ligados a ele continuam na agenda.', 'Excluir', true))) return;
      await tenta(async () => { await D.excluir('pacotes', p.id); await X.recarregar(); X.render(); }, 'Pacote excluído');
    };
  });
}
