import * as THREE from 'three';

// ========================================
// PIRILAMPO
// ----------------------------------------
// Flutua devagar, pisca e ilumina à sua
// volta. Quando o jogador lhe toca, voa
// para dentro do frasco.
// ========================================

export default class Pirilampo {

    constructor(cena, recursos, x, y) {

        this.cena = cena;
        this.base = new THREE.Vector2(x, y);
        this.posicao = new THREE.Vector2(x, y);

        this.tempo = Math.random() * 10;
        this.fase = Math.random() * Math.PI * 2;

        this.apanhado = false;
        this.tempoApanhado = 0;
        this.terminou = false;

        // Aparece aos poucos
        this.aparecer = 0;

        this.brilho = new THREE.Mesh(
            recursos.geometriaBrilho,
            new THREE.MeshBasicMaterial({
                map: recursos.texturaBrilho,
                transparent: true,
                depthWrite: false,
                depthTest: false,
                blending: THREE.AdditiveBlending
            })
        );

        this.brilho.renderOrder = 21;
        cena.add(this.brilho);
    }

    // Força da luz (0..1) usada pela escuridão
    get intensidade() {

        if (this.apanhado) {
            return Math.max(0, 1 - this.tempoApanhado * 3);
        }

        return this.aparecer * (0.75 + Math.sin(this.tempo * 3 + this.fase) * 0.25);
    }

    atualizar(delta, posicaoJogador) {

        this.tempo += delta;

        if (this.apanhado) {

            // Voar para o frasco e encolher
            this.tempoApanhado += delta;
            this.posicao.lerp(posicaoJogador, Math.min(1, delta * 10));

            if (this.tempoApanhado > 0.4) {
                this.terminou = true;
            }

        } else {

            this.aparecer = Math.min(1, this.aparecer + delta * 1.5);

            // Voo calmo e irregular
            this.posicao.set(
                this.base.x + Math.sin(this.tempo * 0.7 + this.fase) * 0.9
                    + Math.sin(this.tempo * 1.9) * 0.2,
                this.base.y + Math.sin(this.tempo * 1.3 + this.fase) * 0.45
            );
        }

        const tamanho = 0.25 + this.intensidade * 0.75;

        this.brilho.position.set(this.posicao.x, this.posicao.y, 6.5);
        this.brilho.scale.setScalar(tamanho);
        this.brilho.material.opacity = Math.min(1, 0.3 + this.intensidade);
    }

    apanhar() {
        this.apanhado = true;
    }

    destruir() {

        this.cena.remove(this.brilho);
        this.brilho.material.dispose();
    }
}
