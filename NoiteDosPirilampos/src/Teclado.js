// ========================================
// TECLADO
// ----------------------------------------
// Guarda as teclas carregadas. O salto é um
// "pedido" que o jogador consome uma vez.
// ========================================

export default class Teclado {

    constructor() {

        this.esquerda = false;
        this.direita = false;
        this.pedidoSalto = false;
        this.saltoPremido = false;

        // Funções chamadas ao carregar em P / Esc
        this.aoPausar = null;

        this.aoCarregar = (evento) => this.mudar(evento, true);
        this.aoLargar = (evento) => this.mudar(evento, false);

        window.addEventListener('keydown', this.aoCarregar);
        window.addEventListener('keyup', this.aoLargar);

        // Ao mudar de janela, largar todas as teclas
        window.addEventListener('blur', () => this.limpar());
    }

    mudar(evento, carregada) {

        switch (evento.code) {

            case 'ArrowLeft':
            case 'KeyA':
                this.esquerda = carregada;
                break;

            case 'ArrowRight':
            case 'KeyD':
                this.direita = carregada;
                break;

            case 'ArrowUp':
            case 'KeyW':
            case 'Space':
                if (carregada && !evento.repeat) {
                    this.pedidoSalto = true;
                }
                this.saltoPremido = carregada;
                evento.preventDefault();
                break;

            case 'KeyP':
            case 'Escape':
                if (carregada && !evento.repeat && this.aoPausar) {
                    this.aoPausar();
                }
                break;
        }
    }

    limpar() {

        this.esquerda = false;
        this.direita = false;
        this.pedidoSalto = false;
        this.saltoPremido = false;
    }
}
