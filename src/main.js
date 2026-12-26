import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource-variable/figtree/wght.css';
import './style.css';
import { CARDAPIO, porId } from './data/cardapio.js';
import { CLIMA, LOJA, SABOR_INICIAL } from './config.js';
import { statusLoja } from './horario.js';
import { Lista } from './ui/lista.js';
import { Ficha } from './ui/ficha.js';
import { Etiquetas } from './ui/etiquetas.js';
import { gestos } from './ui/gestos.js';
import { Palco } from './three/palco.js';
import { clamp, lerp } from './three/util.js';

const $ = (s) => document.querySelector(s);
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────── loja ───────── */
for (const a of document.querySelectorAll('[data-pedir]')) Object.assign(a, { href: LOJA.pedidos, target: '_blank', rel: 'noopener' });
$('#totais').textContent = `${CARDAPIO.filter((s) => s.tipo === 'pizza').length} pizzas e ${CARDAPIO.filter((s) => s.tipo === 'esfiha').length} esfihas`;
$('#lkMapa').href = LOJA.mapa; $('#endereco').textContent = `${LOJA.endereco}, ${LOJA.cidade}`;
$('#lkZap').href = LOJA.whatsapp; $('#telefone').textContent = LOJA.telefone;
$('#lkInsta').href = LOJA.instagram; $('#arroba').textContent = LOJA.arroba;
const mostrarStatus = () => { const s = statusLoja(); $('#status').textContent = s.texto; $('#status').classList.toggle('aberta', s.aberta); };
mostrarStatus(); setInterval(mostrarStatus, 60_000);

/* ───────── estado ───────── */
const doEndereco = () => porId.get(decodeURIComponent(location.hash.slice(1)));
const estado = { a: doEndereco() ?? porId.get(SABOR_INICIAL), b: null, meio: false, alvo: 0 };
let escolheu = !!doEndereco();
let palco = null, etiquetas = null;

const lista = new Lista((id, daFolha) => {
  escolher(porId.get(id));
  if (daFolha) $('#sabores').scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth' });
});
const ficha = new Ficha({
  aoIngrediente: (metade, i) => { if (palco?.modelo) palco.destacar(palco.modelo.metades[metade]?.camadas[i]); },
  aoTrocar: (i) => { estado.alvo = i; desenhar(); if (matchMedia('(max-width: 820px)').matches) lista.abrir(); },
});

function escolher(sabor) {
  escolheu = true;
  if (estado.meio && sabor.tipo === 'pizza') { if (estado.alvo) estado.b = sabor; else estado.a = sabor; estado.alvo = estado.b ? null : 1; }
  else Object.assign(estado, { a: sabor, b: null, meio: false, alvo: 0 });
  history.replaceState(null, '', `#${estado.a.id}`);
  desenhar(); apresentar();
}

function desenhar() {
  const { a, b, meio, alvo } = estado;
  document.body.dataset.clima = CLIMA[(b && alvo === null ? b : a).categoria];
  ficha.mostrar(estado);
  lista.marcar([a.id, b?.id].filter(Boolean));
  $('#btMeio').hidden = a.tipo !== 'pizza';
  $('#btMeio').setAttribute('aria-pressed', meio);
  $('#btFatia').lastElementChild.textContent = a.tipo === 'pizza' ? 'Puxar fatia' : 'Partir ao meio';
  const aviso = $('#avisoMetade');
  aviso.hidden = !meio || alvo === null;
  aviso.textContent = b ? 'Escolha o sabor que entra no lugar.' : `Metade ${a.nome}. Agora escolha a outra.`;
  const nome = b ? `meio a meio de ${a.nome} e ${b.nome}` : `${a.tipo === 'pizza' ? 'pizza' : 'esfiha'} ${a.nome}`;
  $('#vagaCena').setAttribute('aria-label', `Modelo 3D: ${nome}. Setas giram, mais e menos aproximam, Enter puxa a fatia.`);
  document.body.style.setProperty('--foto', a.foto ? `url("${import.meta.env.BASE_URL}${a.foto}")` : 'none');
  $('#anuncio').textContent = nome;
}

/* ───────── palco ───────── */
let espera = 0;
/** Monta o sabor escolhido. Cliques em sequência só montam o último. */
function apresentar(animar = true) {
  if (!palco) return;
  clearTimeout(espera);
  espera = setTimeout(() => {
    const sabores = estado.b ? [estado.a, estado.b] : [estado.a];
    if (animar && !reduzido) ficha.preparar();
    etiquetas.limpar();
    palco.mostrar({ tipo: estado.a.tipo, sabores, animar });
  }, 40);
}

const entrando = $('#entrando');
function anunciar(texto) {
  entrando.textContent = texto;
  entrando.classList.remove('entra'); void entrando.offsetWidth; entrando.classList.add('entra');
}

function ligarPalco() {
  const leve = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) <= 4;
  palco = new Palco($('#palco'), { leve, reduzido });
  etiquetas = new Etiquetas(palco);
  const heroi = $('#vagaAbertura'), cena = $('#vagaCena'), secao = $('#sabores');

  palco.em('antes', () => {
    const p = clamp(scrollY / Math.max(1, secao.offsetTop)), e = p * p * (3 - 2 * p);
    palco.abertura = 1 - e;
    const h = heroi.getBoundingClientRect(), c = cena.getBoundingClientRect();
    for (const k of ['x', 'y']) palco.alvo[k] = lerp(h[k], c[k], e);
    palco.alvo.w = lerp(h.width, c.width, e); palco.alvo.h = lerp(h.height, c.height, e);
    // primeira visita ao montador: a pizza da abertura é montada ali
    if (p > 0.86 && !escolheu) { escolheu = true; ficha.preparar(); palco.remontar(); }
  });
  palco.em('depois', () => etiquetas.atualizar());
  palco.em('evento', (ev, m) => {
    if (ev.forno) { anunciar('Forno'); return; }
    if (ev.camada.tipo === 'massa') { anunciar('Massa'); return; }
    const i = m.metades[ev.camada.metade].camadas.indexOf(ev.camada);
    ficha.acender(ev.camada.metade, i);
    const juntas = m.eventos.filter((x) => x.camada?.rotulo && x.camada !== m.massa && Math.abs(x.t - ev.t) < 0.05);
    if (juntas[0] === ev) anunciar([...new Set(juntas.map((x) => x.camada.rotulo))].join(' + '));
  });
  palco.em('pronta', () => ficha.concluir());
  palco.em('modo', (modo) => {
    $('#btFatia').setAttribute('aria-pressed', modo === 'fatia');
    $('#btCamadas').setAttribute('aria-pressed', modo === 'camadas');
    document.querySelector('.cena').classList.toggle('separada', modo === 'camadas');
    if (modo === 'camadas') etiquetas.montar(palco.modelo);
  });

  const alternar = (modo) => palco.mudarModo(palco.modo === modo ? 'inteira' : modo);
  const tocar = (x, y) => {
    if (palco.montando) { palco.pular(); return; }
    if (x !== undefined && !palco.acertou(x, y)) return;
    if (palco.modo !== 'camadas') alternar('fatia');
  };
  gestos(cena, palco, { aoTocar: tocar });
  gestos(heroi, palco, {});
  $('#btMontar').addEventListener('click', () => { ficha.preparar(); palco.remontar(); });
  $('#btFatia').addEventListener('click', () => alternar('fatia'));
  $('#btCamadas').addEventListener('click', () => alternar('camadas'));
  $('#btMais').addEventListener('click', () => palco.darZoom(1.25));
  $('#btMenos').addEventListener('click', () => palco.darZoom(1 / 1.25));

  let largura = innerWidth;
  addEventListener('resize', () => {
    // no celular a barra do navegador muda só a altura: não precisa refazer nada
    if (matchMedia('(pointer: coarse)').matches && innerWidth === largura) return;
    largura = innerWidth; palco.redimensionar();
  });
  // descansa quando a pizza não está na tela
  const olho = new IntersectionObserver((v) => { for (const x of v) x.target.visivel = x.isIntersecting; palco.ativo = !!(heroi.visivel || cena.visivel); }, { rootMargin: '60px' });
  olho.observe(heroi); olho.observe(cena);

  palco.mostrar({ tipo: estado.a.tipo, sabores: [estado.a], animar: false });
  const pronto = async () => {
    await palco.aquecer();
    document.body.classList.add('pronto');
    palco.iniciar();
    if (doEndereco()) { $('#sabores').scrollIntoView({ behavior: 'auto' }); ficha.preparar(); palco.remontar(); }
  };
  let feito = false;
  const umaVez = () => { if (!feito) { feito = true; pronto(); } };
  palco.materiais.gerente.onLoad = umaVez;
  palco.materiais.gerente.onError = () => {}; // textura que faltar não impede de abrir
  setTimeout(umaVez, 9000);
}

$('#btMeio').addEventListener('click', () => {
  const tinhaDois = !!estado.b;
  if (estado.meio) { Object.assign(estado, { b: null, meio: false, alvo: 0 }); desenhar(); if (tinhaDois) apresentar(); return; }
  Object.assign(estado, { b: null, meio: true, alvo: 1 });
  desenhar();
  if (matchMedia('(max-width: 820px)').matches) lista.abrir();
});
addEventListener('hashchange', () => { const s = doEndereco(); if (s && s !== estado.a) escolher(s); });

lista.irPara(estado.a);
desenhar();
try { ligarPalco(); } catch (e) {
  console.warn('Sem WebGL, mostrando as fotos.', e);
  palco = null;
  document.body.classList.add('sem-3d', 'pronto');
}
if (import.meta.env.DEV) window.palco = palco;
