/** Datos de contacto y de publicación. Es el único sitio donde cambiarlos. */
export const SITE = {
  phone: '+34 616 28 39 92',
  tel: '+34616283992',
  wa: '34616283992', // TODO: confirmar con Jorge que este número tiene WhatsApp
  mail: 'jorge@genera-energia.net',
  /** TODO: cambiar por el dominio definitivo al publicar */
  url: 'https://generaenergia-v-1.netlify.app',
  /** Demo privada. Pasa a true SOLO cuando el dueño de la agencia dé el visto bueno para publicar en el dominio. */
  indexable: false,
};
export const waLink = (text: string) => `https://wa.me/${SITE.wa}?text=${encodeURIComponent(text)}`;
