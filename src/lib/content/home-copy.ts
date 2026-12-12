const agencyWebsite = "https://www.megatravel.pe";
const cafe = "https://cafe.megatravel.pe/";

export const homeCopy = {
  skip: "Ir al catálogo",
  utility: ["Conectamos a tus pasajeros con el mundo", "Exclusivo para agencias de viajes"],
  nav: { catalog: "Catálogo de bloqueos", cafe: "Café Megatravel", team: "Equipo comercial" },
  newTab: ", abre otra pestaña",
  cafe,
  hero: {
    eyebrow: "MEJORES OPORTUNIDADES", title: "Programas con Bloqueos de", brand: "Mega Travel",
    benefits: [
      ["ready", "Respuesta rápida y viajes organizados"],
      ["earnings", "Más ganancias con ventas High Ticket"],
      ["media", "Material audiovisual gratis para tus ventas"],
      ["training", "Capacitaciones para vender mucho más"],
      ["trip", "Oportunidades de Fam Trips gratuitos"],
    ],
    benefitsLabel: "Beneficios para tu agencia",
    hint: "Desliza para ver más", pause: "Pausar", resume: "Reanudar",
    pauseLabel: "Pausar movimiento de beneficios", resumeLabel: "Reanudar movimiento de beneficios",
  },
  search: {
    label: "Buscar por programa, destino o código MTPE",
    placeholder: "¿A dónde quieren viajar? Busca un destino, programa o MTPE",
    submit: "Buscar viajes",
  },
  catalog: {
    eyebrow: "INSPIRA, COTIZA Y RESERVA", title: "Tu próximo destino de venta",
    description: "Una salida, una oportunidad. Encuentra la ideal para tu cliente.",
    counter: (total: number) => `${total} ${total === 1 ? "programa" : "programas"} para descubrir`,
    allTab: "Todas las salidas",
    empty: { title: "No encontramos programas", description: "Prueba otro destino, ajusta las fechas o limpia los filtros.", action: "Limpiar filtros" },
    rateNote: "Tarifas sujetas a disponibilidad y condiciones de cada programa. Confirma el precio vigente con un asesor antes de reservar.",
  },
  blog: {
    eyebrow: "MEGA BLOG", title: "Ideas que inspiran mejores viajes",
    description: "Conoce las novedades, destinos y oportunidades que Mega Travel tiene para tus pasajeros.",
    href: `${agencyWebsite}/es/blog`, allArticles: "Ver todos los artículos", fallbackCategory: "Mega Blog",
    previous: "Ver artículos anteriores", next: "Ver artículos siguientes",
    track: "Artículos de Mega Blog. Usa las flechas izquierda y derecha para navegar.",
    read: "Leer artículo", newTab: ", abre otra pestaña",
    readAria: (title: string, newTab: boolean) => `${title}${newTab ? ", abre el artículo en otra pestaña" : ""}`,
    status: (first: number, last: number, total: number) => `${first === last ? `Artículo ${first}` : `Artículos ${first}–${last}`} de ${total}`,
  },
  help: {
    eyebrow: "ESTAMOS CERCA DE TU AGENCIA", title: "El siguiente gran viaje, lo planeamos juntos.",
    description: "Nuestro equipo comercial te acompaña en cada venta.", action: "Contactar al equipo",
  },
  whatsapp: {
    question: "¿Tienes consultas?", action: "Escríbenos", message: "Hola, quiero contactar con un asesor de Megatravel.",
  },
  footer: {
    socialLabel: "Redes sociales de Mega Travel Perú",
    tagline: "El mundo en tus manos. Operadora mayorista de viajes en el Perú con el respaldo internacional de Mega Travel Group desde 1999.",
    social: [
      ["facebook", "Facebook", "https://www.facebook.com/megatravelperuoficial"],
      ["instagram", "Instagram", "https://www.instagram.com/megatravelperu"],
      ["tiktok", "TikTok", "https://www.tiktok.com/@megatravelperu"],
      ["youtube", "YouTube", "https://www.youtube.com/channel/UCKhaRna0XN8vqUHjynYOSSA"],
      ["linkedin", "LinkedIn", "https://www.linkedin.com/company/mega-travel-per%C3%BA/posts/?feedView=all&viewAsMember=true"],
    ],
    groups: [
      { title: "Mega Travel Perú", label: "Enlaces de la empresa", links: [
        ["Portal principal", `${agencyWebsite}/es/`],
        ["Quiénes somos", `${agencyWebsite}/es/landing/21393/quienes-somos`],
        ["Beneficios Mega", `${agencyWebsite}/es/landing/21360/beneficios-mega`],
        ["Café Mega Travel", cafe], ["MegaBlog", `${agencyWebsite}/es/blog`],
        ["Capacitaciones Meganet", "https://calendly.com/meganet-megatravel/capacitacion-mega-travel"],
      ] },
      { title: "Nuestros destinos", label: "Destinos destacados", links: [
        ["Europa", `${agencyWebsite}/es/5413/europa/moreideas`],
        ["Medio Oriente", `${agencyWebsite}/es/4868/oriente-medio/moreideas`],
        ["Asia", `${agencyWebsite}/es/84/asia/moreideas`],
        ["Sudamérica", `${agencyWebsite}/es/4867/sur-america/moreideas`],
        ["Caribe y Centroamérica", `${agencyWebsite}/es/26/caribe/moreideas`],
        ["Cruceros", `${agencyWebsite}/es/161/crucero/moreideas`],
      ] },
    ],
    contact: "Contacto comercial", address: "Av. Alfredo Benavides 768, Miraflores, Lima, Perú",
    phone: ["+51 (01) 480 0033", "tel:+5114800033"], whatsapp: "+51 973 473 808",
    email: ["reservasweb@megatravel.pe", "mailto:reservasweb@megatravel.pe"],
    website: ["www.megatravel.pe", `${agencyWebsite}/es/`],
    copyright: (year: number) => `© ${year} Megatravel Operadora del Perú S.A. Todos los derechos reservados.`,
    legal: [["Política de privacidad", `${agencyWebsite}/privacyPolicyPage.xhtml`], ["Acceso al equipo", "/admin/login"]],
  },
} as const;
