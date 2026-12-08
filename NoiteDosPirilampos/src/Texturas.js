import * as THREE from 'three';

// ========================================
// TEXTURAS
// ----------------------------------------
// Carrega as imagens que estão em
// public/assets/imagens/
// ========================================

const carregador = new THREE.TextureLoader();
const PASTA = import.meta.env.BASE_URL + 'assets/imagens/';

export function carregarTextura(caminho) {

    const textura = carregador.load(
        PASTA + caminho,
        undefined,
        undefined,
        () => console.error('Erro ao carregar imagem:', PASTA + caminho)
    );

    textura.colorSpace = THREE.SRGBColorSpace;

    return textura;
}

// Jogador: parado, correr0..3, saltar
export function texturasJogador() {

    const poses = ['parado', 'correr0', 'correr1', 'correr2', 'correr3', 'saltar'];
    const texturas = {};

    for (const pose of poses) {
        texturas[pose] = carregarTextura(`jogador/${pose}.png`);
    }

    return texturas;
}

// Morcego a voar (3 posições das asas). tipo: 'floresta' ou 'caverna'
export function texturasMorcego(tipo) {

    return [0, 1, 2].map((i) => carregarTextura(`morcego/${tipo}_asas${i}.png`));
}

// Morcego pendurado no teto
export function texturaMorcegoPendurado(tipo) {
    return carregarTextura(`morcego/${tipo}_pendurado.png`);
}

export function texturaPirilampo() {
    return carregarTextura('efeitos/pirilampo.png');
}

export function texturaOlhos() {
    return carregarTextura('efeitos/olhos_morcego.png');
}

// Imagens do cenário (lua, árvores, rochas, estalactite...)
export function texturaCenario(nome) {
    return carregarTextura(`cenario/${nome}.png`);
}

// Chão e plataformas: a imagem repete-se na horizontal
export function texturaChao(nome, repeticoes) {

    const textura = carregarTextura(`cenario/${nome}.png`);
    textura.wrapS = THREE.RepeatWrapping;
    textura.repeat.set(repeticoes, 1);

    return textura;
}
