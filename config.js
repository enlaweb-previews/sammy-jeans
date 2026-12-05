/* Configuración de la demo SAMMY. Para mover el sitio (InfinityFree u otro dominio) cambie SITIO
   y vuelva a generar las páginas con:  python3 build_site.py https://su-dominio/ */
window.SAMMY_CONFIG = {
  NEGOCIO: 'SAMMY',
  SITIO: 'https://enlaweb-previews.github.io/sammy-jeans/',          // URL pública con / final
  API_URL: 'https://script.google.com/macros/s/AKfycbyxi4_TLg61Xrxkg308EMV4ddw9Nf3t6n-YDOd7x5qIyw-SsvUxHRKxDtrw-J82lbrT/exec',                                                       // URL /exec de Apps Script
  WHATSAPP: '573000000000',  // NÚMERO DE DEMOSTRACIÓN: reemplazar por el WhatsApp Business real de SAMMY (57 + 10 dígitos)
  WHATSAPP_DEMO: true,       // true = muestra un aviso de que el número es de prueba
  CIUDAD: 'Yopal, Casanare',
  DESCUENTO_CUMPLE: '10 %'
};
