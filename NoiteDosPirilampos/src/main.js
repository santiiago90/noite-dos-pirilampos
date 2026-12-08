import './estilo.css';

import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';

import Nivel from './Nivel.js';
import Teclado from './Teclado.js';
import { NIVEIS } from './niveis.js';
import { Som } from './Som.js';

// ========================================
// NOITE DOS PIRILAMPOS
// ----------------------------------------
// Foge dos morcegos e apanha pirilampos
// para manter o teu frasco aceso.
// ========================================

await RAPIER.init();

// ========================================
// RENDERER E CÂMARA
// ========================================

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('jogo').appendChild(renderer.domElement);

const camera = new THREE.OrthographicCamera(-9, 9, 5, -5, 0.1, 100);
camera.position.set(0, 0, 10);

function redimensionar() {

    const proporcao = window.innerWidth / window.innerHeight;

    // Mostrar sempre 10 unidades de altura (e pelo menos 12 de largura)
    const largura = Math.max(12, 10 * proporcao);
    const altura = largura / proporcao;

    camera.left = -largura / 2;
    camera.right = largura / 2;
    camera.top = altura / 2;
    camera.bottom = -altura / 2;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', redimensionar);
redimensionar();

// ========================================
// ESTADO DO JOGO
// ========================================

const teclado = new Teclado();

let nivel = null;
let indiceNivel = 0;
let pausado = false;
let nivel2Desbloqueado = false;   // volta a ficar bloqueado ao abrir o jogo
let tempoTotal = 0;
let emMenu = false;               // nível 1 a servir de fundo do menu

const hud = {
    caixa: document.getElementById('hud'),
    nivel: document.getElementById('hud-nivel'),
    vidas: document.getElementById('hud-vidas'),
    pirilampos: document.getElementById('hud-pirilampos'),
    tempo: document.getElementById('hud-tempo'),
    luz: document.getElementById('hud-luz-barra')
};

const caixaMensagem = document.getElementById('mensagem');
let tempoMensagem = 0;

function mostrarMensagem(texto, segundos = 2) {

    caixaMensagem.textContent = texto;
    caixaMensagem.classList.remove('escondido');
    tempoMensagem = segundos;
}

function formatarTempo(segundos) {

    const s = Math.max(0, Math.ceil(segundos));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ========================================
// ECRÃS (menus)
// ========================================

let ecraAtual = null;

function mostrarEcra(html, acoes) {

    fecharEcra();
    caixaMensagem.classList.add('escondido');

    ecraAtual = document.createElement('div');
    ecraAtual.className = 'ecra';
    ecraAtual.innerHTML = `<div class="painel">${html}</div>`;
    document.body.appendChild(ecraAtual);

    for (const [id, acao] of Object.entries(acoes)) {

        ecraAtual.querySelector('#' + id)?.addEventListener('click', () => {
            Som.ativar();
            acao();
        });
    }

    ecraAtual.querySelector('button:not(:disabled)')?.focus();
}

function fecharEcra() {

    ecraAtual?.remove();
    ecraAtual = null;
}

function menuInicial() {

    terminarNivel();

    // O Nível 1 fica parado por trás do menu
    nivel = criarNivel(0);
    emMenu = true;
    pausado = true;
    hud.caixa.classList.add('escondido');

    mostrarEcra(`
        <h1>✨ Noite dos Pirilampos 🦇</h1>
        <p>
            Ficaste perdido na floresta à noite. O teu frasco de
            pirilampos é a única luz que tens... e os morcegos
            adoram luz!
        </p>
        <button id="jogar">▶ JOGAR</button>
        <button id="escolher" class="secundario">ESCOLHER NÍVEL</button>
        <button id="como" class="secundario">COMO JOGAR</button>
        <button id="creditos" class="secundario">CRÉDITOS</button>
    `, {
        jogar: () => comecarNivel(0),
        escolher: menuNiveis,
        como: menuComoJogar,
        creditos: menuCreditos
    });
}

function menuCreditos() {

    mostrarEcra(`
        <h2>Créditos</h2>
        <dl class="creditos">
            <dt>Aluno</dt>
            <dd>Santiago Fernandes</dd>
            <dt>Ano curricular</dt>
            <dd>2026/27</dd>
            <dt>Unidade curricular</dt>
            <dd>Desenvolvimento de Jogos Web e Moveis</dd>
            <dt>Curso</dt>
            <dd>Informática Web, Móvel e na Nuvem</dd>
            <dt>Professor</dt>
            <dd>Nuno Carapito</dd>
        </dl>
        <button id="voltar" class="secundario">← VOLTAR</button>
    `, { voltar: menuInicial });
}

function menuNiveis() {

    mostrarEcra(`
        <h2>Escolher nível</h2>
        <button id="n1">🌲 Nível 1 - ${NIVEIS[0].nome}</button>
        <button id="n2" ${nivel2Desbloqueado ? '' : 'disabled'}>
            ${nivel2Desbloqueado ? '🪨' : '🔒'} Nível 2 - ${NIVEIS[1].nome}
        </button>
        ${nivel2Desbloqueado ? '' : '<p>Termina o Nível 1 para desbloquear o Nível 2.</p>'}
        <button id="voltar" class="secundario">← VOLTAR</button>
    `, {
        n1: () => comecarNivel(0),
        n2: () => comecarNivel(1),
        voltar: menuInicial
    });
}

function menuComoJogar() {

    mostrarEcra(`
        <h2>Como jogar</h2>
        <ul>
            <li><span class="tecla">A</span> <span class="tecla">D</span> ou setas: andar</li>
            <li><span class="tecla">W</span> / <span class="tecla">Espaço</span> / <span class="tecla">↑</span>: saltar (podes saltar <b>2 vezes</b> no ar)</li>
            <li><span class="tecla">P</span> / <span class="tecla">Esc</span>: pausa</li>
            <li>✨ Apanha pirilampos para encher o frasco e recarregar a luz.</li>
            <li>🌑 A luz vai-se apagando. Sem luz, perdes vidas!</li>
            <li>🦇 Foge dos morcegos: mais luz = veem-te de mais longe.</li>
            <li>🏠 Cumpre o tempo mínimo e apanha os pirilampos pedidos. Depois entra na cabana no lado direito do cenário.</li>
        </ul>
        <button id="voltar" class="secundario">← VOLTAR</button>
    `, { voltar: menuInicial });
}

function ecraInicioNivel(indice) {

    const config = NIVEIS[indice];

    mostrarEcra(`
        <h1>Nível ${config.numero}</h1>
        <h2>${config.nome}</h2>
        <p>${config.descricao}</p>
        <p>
            🏠 Sobrevive pelo menos <b>${formatarTempo(config.tempoMinimo)}</b> e apanha
            <b>${config.pirilampos.objetivo} pirilampos</b>. Depois entra na cabana.
        </p>
        <button id="comecar">COMEÇAR</button>
    `, {
        comecar: () => {
            fecharEcra();
            pausado = false;
        }
    });
}

function ecraPausa() {

    mostrarEcra(`
        <h1>Pausa</h1>
        <button id="continuar">▶ CONTINUAR</button>
        <button id="recomecar" class="secundario">↻ RECOMEÇAR NÍVEL</button>
        <button id="menu" class="secundario">← MENU</button>
    `, {
        continuar: alternarPausa,
        recomecar: () => comecarNivel(indiceNivel),
        menu: menuInicial
    });
}

function ecraVitoria(resumo) {

    tempoTotal += resumo.tempo;

    if (indiceNivel === 0) {
        nivel2Desbloqueado = true;
        comecarNivel(1);
        return;
    }

    mostrarEcra(`
        <h1>🏆 Chegaste a casa!</h1>
        <p>Fugiste de todos os morcegos e o teu frasco brilha como uma lanterna.</p>
        <p>⏱ Tempo total: <b>${formatarTempo(tempoTotal)}</b></p>
        <button id="denovo">↻ JOGAR OUTRA VEZ</button>
        <button id="menu" class="secundario">← MENU</button>
    `, {
        denovo: () => comecarNivel(0),
        menu: menuInicial
    });
}

function ecraDerrota(resumo) {

    mostrarEcra(`
        <h1>🦇 Os morcegos ganharam...</h1>
        <p>Aguentaste ${formatarTempo(resumo.tempo)} e apanhaste ${resumo.apanhados} pirilampos.</p>
        <button id="recomecar">↻ TENTAR OUTRA VEZ</button>
        <button id="menu" class="secundario">← MENU</button>
    `, {
        recomecar: () => comecarNivel(indiceNivel),
        menu: menuInicial
    });
}

// ========================================
// NÍVEIS
// ========================================

function terminarNivel() {

    nivel?.destruir();
    nivel = null;
    hud.caixa.classList.add('escondido');
    caixaMensagem.classList.add('escondido');
}

function criarNivel(indice) {

    return new Nivel(NIVEIS[indice], camera, teclado, {
        aoGanhar: (resumo) => setTimeout(() => ecraVitoria(resumo), 700),
        aoPerder: (resumo) => setTimeout(() => ecraDerrota(resumo), 900),
        mostrarMensagem
    });
}

function comecarNivel(indice) {

    terminarNivel();

    // O tempo total só volta a zero ao começar no Nível 1
    if (indice === 0) {
        tempoTotal = 0;
    }

    indiceNivel = indice;
    emMenu = false;
    teclado.limpar();

    nivel = criarNivel(indice);

    hud.caixa.classList.remove('escondido');
    hud.nivel.textContent = `Nível ${NIVEIS[indice].numero} · ${NIVEIS[indice].nome}`;

    // Fica parado até carregar em "Começar"
    pausado = true;
    ecraInicioNivel(indice);
}

function alternarPausa() {

    if (!nivel || nivel.acabou) return;

    pausado = !pausado;
    teclado.limpar();

    if (pausado) {
        ecraPausa();
    } else {
        fecharEcra();
    }
}

teclado.aoPausar = () => {

    // Só pausa a meio do jogo (não nos outros ecrãs)
    if (nivel && !emMenu && !nivel.acabou && (!ecraAtual || pausado)) {
        alternarPausa();
    }
};

function atualizarHud() {


    hud.vidas.textContent =
        '❤'.repeat(Math.max(0, nivel.jogador.vidas)) +
        '🖤'.repeat(Math.max(0, nivel.jogador.vidasMaximas - nivel.jogador.vidas));

    const objetivo = nivel.config.pirilampos.objetivo;
    hud.pirilampos.textContent = `✨ ${nivel.apanhados} / ${objetivo}`;
    hud.pirilampos.classList.toggle('feito', nivel.apanhados >= objetivo);

    const restante = nivel.config.tempoMinimo - nivel.tempo;
    if (nivel.portaAberta) {
        hud.tempo.textContent = '🏠 Cabana aberta';
    } else {
        hud.tempo.textContent = restante > 0 ? `⏱ ${formatarTempo(restante)}` : '⏱ Tempo cumprido';
    }
    hud.tempo.classList.toggle('feito', restante <= 0);

    hud.luz.style.width = `${Math.round(nivel.luz * 100)}%`;
    hud.luz.classList.toggle('fraca', nivel.luz < 0.25);
}

// ========================================
// CICLO PRINCIPAL
// ========================================

let ultimoInstante = performance.now();

function ciclo(agora) {

    requestAnimationFrame(ciclo);

    // Evitar saltos enormes se o separador esteve escondido
    const delta = Math.min((agora - ultimoInstante) / 1000, 0.05);
    ultimoInstante = agora;

    if (nivel) {

        if (!pausado) {
            nivel.atualizar(delta);

            if (tempoMensagem > 0) {
                tempoMensagem -= delta;
                if (tempoMensagem <= 0) caixaMensagem.classList.add('escondido');
            }
        }

        if (!emMenu) atualizarHud();
        nivel.render(renderer);

    } else {
        renderer.clear();
    }
}

menuInicial();
requestAnimationFrame(ciclo);

// Para depuração na consola (F12)
window.jogo = {
    get nivel() { return nivel; },
    desbloquear: () => { nivel2Desbloqueado = true; }
};
