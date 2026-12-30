/* Háttérszál: a feladványkészítés közben a felület nem akad meg. */
importScripts('engine.js');
onmessage = e => postMessage(Sudoku.generate(e.data.level, e.data.seed ? Sudoku.rng(e.data.seed) : undefined));
