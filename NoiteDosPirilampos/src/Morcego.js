import * as THREE from 'three';

// ========================================
// MORCEGO
// ----------------------------------------
// Estados:
//   'patrulha'  -> voa à volta da sua casa
//   'dormir'    -> pendurado no teto (Nível 2)
//   'acordar'   -> abana-se antes de atacar
//   'perseguir' -> voa atrás do jogador
//   'cansado'   -> desiste e volta para casa
//
// Os morcegos são atraídos pela luz: quanto
// mais luz o jogador tem, de mais longe o
// veem.
// ========================================

export default class Morcego {

    constructor(cena, recursos, opcoes) {

        this.cena = cena;
        this.recursos = recursos;

        this.casa = new THREE.Vector2(opcoes.x, opcoes.y);
        this.posicao = new THREE.Vector2(opcoes.x, opcoes.y);
        this.velocidadeAtual = new THREE.Vector2();

        this.pendurado = opcoes.tipo === 'pendurado';
        this.estado = this.pendurado ? 'dormir' : 'patrulha';

        this.rapidez = opcoes.rapidez ?? 3.6;
        this.visao = opcoes.visao ?? 4;
        this.tempoPerseguicao = opcoes.tempoPerseguicao ?? 3.5;
        this.amplitude = opcoes.amplitude ?? 1.6;

        this.tempo = Math.random() * 10;
        this.tempoEstado = 10;   // pode acordar logo no início

        // ====================================
        // VISUAL
        // ====================================

        this.grupo = new THREE.Group();
        this.grupo.position.set(this.posicao.x, this.posicao.y, 2);
        cena.add(this.grupo);

        this.corpo = new THREE.Mesh(
            recursos.geometriaMorcego,
            new THREE.MeshBasicMaterial({
                map: this.pendurado ? recursos.texturaPendurado : recursos.texturasAsas[0],
                transparent: true,
                depthWrite: false
            })
        );

        if (this.pendurado) {
            this.corpo.scale.set(0.45, 1.05, 1);
        }

        this.grupo.add(this.corpo);

        // Olhos vermelhos: desenhados por cima da
        // escuridão, para se verem os morcegos a chegar
        this.olhos = new THREE.Mesh(
            recursos.geometriaOlhos,
            recursos.materialOlhos
        );

        this.olhos.renderOrder = 20;
        cena.add(this.olhos);
    }

    // ====================================
    // ATUALIZAR
    // ====================================

    atualizar(delta, alvo, luz) {

        this.tempo += delta;
        this.tempoEstado += delta;

        const distancia = this.posicao.distanceTo(alvo);
        const alcance = this.visao * (0.55 + luz * 0.75);

        switch (this.estado) {

            case 'dormir':

                this.posicao.copy(this.casa);

                // Acorda quando o jogador passa por baixo
                // (depois de voltar ao teto, descansa 3 s)
                if (
                    this.tempoEstado > 3 &&
                    Math.abs(alvo.x - this.casa.x) < alcance * 0.7 &&
                    alvo.y < this.casa.y
                ) {
                    this.mudarEstado('acordar');
                }
                break;

            case 'acordar':

                this.posicao.set(
                    this.casa.x + Math.sin(this.tempo * 50) * 0.06,
                    this.casa.y
                );

                if (this.tempoEstado > 0.45) {
                    this.mudarEstado('perseguir');
                    this.velocidadeAtual.set(0, -2);
                }
                break;

            case 'patrulha': {

                // Voo em "oito" à volta de casa
                const destino = new THREE.Vector2(
                    this.casa.x + Math.sin(this.tempo * 0.9) * this.amplitude,
                    this.casa.y + Math.sin(this.tempo * 1.8) * 0.5
                );

                this.voarPara(destino, 2.2, delta, 3);

                if (distancia < alcance) {
                    this.mudarEstado('perseguir');
                }
                break;
            }

            case 'perseguir': {

                // Aponta para o jogador com um pequeno zigue-zague
                const destino = alvo.clone();
                destino.y += 0.2 + Math.sin(this.tempo * 6) * 0.35;

                this.voarPara(destino, this.rapidez, delta, 2.6);

                // Desiste se ficou muito longe ou cansou-se
                if (this.tempoEstado > this.tempoPerseguicao || distancia > alcance * 2.4) {
                    this.mudarEstado('cansado');
                }
                break;
            }

            case 'cansado': {

                this.voarPara(this.casa, 2.4, delta, 3);

                const chegou = this.posicao.distanceTo(this.casa) < 0.2;

                if (this.pendurado && chegou) {
                    this.mudarEstado('dormir');
                    this.velocidadeAtual.set(0, 0);
                } else if (!this.pendurado && this.tempoEstado > 3.5) {
                    this.mudarEstado('patrulha');
                }
                break;
            }
        }

        this.atualizarVisual();
    }

    voarPara(destino, rapidez, delta, curva) {

        const desejada = destino.clone().sub(this.posicao);

        if (desejada.length() > 0.001) {
            desejada.setLength(Math.min(rapidez, desejada.length() * 3));
        }

        // Virar aos poucos (dá para fugir com um salto)
        this.velocidadeAtual.lerp(desejada, Math.min(1, delta * curva));
        this.posicao.addScaledVector(this.velocidadeAtual, delta);
    }

    mudarEstado(estado) {

        this.estado = estado;
        this.tempoEstado = 0;
    }

    // Depois de morder o jogador, vai-se embora
    depoisDeMorder() {

        this.mudarEstado('cansado');
        this.velocidadeAtual.multiplyScalar(-1);
    }

    get perigoso() {
        return this.estado !== 'dormir' && this.estado !== 'acordar';
    }

    // ====================================
    // VISUAL
    // ====================================

    atualizarVisual() {

        this.grupo.position.set(this.posicao.x, this.posicao.y, 2);

        const aDormir = this.estado === 'dormir' || this.estado === 'acordar';

        if (this.pendurado && aDormir) {

            this.corpo.material.map = this.recursos.texturaPendurado;
            this.corpo.scale.set(0.45, 1.05, 1);
            this.olhos.position.set(this.posicao.x, this.posicao.y - 0.32, 6);
            this.olhos.scale.set(0.6, this.estado === 'dormir' ? 0.15 : 1, 1);

        } else {

            // Bater as asas (mais depressa a perseguir)
            const rapidezAsas = this.estado === 'perseguir' ? 16 : 10;
            const frame = Math.floor(this.tempo * rapidezAsas) % 4;
            const indice = [0, 1, 2, 1][frame];

            this.corpo.material.map = this.recursos.texturasAsas[indice];
            this.corpo.scale.set(this.velocidadeAtual.x < 0 ? -1 : 1, 1, 1);

            this.olhos.position.set(this.posicao.x, this.posicao.y + 0.03, 6);
            this.olhos.scale.set(1, 1, 1);
        }
    }

    destruir() {

        this.cena.remove(this.grupo);
        this.cena.remove(this.olhos);
        this.corpo.material.dispose();
    }
}
