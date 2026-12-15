/**
 * Generates pre-rendered English SEO Landing Page (/en/index.html)
 * from /index.html so Googlebot indexes static English H1/H2/FAQ/JSON-LD
 * for global search queries while /index.html ranks for Portuguese queries.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const srcPath = path.resolve(__dirname, 'index.html');
const outDir = path.resolve(__dirname, 'en');
const outPath = path.resolve(outDir, 'index.html');

let html = fs.readFileSync(srcPath, 'utf8');

// Extract translations object safely
const transMatch = html.match(/const\s+translations\s*=\s*(\{[\s\S]*?\n\s{4}\});/);
if (!transMatch) {
  console.error('Could not find translations object in index.html');
  process.exit(1);
}

const sandbox = {};
vm.runInNewContext('translations = ' + transMatch[1], sandbox);
const en = sandbox.translations.en;

if (!en || !en.pageTitle) {
  console.error('English dictionary missing in translations');
  process.exit(1);
}

// 1. HTML root attributes
html = html.replace(
  '<html lang="pt-BR" data-page-lang="pt">',
  '<html lang="en" data-page-lang="en">'
);

// 2. Title, Description, Keywords, Canonical, OpenGraph, Twitter
const enKeywords = 'setlist maker app, band management app, offline chord chart app, stage autoscroll lyrics chords, transpose chords live, find musicians near me, band auditions classifieds, band gig schedule app, gig payout split calculator, worship team setlist app, PC chord editor QR sync, setlist band manager, bandlink';

html = html.replace(
  /<title id="pageTitle">[\s\S]*?<\/title>/,
  `<title id="pageTitle">${en.pageTitle}</title>`
);
html = html.replace(
  /<meta id="pageMetaDesc" name="description" content="[^"]*">/,
  `<meta id="pageMetaDesc" name="description" content="${en.pageMetaDesc}">`
);
html = html.replace(
  /<meta id="pageMetaKeywords" name="keywords" content="[^"]*">/,
  `<meta id="pageMetaKeywords" name="keywords" content="${enKeywords}">`
);
html = html.replace(
  '<link id="canonicalLink" rel="canonical" href="https://www.bandlink.pro/">',
  '<link id="canonicalLink" rel="canonical" href="https://www.bandlink.pro/en/">'
);
html = html.replace(
  '<meta id="ogUrl" property="og:url" content="https://www.bandlink.pro/">',
  '<meta id="ogUrl" property="og:url" content="https://www.bandlink.pro/en/">'
);
html = html.replace(
  '<meta id="ogLocale" property="og:locale" content="pt_BR">',
  '<meta id="ogLocale" property="og:locale" content="en_US">'
);
html = html.replace(
  /<meta id="ogTitle" property="og:title" content="[^"]*">/,
  `<meta id="ogTitle" property="og:title" content="${en.pageTitle}">`
);
html = html.replace(
  /<meta id="ogDesc" property="og:description" content="[^"]*">/,
  `<meta id="ogDesc" property="og:description" content="${en.pageMetaDesc}">`
);
html = html.replace(
  /<meta id="twTitle" name="twitter:title" content="[^"]*">/,
  `<meta id="twTitle" name="twitter:title" content="${en.pageTitle}">`
);
html = html.replace(
  /<meta id="twDesc" name="twitter:description" content="[^"]*">/,
  `<meta id="twDesc" name="twitter:description" content="${en.pageMetaDesc}">`
);

// 3. English Schema.org JSON-LD
const enJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.bandlink.pro/#organization",
      "name": "BandLink",
      "url": "https://www.bandlink.pro/en/",
      "logo": "https://www.bandlink.pro/assets/favicon.png",
      "sameAs": [
        "https://play.google.com/store/apps/details?id=com.allison.setlist"
      ]
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://www.bandlink.pro/en/#mobileapp",
      "name": "BandLink - Setlist Maker, Stage Chords & Musician Network",
      "alternateName": "Setlist Band Manager",
      "operatingSystem": "Android, Web",
      "applicationCategory": "MusicApplication",
      "inLanguage": ["en", "pt-BR", "pt-PT", "es"],
      "downloadUrl": "https://play.google.com/store/apps/details?id=com.allison.setlist",
      "installUrl": "https://play.google.com/store/apps/details?id=com.allison.setlist",
      "url": "https://www.bandlink.pro/en/",
      "description": "Free offline-first setlist maker, stage chord chart reader with hands-free autoscroll, gig schedule & payout split manager, PC web chord editor, and social network to find local musicians and bands.",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "featureList": [
        "Offline songbook, lyrics & chord charts with real-time key transposition",
        "Full-screen Stage Mode with smooth hands-free autoscroll",
        "Drag-and-drop setlist builder with 2-column Word (.doc) stage print export",
        "Band gig schedule, social media tour poster generator & member payout split",
        "Desktop Web Editor Pro with instant QR Code / PIN and cloud sync",
        "Musician social network, band audition board & gear classifieds"
      ]
    },
    {
      "@type": "FAQPage",
      "@id": "https://www.bandlink.pro/en/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": en.faqQ1,
          "acceptedAnswer": { "@type": "Answer", "text": en.faqA1 }
        },
        {
          "@type": "Question",
          "name": en.faqQ2,
          "acceptedAnswer": { "@type": "Answer", "text": en.faqA2 }
        },
        {
          "@type": "Question",
          "name": en.faqQ3,
          "acceptedAnswer": { "@type": "Answer", "text": en.faqA3 }
        },
        {
          "@type": "Question",
          "name": en.faqQ5,
          "acceptedAnswer": { "@type": "Answer", "text": en.faqA5 }
        }
      ]
    }
  ]
};

html = html.replace(
  /<script id="seoJsonLd" type="application\/ld\+json">[\s\S]*?<\/script>/,
  `<script id="seoJsonLd" type="application/ld+json">\n${JSON.stringify(enJsonLd, null, 2)}\n  </script>`
);

// 4. Pre-render all [data-i18n="KEY"] elements in static HTML body
let replacedCount = 0;
html = html.replace(
  /<([a-zA-Z0-9]+)\b([^>]*?\bdata-i18n="([A-Za-z0-9_]+)"[^>]*)>([\s\S]*?)<\/\1>/g,
  (full, tag, attrs, key, inner) => {
    if (en[key] !== undefined && !inner.includes('data-i18n=')) {
      replacedCount++;
      return `<${tag}${attrs}>${en[key]}</${tag}>`;
    }
    return full;
  }
);

// 5. Default active language button & JS initial state
html = html.replace(
  'class="lang-btn active" id="lang-pt"',
  'class="lang-btn" id="lang-pt"'
);
html = html.replace(
  'class="lang-btn" id="lang-en"',
  'class="lang-btn active" id="lang-en"'
);
html = html.replace("let currentLang = 'pt';", "let currentLang = 'en';");

// 6. Normalize relative asset and page paths so /en/index.html resolves from site root
html = html
  .replace(/(src|href)="assets\//g, '$1="/assets/')
  .replace(/url\(['"]?assets\//g, 'url(\'/assets/')
  .replace(/href="editor\.html"/g, 'href="/editor"')
  .replace(/href="privacy\.html"/g, 'href="/privacy"')
  .replace(/href="terms\.html"/g, 'href="/terms"')
  .replace(/href="admin\.html"/g, 'href="/admin"');

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Generated ${outPath} (${replacedCount} elements pre-rendered in English).`);
