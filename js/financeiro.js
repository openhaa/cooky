// Painel financeiro: o que entrou, o que falta receber e o limite do MEI.
import * as R from './regras.js';
import * as K from './cozinha.js';
import { blocoTeto } from './orcamentos.js';

let X, ano = null;
export const prepararFinanceiro = (u) => { X = u; };

export function telaFinanceiro() {
  const { E, esc } = X, hoje = R.hojeLocal(), esteAno = Number(hoje.slice(0, 4));
  ano ??= esteAno;
  const base = { fechamentos: E.fechamentos, orcamentos: E.orcamentos, pacotes: E.pacotes.map((p) => ({ ...p, cliente: E.clientes.find((c) => c.id === p.cliente_id)?.nome })) };
  const porFechar = R.periodosAte(hoje, E.config).filter((p) => p.fim < hoje && !E.fechamentos.some((f) => f.referencia === p.referencia)).map((p) => R.calculaFechamento(p, E.lancamentos, E.config));
  const entrou = K.recebimentos(base), doAno = entrou.filter((x) => x.data.startsWith(String(ano))), falta = K.aReceber({ ...base, porFechar }, hoje);
  const soma = (l) => R.centavos(l.reduce((t, x) => t + x.valor, 0)), atrasados = falta.filter((x) => x.atrasado);
  const anos = [...new Set([esteAno + 1, esteAno, ...entrou.map((x) => Number(x.data.slice(0, 4)))])].sort((a, b) => b - a);
  const meses = [...new Set(doAno.map((x) => x.data.slice(0, 7)))];
  const li = (x, extra = '') => `<li class="clicavel" data-ir="${esc(x.rota)}"><div class="dia"><b>${x.data ? x.data.slice(8, 10) : '–'}</b><small>${x.data ? R.nomeMes(x.data).slice(0, 3) : 'data'}</small></div>
    <div class="det"><div>${esc(x.nome)}</div><div class="o">${esc(x.detalhe)}</div></div><div class="tot">${R.moeda(x.valor)}${extra}</div></li>`;
  return `<div class="linha" style="margin-bottom:12px"><h1>Financeiro</h1><select id="selAno" aria-label="Ano" style="width:auto">${anos.map((a) => `<option ${a === ano ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
    <div class="grade-2" style="margin-bottom:14px"><div class="metrica"><div class="rotulo">Recebido em ${ano}</div><div class="valor">${R.moeda(soma(doAno))}</div></div>
      <div class="metrica"><div class="rotulo">Falta receber</div><div class="valor">${R.moeda(soma(falta))}</div>${atrasados.length ? `<div class="sub" style="color:var(--alerta)">${R.moeda(soma(atrasados))} com data vencida</div>` : ''}</div></div>
    ${blocoTeto(ano)}
    <p class="fraco" style="margin:-6px 0 14px">O limite conta o que foi faturado no ano, mesmo que ainda não tenha sido pago. Reembolsos ficam de fora.</p>
    <section class="cartao"><h2>Falta receber</h2>${falta.length ? `<ul class="lista">${falta.map((x) => li(x, x.atrasado ? '<br><span class="selo alerta">vencido</span>' : '')).join('')}</ul>` : '<p class="fraco" style="margin:0">Nada pendente.</p>'}</section>
    <section class="cartao"><h2>Recebido em ${ano}</h2>${meses.length ? meses.map((m) => { const l = doAno.filter((x) => x.data.startsWith(m)); return `<div class="linha trab-mes"><h3>${R.nomeMes(m + '-01')}</h3><b class="num">${R.moeda(soma(l))}</b></div><ul class="lista">${l.map((x) => li(x)).join('')}</ul>`; }).join('') : '<p class="fraco" style="margin:0">Nenhum pagamento registrado neste ano.</p>'}</section>`;
}
export function ligarFinanceiro() {
  X.ligarLinhas();
  X.$('#selAno').onchange = (ev) => { ano = Number(ev.target.value); X.render(); };
}
