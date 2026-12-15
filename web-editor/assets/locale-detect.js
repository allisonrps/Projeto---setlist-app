/**
 * BandLink Smart Locale & Lusophone Country Detector
 * - Portuguese ('pt') automatically for Brazil, Portugal, Angola, Mozambique,
 *   Cape Verde, Guinea-Bissau, Sao Tome & Principe, Timor-Leste, Equatorial Guinea, Macau,
 *   or any browser configured in Portuguese (pt-*).
 * - English ('en') automatically for all other countries & languages.
 * - Preserves search engine crawler indexing (Googlebot/Bingbot) per URL language.
 * - Remembers explicit manual user selection across all BandLink Web pages.
 */
(function () {
  var MANUAL_KEY = 'bandlink_lang_manual';
  var GEO_CACHE_KEY = 'bandlink_geo_country';

  // Official Portuguese-speaking countries/territories (CPLP + Macau)
  var LUSOPHONE_COUNTRIES = {
    BR: true, // Brasil
    PT: true, // Portugal
    AO: true, // Angola
    MZ: true, // Moçambique
    CV: true, // Cabo Verde
    GW: true, // Guiné-Bissau
    ST: true, // São Tomé e Príncipe
    TL: true, // Timor-Leste
    GQ: true, // Guiné Equatorial
    MO: true  // Macau
  };

  // IANA Timezones strictly belonging to Portuguese-speaking countries
  var LUSOPHONE_TIMEZONES = {
    'America/Sao_Paulo': true,
    'America/Fortaleza': true,
    'America/Recife': true,
    'America/Bahia': true,
    'America/Belem': true,
    'America/Manaus': true,
    'America/Cuiaba': true,
    'America/Campo_Grande': true,
    'America/Porto_Velho': true,
    'America/Boa_Vista': true,
    'America/Rio_Branco': true,
    'America/Maceio': true,
    'America/Araguaina': true,
    'America/Santarem': true,
    'America/Noronha': true,
    'America/Eirunepe': true,
    'Brazil/East': true,
    'Brazil/West': true,
    'Brazil/Acre': true,
    'Brazil/DeNoronha': true,
    'Europe/Lisbon': true,
    'Atlantic/Madeira': true,
    'Atlantic/Azores': true,
    'Portugal': true,
    'Africa/Luanda': true,
    'Africa/Maputo': true,
    'Atlantic/Cape_Verde': true,
    'Africa/Bissau': true,
    'Africa/Sao_Tome': true,
    'Asia/Dili': true
  };

  function isSearchCrawler() {
    if (typeof navigator === 'undefined') return false;
    var ua = navigator.userAgent || '';
    return /Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|Applebot|facebot|facebookexternalhit|Twitterbot|LinkedInBot|WhatsApp|TelegramBot|Discordbot|ia_archiver/i.test(ua);
  }

  function syncLegacyStorageKeys(lang) {
    try {
      localStorage.setItem('bandlink_lang', lang);
      localStorage.setItem('bandlink_landing_lang', lang);
      localStorage.setItem('setlist_editor_lang', lang);
      localStorage.setItem('sbm_landing_lang', lang);
    } catch (e) {}
  }

  function saveManualChoice(lang) {
    if (lang !== 'pt' && lang !== 'en' && lang !== 'es') return;
    try {
      localStorage.setItem(MANUAL_KEY, lang);
      syncLegacyStorageKeys(lang);
    } catch (e) {}
  }

  function getUrlLangParam() {
    try {
      var params = new URLSearchParams(window.location.search);
      var q = (params.get('lang') || params.get('hl') || '').toLowerCase().trim();
      if (q.indexOf('pt') === 0) return 'pt';
      if (q.indexOf('en') === 0) return 'en';
      if (q.indexOf('es') === 0) return 'es';
    } catch (e) {}
    return null;
  }

  function isLusophoneByBrowserOrTimezone() {
    try {
      var langs = (navigator.languages && navigator.languages.length)
        ? navigator.languages
        : [navigator.language || navigator.userLanguage || ''];

      // Check primary preferred locale first
      var primary = String(langs[0] || '').trim();
      if (primary) {
        var lower = primary.toLowerCase();
        if (lower === 'pt' || lower.indexOf('pt-') === 0 || lower.indexOf('pt_') === 0) {
          return true;
        }
        var parts = primary.split(/[-_]/);
        if (parts.length >= 2) {
          var region = parts[parts.length - 1].toUpperCase();
          if (LUSOPHONE_COUNTRIES[region]) return true;
        }
      }

      // Check secondary locales if any is pt-* AND timezone confirms Lusophone region
      var tz = '';
      try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      } catch (e) {}

      if (tz && LUSOPHONE_TIMEZONES[tz]) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function detect(options) {
    var opts = options || {};
    var pageDefault = opts.pageDefaultLang || 'pt';

    // 1. Explicit URL parameter (?lang=pt|en|es)
    var urlLang = getUrlLangParam();
    if (urlLang) {
      saveManualChoice(urlLang);
      return urlLang;
    }

    // 2. Search Engine Bots: always keep the static URL's native language for clean SEO indexing
    if (isSearchCrawler()) {
      return pageDefault;
    }

    // 3. Explicit manual user choice
    try {
      var manual = localStorage.getItem(MANUAL_KEY);
      if (manual === 'pt' || manual === 'en' || manual === 'es') {
        syncLegacyStorageKeys(manual);
        return manual;
      }
    } catch (e) {}

    // 4. Cached Geo-IP country from current session
    try {
      var cachedCountry = (sessionStorage.getItem(GEO_CACHE_KEY) || '').toUpperCase();
      if (cachedCountry) {
        var geoLang = LUSOPHONE_COUNTRIES[cachedCountry] ? 'pt' : (isLusophoneByBrowserOrTimezone() ? 'pt' : 'en');
        syncLegacyStorageKeys(geoLang);
        return geoLang;
      }
    } catch (e) {}

    // 5. Instant synchronous detection via Browser Locale & IANA Timezone
    var detected = isLusophoneByBrowserOrTimezone() ? 'pt' : 'en';
    syncLegacyStorageKeys(detected);
    return detected;
  }

  function verifyCountryAsync(onLanguageResolved) {
    if (isSearchCrawler()) return;
    try {
      if (localStorage.getItem(MANUAL_KEY)) return;
      if (sessionStorage.getItem(GEO_CACHE_KEY)) return;
    } catch (e) {}

    fetch('https://api.country.is/', { method: 'GET', mode: 'cors' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.country) return;
        var cc = String(data.country).toUpperCase();
        try { sessionStorage.setItem(GEO_CACHE_KEY, cc); } catch (e) {}
        try { if (localStorage.getItem(MANUAL_KEY)) return; } catch (e) {}

        var resolved = (LUSOPHONE_COUNTRIES[cc] || isLusophoneByBrowserOrTimezone()) ? 'pt' : 'en';
        syncLegacyStorageKeys(resolved);
        if (typeof onLanguageResolved === 'function') {
          onLanguageResolved(resolved, cc);
        }
      })
      .catch(function () {});
  }

  window.BandLinkLocale = {
    detect: detect,
    saveManual: saveManualChoice,
    verifyCountryAsync: verifyCountryAsync,
    isSearchCrawler: isSearchCrawler,
    LUSOPHONE_COUNTRIES: LUSOPHONE_COUNTRIES
  };
})();
