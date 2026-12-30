// Writes tools/reference.mdx and es/tools/reference.mdx from the list below, and checks that list against the live
// server, so a tool that is added, renamed or removed is noticed. Usage:
//   node scripts/gen-tools.mjs                                                       writes both pages
//   MCP_URL=https://www.searchthetrend.com/api/mcp MCP_KEY=stt_... node scripts/gen-tools.mjs --check
//   node scripts/gen-tools.mjs --check --from-file path/to/captured-response.txt
// The pages say what each tool is for. Its parameters are not listed: the assistant gets them from the server when it
// connects, always up to date.
import { readFileSync, writeFileSync } from "node:fs";

const GROUPS = [
  {
    en: "Start here",
    es: "Para empezar",
    tools: [
      ["lookup", "Finds a brand, store, Facebook page or ad from what you paste: a name, a domain, a link or an id.", "Encuentra una marca, tienda, página de Facebook o anuncio con lo que pegues: un nombre, un dominio, un enlace o un id."],
      ["load_skill", "Loads a step-by-step recipe for a typical job, like spying on a competitor or finding a winning product.", "Carga una receta paso a paso para un trabajo típico, como espiar a un competidor o encontrar un producto ganador."],
      ["search", "Searches brands, products and ads at the same time.", "Busca marcas, productos y anuncios a la vez."],
      ["fetch", "Opens one result of that search.", "Abre un resultado de esa búsqueda."],
    ],
  },
  {
    en: "Products",
    es: "Productos",
    tools: [
      ["search_products", "Searches products by words, niche, country, language, active ads or days running, and sorts them by growth, ad spend or longevity.", "Busca productos por palabras, nicho, país, idioma, anuncios activos o días en marcha, y los ordena por crecimiento, inversión o longevidad."],
      ["get_product", "Opens one product: its figures, its countries, its weekly activity and its top ads.", "Abre un producto: sus cifras, sus países, su actividad por semanas y sus mejores anuncios."],
    ],
  },
  {
    en: "Ads",
    es: "Anuncios",
    tools: [
      ["search_ads", "Searches ads by words, store, format, country, niche, language, days running or variations.", "Busca anuncios por palabras, tienda, formato, país, nicho, idioma, días en marcha o variaciones."],
      ["get_ad", "Opens one or several ads: creative, copy, reach by country, position over time and, when available, hook, angle, offer and video transcript.", "Abre uno o varios anuncios: creativo, copy, alcance por país, posición a lo largo del tiempo y, cuando los hay, gancho, ángulo, oferta y transcripción del vídeo."],
      ["get_reference_set", "Shows your assistant the images of an ad, a product or a brand, to analyze them or use them as a reference.", "Enseña a tu asistente las imágenes de un anuncio, un producto o una marca, para analizarlas o usarlas de referencia."],
    ],
  },
  {
    en: "Brands and stores",
    es: "Marcas y tiendas",
    tools: [
      ["search_brands", "Searches stores by niche, country, technology, visits, active ads, products or Trustpilot score.", "Busca tiendas por nicho, país, tecnología, visitas, anuncios activos, productos o nota de Trustpilot."],
      ["get_brand", "Opens one store: its Facebook pages, active ads, technology, apps, pixels, ad spend, visits, estimated sales and similar brands.", "Abre una tienda: sus páginas de Facebook, anuncios activos, tecnología, apps, píxeles, inversión, visitas, ventas estimadas y marcas parecidas."],
      ["get_brand_creative_mix", "Sums up what a brand's ads say: the selling points it repeats, its angles, who it talks to, its offers and its hooks.", "Resume lo que dicen los anuncios de una marca: los argumentos que repite, sus ángulos, a quién habla, sus ofertas y sus ganchos."],
      ["get_history", "Shows how a brand, a product or an ad has changed over time.", "Enseña cómo ha cambiado una marca, un producto o un anuncio con el tiempo."],
    ],
  },
  {
    en: "Advertisers (Facebook pages)",
    es: "Anunciantes (páginas de Facebook)",
    tools: [
      ["search_advertisers", "Searches Facebook pages by name, country, niche or language, and sorts them by active ads or ads launched.", "Busca páginas de Facebook por nombre, país, nicho o idioma, y las ordena por anuncios activos o lanzados."],
      ["get_advertiser", "Opens one page: its activity by day and week, its countries and its top ads.", "Abre una página: su actividad por días y semanas, sus países y sus mejores anuncios."],
    ],
  },
  {
    en: "Your account",
    es: "Tu cuenta",
    tools: [
      ["my_saved", "Reads your boards and your saved products, ads, brands and advertisers.", "Lee tus tableros y tus productos, anuncios, marcas y anunciantes guardados."],
      ["save_to_board", "Saves products, ads, brands or advertisers to your lists or to a board, when you ask for it. It never removes anything.", "Guarda productos, anuncios, marcas o anunciantes en tus listas o en un tablero, cuando se lo pides. Nunca quita nada."],
    ],
  },
  {
    en: "Brand scans",
    es: "Escaneos de marca",
    tools: [
      ["request_brand_scan", "Scans the ads of a brand that is not in SearchTheTrend yet. Uses one of your weekly Radar uses.", "Escanea los anuncios de una marca que aún no está en SearchTheTrend. Gasta uno de tus usos semanales de Radar."],
      ["get_brand_scan_status", "Tells you how your scan is going.", "Te dice cómo va tu escaneo."],
    ],
  },
];

const LOCALES = [
  {
    lang: "en",
    out: "../tools/reference.mdx",
    title: "Tools reference",
    description: "Every tool your assistant can use and what it is for.",
    intro:
      "You don't need to learn these names: ask in your own words and your assistant picks the tools. Two of them do more than read: `save_to_board` saves to your boards and `request_brand_scan` uses one of your weekly Radar uses. See [Limits & plans](/limits).",
    headers: "| Tool | What it is for |",
  },
  {
    lang: "es",
    out: "../es/tools/reference.mdx",
    title: "Referencia de herramientas",
    description: "Cada herramienta que puede usar tu asistente y para qué sirve.",
    intro:
      "No hace falta que te aprendas estos nombres: pregunta con tus palabras y tu asistente elige las herramientas. Dos hacen algo más que leer: `save_to_board` guarda en tus tableros y `request_brand_scan` gasta uno de tus usos semanales de Radar. Consulta [Límites y planes](/es/limits).",
    headers: "| Herramienta | Para qué sirve |",
  },
];

// Tools that only some accounts have yet: not published until everybody has them.
const NOT_FOR_EVERYONE_YET = ["search_store_emails", "get_store_email"];

async function liveNames() {
  const fileFlag = process.argv.indexOf("--from-file");
  let raw;
  if (fileFlag !== -1) {
    raw = readFileSync(process.argv[fileFlag + 1], "utf8");
  } else {
    const res = await fetch(process.env.MCP_URL ?? "https://www.searchthetrend.com/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${process.env.MCP_KEY}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    raw = await res.text();
  }
  const dataLine = raw.split("\n").find((l) => l.startsWith("data: "));
  const parsed = JSON.parse(dataLine ? dataLine.slice(6) : raw);
  return parsed.result.tools.map((t) => t.name);
}

const listed = GROUPS.flatMap((g) => g.tools.map(([name]) => name));

if (process.argv.includes("--check")) {
  const live = await liveNames();
  const missing = live.filter((n) => !listed.includes(n) && !NOT_FOR_EVERYONE_YET.includes(n));
  const gone = listed.filter((n) => !live.includes(n));
  if (missing.length || gone.length) {
    console.error(`On the server but not here: ${missing.join(", ") || "none"}. Here but not on the server: ${gone.join(", ") || "none"}.`);
    process.exit(1);
  }
  console.log(`OK: the ${listed.length} tools match the server.`);
} else {
  for (const loc of LOCALES) {
    let mdx = `---\ntitle: "${loc.title}"\ndescription: "${loc.description}"\n---\n\n${loc.intro}\n`;
    for (const g of GROUPS) {
      const rows = g.tools.map(([name, en, es]) => `| \`${name}\` | ${loc.lang === "es" ? es : en} |`);
      mdx += `\n## ${g[loc.lang]}\n\n${loc.headers}\n|---|---|\n${rows.join("\n")}\n`;
    }
    writeFileSync(new URL(loc.out, import.meta.url), mdx);
  }
  console.log(`Both pages written: ${listed.length} tools.`);
}
