/** Lo que el visitante ya ha elegido en otra página («Quiero placas en mi empresa»): la frase de Contacto empieza así. */
type Pedido = { type?: number; opt?: boolean[] };
let guardado: Pedido = {};
export const pide = (p: Pedido) => { guardado = p; };
export const pedido = () => guardado;
export const olvida = () => { guardado = {}; };
