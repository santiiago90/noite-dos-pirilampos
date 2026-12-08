import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';

import Jogador from './Jogador.js';
import Morcego from './Morcego.js';
import Pirilampo from './Pirilampo.js';
import { Som } from './Som.js';
import {
    texturasMorcego,
    texturaMorcegoPendurado,
    texturaPirilampo,
    texturaOlhos,
    texturaCenario,
    texturaChao
} from './Texturas.js';

// ========================================
// NÍVEL
// ----------------------------------------
// Constrói um nível a partir da configuração
// em niveis.js e trata das regras:
//   - atingir o tempo mínimo, recolher os pirilampos pedidos e entrar na cabana
//   - a luz do frasco vai-se apagando
// ========================================

const MAX_LUZES = 16;
const PASSO_FISICA = 1 / 60;

export default class Nivel {

    constructor(config, camera, teclado, eventos) {

        this.config = config;
        this.camera = camera;
        this.teclado = teclado;
        this.eventos = eventos;   // { aoGanhar, aoPerder, mostrarMensagem }

        this.cena = new THREE.Scene();
        this.cena.background = new THREE.Color(config.tema.ceu);

        this.mundo = new RAPIER.World({ x: 0, y: -24 });
        this.mundo.timestep = PASSO_FISICA;
        this.acumulador = 0;

        this.tempo = 0;
        this.apanhados = 0;
        this.luz = 1;
        this.tempoEscuro = 0;
        this.tempoProximoPirilampo = 1;
        this.indiceReforco = 0;
        this.acabou = false;
        this.portaAberta = false;
        this.estavaNaPorta = false;

        // Tudo o que precisa de dispose() no fim
        this.descartaveis = [];

        this.criarRecursos();
        this.criarCeu();
        this.criarChao();
        this.criarCabana();
        this.criarPlataformas();
        this.criarParedes();
        this.criarEscuridao();

        this.jogador = new Jogador(this.cena, this.mundo, config.inicio[0], config.inicio[1]);
        this.ultimoPontoSeguro = new THREE.Vector2(config.inicio[0], config.inicio[1]);

        this.morcegos = config.morcegos.map((m) => this.criarMorcego(m));
        this.pirilampos = [];

        // Começar com alguns pirilampos no mapa
        for (let i = 0; i < config.pirilampos.iniciais; i++) {
            this.criarPirilampo();
        }

        this.camera.position.x = config.inicio[0];
    }

    // ====================================
    // RECURSOS PARTILHADOS
    // ====================================

    criarRecursos() {

        const tema = this.config.tema;

        this.recursos = {
            texturasAsas: texturasMorcego(tema.morcego),
            texturaPendurado: texturaMorcegoPendurado(tema.morcego),
            geometriaMorcego: new THREE.PlaneGeometry(1.15, 0.86),
            geometriaOlhos: new THREE.PlaneGeometry(0.32, 0.16),
            materialOlhos: new THREE.MeshBasicMaterial({
                map: texturaOlhos(),
                transparent: true,
                depthWrite: false,
                depthTest: false,
                blending: THREE.AdditiveBlending
            }),
            texturaBrilho: texturaPirilampo(),
            geometriaBrilho: new THREE.PlaneGeometry(1.1, 1.1)
        };

        const r = this.recursos;

        this.descartaveis.push(
            ...r.texturasAsas, r.texturaPendurado, r.geometriaMorcego,
            r.geometriaOlhos, r.materialOlhos.map, r.materialOlhos,
            r.texturaBrilho, r.geometriaBrilho
        );
    }

    adicionar(mesh) {

        this.cena.add(mesh);
        this.descartaveis.push(mesh.geometry, mesh.material);

        if (mesh.material.map) {
            this.descartaveis.push(mesh.material.map);
        }

        return mesh;
    }

    // ====================================
    // CÉU, ESTRELAS, LUA, ÁRVORES, TETO
    // ====================================

    criarCeu() {

        const tema = this.config.tema;
        const { esquerda, direita } = this.config.limites;
        const largura = direita - esquerda + 40;

        this.camadas = [];

        // Estrelas
        if (tema.estrelas) {

            const pontos = [];

            for (let i = 0; i < 260; i++) {
                pontos.push(
                    esquerda - 20 + Math.random() * largura,
                    -1 + Math.random() * 7,
                    -9
                );
            }

            const geometria = new THREE.BufferGeometry();
            geometria.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));

            const estrelas = new THREE.Points(
                geometria,
                new THREE.PointsMaterial({ color: 0xdfe6ff, size: 2, sizeAttenuation: false })
            );

            this.cena.add(estrelas);
            this.descartaveis.push(geometria, estrelas.material);
            this.camadas.push({ objeto: estrelas, fator: 0.92 });
        }

        // Lua (quase parada = muito longe)
        if (tema.lua) {

            const lua = this.adicionar(new THREE.Mesh(
                new THREE.PlaneGeometry(3.4, 3.4),
                new THREE.MeshBasicMaterial({ map: texturaCenario('lua'), transparent: true, depthWrite: false })
            ));

            lua.position.set(4, 3, -8);
            this.camadas.push({ objeto: lua, fator: 0.97, xBase: 4 });
        }

        // Duas filas de árvores com parallax
        tema.fundo.forEach((imagem, indice) => {

            const grupo = new THREE.Group();
            const textura = texturaCenario(imagem);
            const geometria = new THREE.PlaneGeometry(3, 6);
            const material = new THREE.MeshBasicMaterial({
                map: textura, transparent: true, depthWrite: false
            });

            this.descartaveis.push(textura, geometria, material);

            const espaco = indice === 0 ? 2.6 : 3.6;
            const escalaBase = indice === 0 ? 0.8 : 1.15;

            for (let x = esquerda - 16; x < direita + 16; x += espaco + Math.random() * 1.5) {

                const arvore = new THREE.Mesh(geometria, material);
                const escala = escalaBase * (0.8 + Math.random() * 0.45);

                arvore.scale.set(escala, escala, 1);
                arvore.position.set(x, this.config.chaoY + 3 * escala - 0.3, -6 + indice);

                grupo.add(arvore);
            }

            this.cena.add(grupo);
            this.camadas.push({ objeto: grupo, fator: indice === 0 ? 0.6 : 0.35 });
        });

        // Teto de rocha com estalactites (caverna)
        if (tema.teto) {

            const yTeto = this.config.tetoY;

            const teto = this.adicionar(new THREE.Mesh(
                new THREE.PlaneGeometry(largura, 3),
                new THREE.MeshBasicMaterial({ color: tema.corRocha })
            ));

            teto.position.set((esquerda + direita) / 2, yTeto + 1.5, 0.5);

            const textura = texturaCenario('estalactite');
            const geometria = new THREE.PlaneGeometry(0.8, 1.6);
            const material = new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false });

            this.descartaveis.push(textura, geometria, material);

            for (let x = esquerda - 10; x < direita + 10; x += 0.9 + Math.random() * 1.6) {

                const pedra = new THREE.Mesh(geometria, material);
                const escala = 0.5 + Math.random() * 0.9;

                pedra.scale.set(escala, escala, 1);
                pedra.position.set(x, yTeto - 0.8 * escala, 0.5);
                this.cena.add(pedra);
            }

            // Colisor do teto (não se sai por cima)
            this.mundo.createCollider(
                RAPIER.ColliderDesc.cuboid(largura / 2, 0.5)
                    .setTranslation((esquerda + direita) / 2, yTeto + 0.5)
            );
        }
    }

    // ====================================
    // CHÃO (pode ter buracos)
    // ====================================

    criarChao() {

        const tema = this.config.tema;
        const yTopo = this.config.chaoY;

        for (const [x1, x2] of this.config.chao) {

            const largura = x2 - x1;
            const centro = (x1 + x2) / 2;

            const textura = texturaChao(tema.chao, largura / 2);

            const chao = this.adicionar(new THREE.Mesh(
                new THREE.PlaneGeometry(largura, 3),
                new THREE.MeshBasicMaterial({ map: textura })
            ));

            chao.position.set(centro, yTopo - 1.5, 0);

            this.mundo.createCollider(
                RAPIER.ColliderDesc.cuboid(largura / 2, 1.5)
                    .setTranslation(centro, yTopo - 1.5)
                    .setFriction(0)
            );
        }
    }

    criarCabana() {

        const tamanho = 3.2;
        const { cabanaX, chaoY } = this.config;
        const cabana = this.adicionar(new THREE.Mesh(
            new THREE.PlaneGeometry(tamanho, tamanho),
            new THREE.MeshBasicMaterial({
                map: texturaCenario('cabana'),
                transparent: true,
                depthWrite: false
            })
        ));
        cabana.position.set(cabanaX, chaoY + tamanho / 2, -0.5);

        this.luzPorta = this.adicionar(new THREE.Mesh(
            new THREE.PlaneGeometry(0.7, 1.24),
            new THREE.MeshBasicMaterial({
                color: 0xffd580,
                transparent: true,
                opacity: 0.85,
                depthWrite: false
            })
        ));
        this.luzPorta.position.set(cabanaX, chaoY + 0.62, -0.49);
        this.luzPorta.visible = false;
    }

    criarPlataformas() {

        const tema = this.config.tema;

        for (const [x, y, largura] of this.config.plataformas) {

            const textura = texturaChao(tema.plataforma, largura / 2);

            const plataforma = this.adicionar(new THREE.Mesh(
                new THREE.PlaneGeometry(largura, 0.5),
                new THREE.MeshBasicMaterial({ map: textura })
            ));

            plataforma.position.set(x, y - 0.25, 0);

            this.mundo.createCollider(
                RAPIER.ColliderDesc.cuboid(largura / 2, 0.25)
                    .setTranslation(x, y - 0.25)
                    .setFriction(0)
            );
        }
    }

    criarParedes() {

        const { esquerda, direita } = this.config.limites;

        for (const x of [esquerda - 0.5, direita + 0.5]) {
            this.mundo.createCollider(
                RAPIER.ColliderDesc.cuboid(0.5, 30).setTranslation(x, 0)
            );
        }
    }

    // ====================================
    // ESCURIDÃO
    // ----------------------------------------
    // Um retângulo escuro por cima de tudo,
    // com "buracos" de luz à volta do jogador
    // e de cada pirilampo.
    // ====================================

    criarEscuridao() {

        this.luzes = [];

        for (let i = 0; i < MAX_LUZES; i++) {
            this.luzes.push(new THREE.Vector3());
        }

        const material = new THREE.ShaderMaterial({

            transparent: true,
            depthWrite: false,
            depthTest: false,

            uniforms: {
                luzes: { value: this.luzes },
                numeroLuzes: { value: 0 },
                escuridao: { value: this.config.tema.escuridao },
                cor: { value: new THREE.Color(this.config.tema.corEscuridao) }
            },

            vertexShader: `
                varying vec2 vMundo;

                void main() {
                    vec4 mundo = modelMatrix * vec4(position, 1.0);
                    vMundo = mundo.xy;
                    gl_Position = projectionMatrix * viewMatrix * mundo;
                }
            `,

            fragmentShader: `
                #define MAX_LUZES ${MAX_LUZES}

                uniform vec3 luzes[MAX_LUZES];
                uniform int numeroLuzes;
                uniform float escuridao;
                uniform vec3 cor;

                varying vec2 vMundo;

                void main() {

                    float sombra = escuridao;

                    for (int i = 0; i < MAX_LUZES; i++) {

                        if (i >= numeroLuzes) break;

                        float d = distance(vMundo, luzes[i].xy);
                        float raio = luzes[i].z;
                        float claro = 1.0 - smoothstep(raio * 0.25, raio, d);

                        sombra *= 1.0 - claro;
                    }

                    gl_FragColor = vec4(cor, sombra);
                }
            `
        });

        this.escuridao = this.adicionar(new THREE.Mesh(
            new THREE.PlaneGeometry(80, 40),
            material
        ));

        this.escuridao.position.z = 5;
        this.escuridao.renderOrder = 10;
    }

    atualizarEscuridao() {

        const p = this.jogador.posicao;
        let n = 0;

        // Luz do frasco
        this.luzes[n++].set(p.x, p.y, 1.4 + this.luz * 3.4);

        // Luz de cada pirilampo (os mais perto primeiro)
        const perto = this.pirilampos
            .filter((f) => f.intensidade > 0.02)
            .sort((a, b) =>
                Math.abs(a.posicao.x - p.x) - Math.abs(b.posicao.x - p.x)
            );

        for (const f of perto) {

            if (n >= MAX_LUZES) break;

            this.luzes[n++].set(f.posicao.x, f.posicao.y, 0.6 + f.intensidade * 1.1);
        }

        this.escuridao.material.uniforms.numeroLuzes.value = n;
        this.escuridao.position.x = this.camera.position.x;
        this.escuridao.position.y = this.camera.position.y;
    }

    // ====================================
    // MORCEGOS E PIRILAMPOS
    // ====================================

    criarMorcego(opcoes) {

        const base = this.config.morcego;

        return new Morcego(this.cena, this.recursos, {
            rapidez: base.rapidez,
            visao: base.visao,
            tempoPerseguicao: base.tempoPerseguicao,
            ...opcoes
        });
    }

    criarPirilampo() {

        const pontos = this.config.pirilampos.pontos;
        const p = this.jogador ? this.jogador.posicao : { x: 0, y: 0 };

        // Escolher um ponto livre e não em cima do jogador
        const livres = pontos.filter(([x, y]) =>
            !this.pirilampos.some((f) => !f.apanhado && f.base.x === x && f.base.y === y) &&
            Math.hypot(x - p.x, y - p.y) > 3
        );

        if (livres.length === 0) return;

        const [x, y] = livres[Math.floor(Math.random() * livres.length)];

        this.pirilampos.push(new Pirilampo(this.cena, this.recursos, x, y));
    }

    // Morcegos extra que chegam com o tempo
    verificarReforcos() {

        const reforcos = this.config.reforcos;

        while (this.indiceReforco < reforcos.length && this.tempo >= reforcos[this.indiceReforco].tempo) {

            const r = reforcos[this.indiceReforco++];
            const camaraX = this.camera.position.x;
            const metade = (this.camera.right - this.camera.left) / 2;

            for (let i = 0; i < r.quantidade; i++) {

                // Entram por um dos lados do ecrã, lá em cima
                const lado = i % 2 === 0 ? 1 : -1;
                const x = camaraX + lado * (metade + 1);
                const y = 2.5 + Math.random() * 1.5;

                const morcego = this.criarMorcego({ x, y, amplitude: 2.2 });

                // Patrulham perto de onde o jogador está
                morcego.casa.set(camaraX + lado * 3, y - 0.5);
                morcego.mudarEstado('perseguir');

                this.morcegos.push(morcego);
            }

            this.eventos.mostrarMensagem(r.mensagem ?? '🦇 Chegaram mais morcegos!', 2.5);
            Som.guincho();
        }
    }

    // ====================================
    // CICLO DO JOGO
    // ====================================

    atualizar(delta) {

        if (this.acabou) return;

        const config = this.config;

        this.tempo += delta;

        // Física com passo fixo
        this.acumulador += delta;

        while (this.acumulador >= PASSO_FISICA) {

            this.jogador.atualizarFisica(PASSO_FISICA, this.teclado);

            if (this.jogador.acabouDeSaltar) {
                this.jogador.acabouDeSaltar = false;
                Som.salto();
            }

            this.mundo.step();
            this.acumulador -= PASSO_FISICA;
        }

        this.jogador.atualizarVisual(delta);

        const p = this.jogador.posicao;
        const alvo = new THREE.Vector2(p.x, p.y);

        // Guardar o último sítio seguro (no chão)
        if (this.jogador.estaNoChao()) {
            this.ultimoPontoSeguro.set(p.x, p.y + 0.2);
        }

        // Caiu num buraco
        if (p.y < config.chaoY - 5) {

            this.jogador.teleportar(this.ultimoPontoSeguro.x, this.ultimoPontoSeguro.y + 0.5);
            this.jogador.invulneravel = 0;
            this.ferirJogador(this.ultimoPontoSeguro.x, '💧 Caíste num buraco!');
        }

        // ---------- Luz do frasco ----------
        this.luz = Math.max(0, this.luz - config.luz.gasto * delta);

        if (this.luz <= 0) {

            this.tempoEscuro += delta;

            if (this.tempoEscuro > 3) {
                this.tempoEscuro = 0;
                this.ferirJogador(p.x, '🌑 Está muito escuro! Apanha pirilampos!');
            }

        } else {
            this.tempoEscuro = 0;
        }

        // ---------- Pirilampos ----------
        this.tempoProximoPirilampo -= delta;

        const ativos = this.pirilampos.filter((f) => !f.apanhado).length;

        if (this.tempoProximoPirilampo <= 0 && ativos < config.pirilampos.maximo) {
            this.criarPirilampo();
            this.tempoProximoPirilampo = config.pirilampos.intervalo;
        }

        for (const f of this.pirilampos) {

            f.atualizar(delta, alvo);

            if (!f.apanhado && f.aparecer > 0.5 && f.posicao.distanceTo(alvo) < 0.75) {

                f.apanhar();
                this.apanhados++;
                this.luz = Math.min(1, this.luz + config.luz.ganho);
                Som.apanhar();
            }
        }

        this.pirilampos = this.pirilampos.filter((f) => {
            if (f.terminou) f.destruir();
            return !f.terminou;
        });

        // ---------- Morcegos ----------
        this.verificarReforcos();

        for (const m of this.morcegos) {

            const estavaParado = m.estado === 'dormir' || m.estado === 'patrulha';

            m.atualizar(delta, alvo, this.luz);

            if (estavaParado && m.estado === 'acordar') {
                Som.guincho();
            }

            if (m.perigoso && m.posicao.distanceTo(alvo) < 0.6) {

                if (this.ferirJogador(m.posicao.x, '🦇 Um morcego apanhou-te!')) {
                    m.depoisDeMorder();
                }
            }
        }

        // ---------- Câmara e cenário ----------
        this.atualizarCamera(delta);
        this.atualizarEscuridao();

        if (!this.acabou) this.verificarSaida();
    }

    verificarSaida() {

        const { cabanaX, chaoY, tempoMinimo, pirilampos } = this.config;
        if (!this.portaAberta && this.tempo >= tempoMinimo && this.apanhados >= pirilampos.objetivo) {
            this.portaAberta = true;
            this.luzPorta.visible = true;
            this.eventos.mostrarMensagem('🏠 A cabana abriu! Entra pela porta.', 3);
        }

        const { x, y } = this.jogador.posicao;
        const naPorta = Math.abs(x - cabanaX) <= 0.4 && y >= chaoY && y <= chaoY + 1.24;
        const entrou = naPorta && !this.estavaNaPorta;
        this.estavaNaPorta = naPorta;

        if (this.portaAberta && entrou) {
            this.acabou = true;
            Som.vitoria();
            this.eventos.aoGanhar(this.resumo());
        }
    }

    ferirJogador(origemX, mensagem) {

        if (!this.jogador.levarDano(origemX)) {
            return false;
        }

        Som.dano();
        this.eventos.mostrarMensagem(mensagem, 1.8);

        if (this.jogador.vidas <= 0) {
            this.acabou = true;
            Som.derrota();
            this.eventos.aoPerder(this.resumo());
        }

        return true;
    }

    resumo() {

        return {
            nivel: this.config.numero,
            tempo: this.tempo,
            apanhados: this.apanhados,
            vidas: this.jogador.vidas
        };
    }

    atualizarCamera(delta) {

        const { esquerda, direita } = this.config.limites;
        const metade = (this.camera.right - this.camera.left) / 2;
        const p = this.jogador.posicao;

        let alvoX = p.x;

        if (direita - esquerda > metade * 2) {
            alvoX = THREE.MathUtils.clamp(alvoX, esquerda + metade, direita - metade);
        } else {
            alvoX = (esquerda + direita) / 2;
        }

        this.camera.position.x += (alvoX - this.camera.position.x) * Math.min(1, delta * 6);
        this.camera.position.y = 0;

        // Parallax: as camadas do fundo andam mais devagar
        for (const camada of this.camadas) {
            camada.objeto.position.x = (camada.xBase ?? 0) + this.camera.position.x * camada.fator;
        }
    }

    render(renderer) {
        renderer.render(this.cena, this.camera);
    }

    // ====================================
    // LIMPAR TUDO
    // ====================================

    destruir() {

        for (const m of this.morcegos) m.destruir();
        for (const f of this.pirilampos) f.destruir();

        this.jogador.objeto.geometry.dispose();
        this.jogador.objeto.material.dispose();
        Object.values(this.jogador.texturas).forEach((t) => t.dispose());

        for (const d of this.descartaveis) d.dispose();

        this.mundo.free();
    }
}
