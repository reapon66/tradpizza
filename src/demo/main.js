import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource-variable/figtree/wght.css';
import './demo.css';
import { CARDAPIO } from '../data/cardapio.js';
import { CLIMA } from '../config.js';
import { Etiquetas } from '../ui/etiquetas.js';
import { Baralho } from './baralho.js';
import { roteiro, cenaEm } from './roteiro.js';
import { PalcoTv } from './palcoTv.js';
import { Tela } from './tela.js';
import { siteMudou } from './versao.js';

const RAIZ = '../'; // esta página mora um nível abaixo do site
const $ = (s) => document.querySelector(s);
const tela = new Tela({ raiz: RAIZ });
let palco = null, etiquetas = null, baralho = null;
let cenas = [], relogio = 0, cena = null, lado = -1;

/* ───────── apresentação ───────── */
/** Troca de sabor. Se um deles der defeito, a TV segue para o próximo. */
function proximo() {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const voltas = baralho.voltas, sabor = baralho.proximo();
    if (baralho.voltas > voltas) fimDaVolta();
    try { apresentar(sabor); return; } catch (e) { console.error(`Pulei ${sabor.id}`, e); }
  }
  setTimeout(() => location.reload(), 5000);
}

function apresentar(sabor) {
  const clima = CLIMA[sabor.categoria];
  lado = -lado; // alterna os lados: descansa a tela da TV e varia o quadro
  tela.apresentar(sabor, clima, lado);
  let montagem = 0.5 * sabor.receita.length; // sem 3D, um ingrediente a cada 0,8 s
  if (palco) {
    etiquetas.limpar();
    medir();
    montagem = palco.apresentar(sabor, clima, lado).duracao;
  }
  cenas = roteiro({ montagem, ingredientes: sabor.receita.length });
  relogio = 0; cena = null;
}

function avancar(dt) {
  relogio += dt;
  if (relogio >= cenas.at(-1).fim) proximo();
  const c = cenaEm(cenas, relogio);
  if (!palco && c.nome === 'montagem') tela.acender(Math.floor(((relogio - c.ini) / (c.fim - c.ini)) * tela.itens.length));
  if (c.nome === cena) return;
  cena = c.nome;
  palco?.cenaNova(cena);
  tela.cena(cena);
  if (cena === 'troca') tela.clarao();
}

/** Ao fim de uma volta: qualidade cheia de novo e, se o site mudou, recarrega com o cardápio novo. */
async function fimDaVolta() {
  palco?.restaurarQualidade(); palco?.redimensionar();
  if (import.meta.env.DEV) return;
  try {
    const r = await fetch(location.pathname, { cache: 'no-store' });
    if (r.ok && siteMudou(await r.text(), $('script[type="module"][src]').getAttribute('src'))) location.reload();
  } catch { /* sem internet: segue com o que já está na tela */ }
}

/* ───────── palco ───────── */
function medir() {
  const q = $('#quadro').getBoundingClientRect();
  Object.assign(palco.alvo, { x: q.left, y: q.top, w: q.width, h: q.height });
}

async function ligarPalco() {
  // /demo?leve força a versão leve num aparelho que engasga
  const leve = new URLSearchParams(location.search).has('leve') || (navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) < 4;
  // a TV é uma vitrine: a animação é o conteúdo, então não segue "reduzir movimento" do sistema
  palco = new PalcoTv($('#palco'), { leve, raiz: RAIZ });
  etiquetas = new Etiquetas(palco);
  palco.em('antes', () => avancar(palco.ultimoDt));
  palco.em('depois', () => etiquetas.atualizar());
  palco.em('evento', (ev, m) => {
    if (!ev.camada || ev.camada === m.massa) return;
    tela.acender(m.metades[0].camadas.indexOf(ev.camada));
    palco.bancada.saltar(ev.camada.id);
  });
  palco.em('pronta', () => tela.concluir());
  palco.em('modo', (modo) => { if (modo === 'camadas') etiquetas.montar(palco.modelo); });
  $('#palco').addEventListener('webglcontextlost', () => setTimeout(() => location.reload(), 3000));
  await new Promise((pronto) => { palco.materiais.gerente.onLoad = pronto; setTimeout(pronto, 9000); for (const n of palco.materiais.nomes) palco.materiais.criar(n); });
  await palco.aquecer();
}

/** Sem 3D: a foto do cardápio no lugar, com os mesmos textos e o mesmo ritmo. */
function relogioSimples() {
  let antes = performance.now();
  const laco = (agora) => { requestAnimationFrame(laco); avancar(Math.min((agora - antes) / 1000, 0.05)); antes = agora; };
  requestAnimationFrame(laco);
}

/* ───────── TV ───────── */
let trava = null;
async function manterAcesa() {
  try { trava = await navigator.wakeLock?.request('screen'); } catch { /* o aparelho não deixa: vale a configuração dele */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && (!trava || trava.released)) manterAcesa(); });

const telaCheia = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {});
addEventListener('click', telaCheia);
addEventListener('keydown', (e) => {
  if (e.repeat || !cena) return;
  if (e.key === 'Enter' || e.key === 'f') telaCheia();
  if (e.key === 'ArrowRight' && cena !== 'troca') relogio = cenas.at(-1).ini;
});
addEventListener('resize', () => { tela.ajustar(); if (palco) { palco.redimensionar(); medir(); } });

/* ───────── começa ───────── */
manterAcesa();
await Promise.all([document.fonts.load('400 40px "Bowlby One"', 'Ação'), document.fonts.load('600 40px "Figtree Variable"', 'Ação')]).catch(() => {});
try { await ligarPalco(); } catch (e) {
  console.warn('Sem WebGL, mostrando as fotos.', e);
  palco = null; tela.semPalco();
}
baralho = new Baralho(palco ? CARDAPIO : CARDAPIO.filter((s) => s.foto));
proximo();
if (palco) palco.iniciar(); else relogioSimples();
tela.pronta();
if (import.meta.env.DEV) window.demo = { palco, tela, apresentar, get cena() { return cena; }, get relogio() { return relogio; }, set relogio(t) { relogio = t; }, get cenas() { return cenas; }, CARDAPIO, proximo };
