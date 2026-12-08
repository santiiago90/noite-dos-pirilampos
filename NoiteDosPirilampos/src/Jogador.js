import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';

import { texturasJogador } from './Texturas.js';

// ========================================
// JOGADOR
// ----------------------------------------
// Corre, salta (tem salto duplo) e foge dos
// morcegos. A física é feita pelo Rapier.
// ========================================

const METADE_LARGURA = 0.32;
const METADE_ALTURA = 0.5;

export default class Jogador {

    constructor(cena, mundo, x, y) {

        this.cena = cena;
        this.mundo = mundo;

        this.velocidade = 6;
        this.forcaSalto = 10.5;
        this.forcaSaltoDuplo = 9;

        this.vidas = 3;
        this.vidasMaximas = 3;

        this.saltosDisponiveis = 2;
        this.tempoForaDoChao = 0;      // "coyote time"
        this.invulneravel = 0;         // segundos sem levar dano
        this.semControlo = 0;          // depois de levar com um morcego
        this.tempoAnimacao = 0;
        this.direcao = 1;

        // ====================================
        // VISUAL
        // ====================================

        this.texturas = texturasJogador();

        this.objeto = new THREE.Mesh(
            new THREE.PlaneGeometry(1.35, 1.35),
            new THREE.MeshBasicMaterial({
                map: this.texturas.parado,
                transparent: true,
                depthWrite: false
            })
        );

        this.objeto.position.set(x, y, 1);
        cena.add(this.objeto);

        // ====================================
        // FÍSICA
        // ====================================

        this.corpo = mundo.createRigidBody(
            RAPIER.RigidBodyDesc.dynamic()
                .setTranslation(x, y)
                .lockRotations()
                .setCcdEnabled(true)
        );

        this.colisor = mundo.createCollider(
            RAPIER.ColliderDesc.cuboid(METADE_LARGURA, METADE_ALTURA)
                .setFriction(0)
                .setRestitution(0),
            this.corpo
        );
    }

    get posicao() {
        return this.corpo.translation();
    }

    // ====================================
    // ESTÁ NO CHÃO?
    // ====================================

    estaNoChao() {

        const p = this.corpo.translation();

        // Dois raios (pés esquerdo e direito)
        for (const dx of [-METADE_LARGURA * 0.9, METADE_LARGURA * 0.9]) {

            const raio = new RAPIER.Ray(
                { x: p.x + dx, y: p.y - METADE_ALTURA - 0.02 },
                { x: 0, y: -1 }
            );

            const colisao = this.mundo.castRay(
                raio, 0.1, true, undefined, undefined, this.colisor
            );

            if (colisao && this.corpo.linvel().y <= 0.3) {
                return true;
            }
        }

        return false;
    }

    // ====================================
    // MOVIMENTO (antes de cada passo da física)
    // ====================================

    atualizarFisica(delta, teclado) {

        const noChao = this.estaNoChao();

        if (noChao) {
            this.tempoForaDoChao = 0;
            this.saltosDisponiveis = 2;
        } else {
            this.tempoForaDoChao += delta;

            // Saiu de uma plataforma sem saltar: perde o 1.º salto
            if (this.tempoForaDoChao > 0.12 && this.saltosDisponiveis === 2) {
                this.saltosDisponiveis = 1;
            }
        }

        const velocidade = this.corpo.linvel();
        let vx = velocidade.x;
        let vy = velocidade.y;

        if (this.semControlo > 0) {

            this.semControlo -= delta;

        } else {

            let direcao = 0;
            if (teclado.esquerda) direcao -= 1;
            if (teclado.direita) direcao += 1;

            // Aceleração suave
            const alvo = direcao * this.velocidade;
            vx += (alvo - vx) * Math.min(1, delta * 18);

            if (teclado.pedidoSalto && this.saltosDisponiveis > 0) {

                vy = this.saltosDisponiveis === 2
                    ? this.forcaSalto
                    : this.forcaSaltoDuplo;

                this.saltosDisponiveis--;
                this.tempoForaDoChao = 1;
                this.acabouDeSaltar = true;
            }

            // Largar o salto cedo = salto mais baixo
            if (!teclado.saltoPremido && vy > 3) {
                vy -= 40 * delta;
            }
        }

        teclado.pedidoSalto = false;

        // Limitar a velocidade de queda
        vy = Math.max(vy, -16);

        this.corpo.setLinvel({ x: vx, y: vy }, true);
    }

    // ====================================
    // VISUAL (uma vez por frame)
    // ====================================

    atualizarVisual(delta) {

        const p = this.corpo.translation();
        const v = this.corpo.linvel();

        this.objeto.position.set(p.x, p.y + 0.12, 1);

        if (v.x > 0.3) this.direcao = 1;
        if (v.x < -0.3) this.direcao = -1;

        this.objeto.scale.x = this.direcao;

        // Escolher a imagem
        this.tempoAnimacao += delta;

        let imagem = 'parado';

        if (!this.estaNoChao()) {
            imagem = 'saltar';
        } else if (Math.abs(v.x) > 0.5) {
            const frame = Math.floor(this.tempoAnimacao * 11) % 4;
            imagem = 'correr' + frame;
        }

        this.objeto.material.map = this.texturas[imagem];

        // Piscar enquanto está invulnerável
        if (this.invulneravel > 0) {
            this.invulneravel -= delta;
            this.objeto.visible = Math.floor(this.invulneravel * 12) % 2 === 0;
        } else {
            this.objeto.visible = true;
        }
    }

    // ====================================
    // DANO
    // ====================================

    levarDano(origemX) {

        if (this.invulneravel > 0 || this.vidas <= 0) {
            return false;
        }

        this.vidas--;
        this.invulneravel = 2;
        this.semControlo = 0.25;

        // Empurrão para longe do morcego
        const lado = this.posicao.x >= origemX ? 1 : -1;
        this.corpo.setLinvel({ x: lado * 7, y: 6 }, true);

        return true;
    }

    // Voltar a um ponto seguro (ex.: caiu para fora do mapa)
    teleportar(x, y) {

        this.corpo.setTranslation({ x, y }, true);
        this.corpo.setLinvel({ x: 0, y: 0 }, true);
    }
}
