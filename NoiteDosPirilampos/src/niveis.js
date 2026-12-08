// ========================================
// CONFIGURAÇÃO DOS NÍVEIS
// ----------------------------------------
// A saída abre quando o tempo mínimo e o objetivo de recolha são atingidos.
// ========================================

// Pontos onde podem aparecer pirilampos [x, y]
function pontosNoChao(de, ate, passo, y) {

    const pontos = [];

    for (let x = de; x <= ate; x += passo) {
        pontos.push([x, y]);
    }

    return pontos;
}

export const NIVEIS = [

    // ====================================
    // NÍVEL 1 - FLORESTA
    // ====================================
    {
        numero: 1,
        nome: 'A Floresta',
        descricao: 'Os morcegos patrulham entre as árvores. Mantém o frasco aceso!',

        tempoMinimo: 60,
        inicio: [-18, -3],

        limites: { esquerda: -22, direita: 22 },
        chaoY: -4,

        // Chão inteiro [x inicial, x final]
        chao: [[-22, 22]],
        cabanaX: 19,

        // [x, y do topo, largura]
        plataformas: [
            [-15, -2.2, 3],
            [-10, -0.6, 2.6],
            [-5, -2, 3],
            [-1, 0.2, 2.6],
            [4, -1.8, 3],
            [8, 0, 2.4],
            [13, -1.6, 3],
            [17, 0.4, 2.6],
            [-6, 1.8, 2.2],
            [11, 2.2, 2.2]
        ],

        pirilampos: {
            objetivo: 10,
            iniciais: 3,
            maximo: 4,
            intervalo: 3.2,
            pontos: [
                ...pontosNoChao(-20, 20, 4, -3.1),
                [-15, -1.3], [-10, 0.3], [-5, -1.1], [-1, 1.1],
                [4, -0.9], [8, 0.9], [13, -0.7], [17, 1.3],
                [-6, 2.7], [11, 3.1]
            ]
        },

        // A luz gasta-se toda em ~26 s; cada pirilampo dá 30 %
        luz: { gasto: 1 / 26, ganho: 0.3 },

        // Mais lentos que o jogador (6) e desistem depressa
        morcego: { rapidez: 2.8, visao: 3.2, tempoPerseguicao: 2.5 },

        morcegos: [
            { x: -4, y: 2.8 },
            { x: 12, y: 3 }
        ],

        // Só chega mais 1 morcego a meio do nível
        reforcos: [
            { tempo: 30, quantidade: 1, mensagem: '🦇 Chegou mais um morcego!' }
        ],

        tema: {
            ceu: 0x0b1433,
            estrelas: true,
            lua: true,
            // Imagens em public/assets/imagens/
            fundo: ['arvore_longe', 'arvore_perto'],
            chao: 'chao_floresta',
            plataforma: 'plataforma_floresta',
            morcego: 'floresta',
            corEscuridao: 0x02040c,
            escuridao: 0.88
        }
    },

    // ====================================
    // NÍVEL 2 - CAVERNA
    // ====================================
    {
        numero: 2,
        nome: 'A Caverna',
        descricao: 'Há morcegos pendurados no teto e buracos no chão. Cuidado!',

        tempoMinimo: 75,
        inicio: [-23, -3],

        limites: { esquerda: -26, direita: 26 },
        chaoY: -4,
        tetoY: 4.6,
        cabanaX: 24,

        // Chão com buracos (salta por cima deles!)
        chao: [
            [-26, -14],
            [-11.8, -3],
            [-0.8, 7],
            [9.4, 17],
            [19.2, 26]
        ],

        plataformas: [
            [-19, -2, 3],
            [-13, -1.4, 2.2],
            [-8, 0, 2.6],
            [-2, -1.4, 2.2],
            [3, 0.6, 2.6],
            [8.2, -1.2, 2.2],
            [13, 0.4, 2.6],
            [18, -1.4, 2.2],
            [22.5, 0.6, 2.6],
            [-15, 1.6, 2.2],
            [0, 2.4, 2],
            [17, 2.4, 2]
        ],

        pirilampos: {
            objetivo: 13,
            iniciais: 3,
            maximo: 4,
            intervalo: 3,
            pontos: [
                [-24, -3.1], [-20, -3.1], [-16, -3.1], [-9, -3.1], [-5, -3.1],
                [2, -3.1], [5, -3.1], [12, -3.1], [15, -3.1], [21, -3.1], [25, -3.1],
                [-19, -1.1], [-13, -0.5], [-8, 0.9], [-2, -0.5], [3, 1.5],
                [8.2, -0.3], [13, 1.3], [18, -0.5], [22.5, 1.5],
                [-15, 2.5], [0, 3.3], [17, 3.3],
                // Por cima dos buracos (arriscado!)
                [-13, -2.4], [-2, -2.4], [8.2, -2.4], [18.1, -2.4]
            ]
        },

        // Aqui a luz gasta-se mais depressa (~20 s)
        luz: { gasto: 1 / 20, ganho: 0.28 },

        morcego: { rapidez: 3.2, visao: 3.6, tempoPerseguicao: 3 },

        morcegos: [
            { x: -12, y: 4.05, tipo: 'pendurado' },
            { x: 12, y: 4.05, tipo: 'pendurado' },
            { x: 2, y: 2.4 }
        ],

        reforcos: [
            { tempo: 40, quantidade: 1, mensagem: '🦇 A colónia acordou!' }
        ],

        tema: {
            ceu: 0x0d0a16,
            estrelas: false,
            lua: false,
            teto: true,
            corRocha: 0x1b1526,

            // Imagens em public/assets/imagens/
            fundo: ['rocha_longe', 'rocha_perto'],
            chao: 'chao_caverna',
            plataforma: 'plataforma_caverna',
            morcego: 'caverna',
            corEscuridao: 0x020106,
            escuridao: 0.93
        }
    }
];
