# Noite dos Pirilampos

Jogo 2D feito com **Three.js** + **Rapier** + **Vite**.
Foge dos morcegos e apanha pirilampos para manter o frasco aceso.

## Como abrir

```bash
npm install
npm run dev
```

Depois abrir o endereço que aparece no terminal (normalmente `http://localhost:5173/`).

## Regras

- A cabana fica no lado direito de cada cenário e abre quando cumpres os dois requisitos do nível.
  - **Floresta** — sobrevive pelo menos **60 s** e apanha **10 pirilampos**.
  - **Caverna** — sobrevive pelo menos **75 s** e apanha **13 pirilampos**.
- Quando a porta se iluminar, atravessa-a. A cabana da floresta leva ao nível seguinte e a da caverna termina o jogo.
- A luz do frasco vai-se apagando; cada pirilampo recarrega-a. Sem luz perdes vidas.
- Os morcegos são atraídos pela luz: com o frasco cheio veem-te de mais longe.
  São mais lentos do que tu e, depois de te morderem, afastam-se uns segundos.
- Nível 1: 2 morcegos a voar + 1 que chega aos 30 s.
- Nível 2: 2 morcegos pendurados no teto (acordam quando passas por baixo),
  1 a voar, 1 que chega aos 40 s e buracos no chão.

## Controlos

| Tecla | Ação |
|---|---|
| A / D ou setas | Andar |
| W / Espaço / ↑ | Saltar (salto duplo) |
| P / Esc | Pausa |

## Ficheiros (`pirilampos/src/`)

- `main.js` – menus, HUD e ciclo principal
- `niveis.js` – configuração dos 2 níveis
- `Nivel.js` – constrói o nível, escuridão, regras de vitória/derrota
- `Jogador.js`, `Morcego.js`, `Pirilampo.js` – personagens
- `Texturas.js` – carrega as imagens de `public/assets/imagens/`
- `Som.js` – toca os sons de `public/assets/sons/`
- `Teclado.js` – teclas

## Assets (`public/assets/`)

Todas as imagens e sons foram feitos de raiz para este jogo (originais).

| Pasta | Ficheiros |
|---|---|
| `imagens/jogador/` | `parado`, `correr0`–`correr3`, `saltar` |
| `imagens/morcego/` | `floresta_asas0`–`2`, `floresta_pendurado`, `caverna_asas0`–`2`, `caverna_pendurado` |
| `imagens/efeitos/` | `pirilampo`, `olhos_morcego` |
| `imagens/cenario/` | `lua`, `arvore_longe`, `arvore_perto`, `rocha_longe`, `rocha_perto`, `estalactite`, `chao_floresta`, `plataforma_floresta`, `chao_caverna`, `plataforma_caverna`, `cabana` |
| `sons/` | `apanhar`, `salto`, `dano`, `guincho`, `vitoria`, `derrota` (WAV) |

Para mudar o aspeto do jogo basta substituir um destes ficheiros por outro
com o mesmo nome. Os ficheiros que cada nível usa estão no `tema` de
`src/niveis.js`.

A cabana foi adaptada da ilustração do projeto anterior *O Bosque dos Pirilampos*.
