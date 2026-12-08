// ========================================
// SONS
// ----------------------------------------
// Toca os ficheiros que estão em
// public/assets/sons/
// ========================================

const PASTA = import.meta.env.BASE_URL + 'assets/sons/';

const VOLUMES = {
    apanhar: 0.6,
    salto: 0.35,
    dano: 0.6,
    guincho: 0.4,
    vitoria: 0.7,
    derrota: 0.7
};

const sons = {};

for (const [nome, volume] of Object.entries(VOLUMES)) {

    const audio = new Audio(PASTA + nome + '.wav');
    audio.preload = 'auto';
    audio.volume = volume;
    sons[nome] = audio;
}

function tocar(nome) {

    // Uma cópia para o mesmo som poder tocar várias vezes ao mesmo tempo
    const copia = sons[nome].cloneNode();
    copia.volume = sons[nome].volume;

    // O browser pode bloquear o som antes do 1.º clique: ignorar
    copia.play().catch(() => {});
}

export const Som = {

    // Mantido para os botões dos menus (o 1.º clique desbloqueia o som)
    ativar() {},

    apanhar: () => tocar('apanhar'),
    salto: () => tocar('salto'),
    dano: () => tocar('dano'),
    guincho: () => tocar('guincho'),
    vitoria: () => tocar('vitoria'),
    derrota: () => tocar('derrota')
};
