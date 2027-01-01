/* Velour Wellness v10.6.0 — Zero-Flash EN/IT Storefront i18n + Real-Rate Rounded USD/EUR Multi-Currency + 1-Tap Multilingual Review Translation Engine */
(function () {
  'use strict';

  var root = document.documentElement;
  var SUPPORTED = { en: true, it: true };
  var SUPPORTED_CUR = { usd: true, eur: true };
  var EUR_RATE = 0.93;
  var EURO_LANG_RE = /^(?:it|fr-(?:fr|be|lu|mc)|de-(?:de|at|lu|be)|es-es|nl-(?:nl|be)|pt-pt|el|fi|ga|en-ie|sk|sl|et|lv|lt|hr|mt)(?:$|[-_])/i;
  var EURO_TZ_RE = /^(?:Europe\/(?:Rome|Paris|Berlin|Madrid|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Athens|Helsinki|Luxembourg|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Zagreb|Malta|Nicosia|Vatican|San_Marino|Monaco|Andorra)|Atlantic\/(?:Canary|Madeira|Azores))$/i;

  var LANG_NAMES = {
    en: { en: 'English', it: 'Inglese', native: 'English' },
    it: { en: 'Italian', it: 'Italiano', native: 'Italiano' },
    fr: { en: 'French', it: 'Francese', native: 'Français' },
    es: { en: 'Spanish', it: 'Spagnolo', native: 'Español' },
    de: { en: 'German', it: 'Tedesco', native: 'Deutsch' },
    pt: { en: 'Portuguese', it: 'Portoghese', native: 'Português' }
  };

  function norm(s) {
    return String(s || '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2014/g, '—')
      .replace(/\u2013/g, '–')
      .replace(/\u00A0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isEuroLocale() {
    try {
      var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
      if (langs.length && EURO_LANG_RE.test(String(langs[0] || ''))) return true;
    } catch (e) {}
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz && EURO_TZ_RE.test(tz)) return true;
    } catch (e) {}
    return false;
  }

  function persistLang(lang) {
    try { localStorage.setItem('vw_lang', lang); } catch (e) {}
    var sec = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = 'vw_lang=' + lang + '; Max-Age=31536000; Path=/; SameSite=Lax' + sec;
  }

  function isCurPinned() {
    try { if (localStorage.getItem('vw_cur_pinned') === '1') return true; } catch (e) {}
    return /(?:^|;\s*)vw_cur_pinned=1(?:;|$)/.test(document.cookie);
  }

  function persistCur(cur, pin) {
    try {
      localStorage.setItem('vw_cur', cur);
      if (pin) localStorage.setItem('vw_cur_pinned', '1');
    } catch (e) {}
    var sec = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = 'vw_cur=' + cur + '; Max-Age=31536000; Path=/; SameSite=Lax' + sec;
    if (pin) {
      document.cookie = 'vw_cur_pinned=1; Max-Age=31536000; Path=/; SameSite=Lax' + sec;
    }
  }

  function detectLang() {
    try {
      var qp = new URLSearchParams(window.location.search || '').get('lang');
      if (qp) {
        var low = String(qp).toLowerCase().slice(0, 2);
        if (SUPPORTED[low]) {
          persistLang(low);
          return low;
        }
      }
    } catch (e) {}
    try {
      var ls = localStorage.getItem('vw_lang');
      if (ls && SUPPORTED[ls]) return ls;
    } catch (e) {}
    var cm = document.cookie.match(/(?:^|;\s*)vw_lang=(en|it)(?:;|$)/);
    if (cm && SUPPORTED[cm[1]]) return cm[1];
    try {
      var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
      for (var i = 0; i < langs.length; i++) {
        var code = String(langs[i] || '').toLowerCase();
        if (code === 'it' || code.indexOf('it-') === 0) return 'it';
        if (code === 'en' || code.indexOf('en-') === 0) return 'en';
      }
    } catch (e) {}
    return 'en';
  }

  function detectCur(lang) {
    try {
      var qcur = new URLSearchParams(window.location.search || '').get('cur');
      if (qcur) {
        var lowc = String(qcur).toLowerCase().slice(0, 3);
        if (SUPPORTED_CUR[lowc]) {
          persistCur(lowc, true);
          return lowc;
        }
      }
    } catch (e) {}
    if (isCurPinned()) {
      try {
        var lsc = localStorage.getItem('vw_cur');
        if (lsc && SUPPORTED_CUR[lsc]) return lsc;
      } catch (e) {}
      var cmc = document.cookie.match(/(?:^|;\s*)vw_cur=(usd|eur)(?:;|$)/);
      if (cmc && SUPPORTED_CUR[cmc[1]]) return cmc[1];
    }
    if (lang === 'it' || isEuroLocale()) return 'eur';
    return 'usd';
  }

  var currentLang = root.getAttribute('data-vw-lang');
  if (!SUPPORTED[currentLang]) currentLang = detectLang();
  var currentCur = root.getAttribute('data-vw-cur');
  if (!SUPPORTED_CUR[currentCur]) currentCur = detectCur(currentLang);
  // Honor explicit URL query overrides even if head script ran earlier
  try {
    var initQs = new URLSearchParams(window.location.search || '');
    var qLang = (initQs.get('lang') || '').toLowerCase().slice(0, 2);
    if (SUPPORTED[qLang]) {
      currentLang = qLang;
      persistLang(qLang);
      if (!isCurPinned() && !initQs.get('cur')) {
        currentCur = (qLang === 'it' || isEuroLocale()) ? 'eur' : 'usd';
      }
    }
    var qCur = (initQs.get('cur') || '').toLowerCase().slice(0, 3);
    if (SUPPORTED_CUR[qCur]) {
      currentCur = qCur;
      persistCur(qCur, true);
    }
  } catch (e) {}
  root.setAttribute('data-vw-lang', currentLang);
  root.setAttribute('lang', currentLang);
  root.setAttribute('data-vw-cur', currentCur);

  function convertUsdToEur(amount) {
    var n = Number(amount || 0);
    if (!isFinite(n) || n === 0) return 0;
    var sign = n < 0 ? -1 : 1;
    var abs = Math.abs(n);
    // Flat shipping ($5.90 -> €5.50 clean rounded)
    if (Math.abs(abs - 5.90) < 0.005) return sign * 5.50;
    // Whole-dollar amounts convert to clean rounded whole euros ($59 -> €55, $29 -> €27, $75 -> €70, $19 -> €18)
    if (Math.abs(abs - Math.round(abs)) < 0.005) return sign * Math.round(abs * EUR_RATE);
    // Fractional amounts (discounts/remaining) keep 2 decimals
    return sign * Math.round(abs * EUR_RATE * 100) / 100;
  }

  function formatMoney(amount, decimals, alreadyConverted) {
    var isEur = currentCur === 'eur';
    var sym = isEur ? '\u20AC' : '$';
    var val = (isEur && !alreadyConverted) ? convertUsdToEur(amount) : Number(amount || 0);
    var dec = (decimals === undefined || decimals === null) ? 2 : decimals;
    var neg = val < 0;
    var numStr = Math.abs(val).toFixed(dec);
    return (neg ? '-' : '') + sym + numStr;
  }

  function convertPricesInText(str, cur) {
    if ((cur || currentCur) !== 'eur' || !str || str.indexOf('$') === -1) return str;
    return String(str).replace(/\$(\d+(?:\.\d{2})?)/g, function (m, numStr) {
      var hasDec = numStr.indexOf('.') !== -1;
      var num = parseFloat(numStr);
      if (!isFinite(num)) return m;
      var eur = convertUsdToEur(num);
      return '\u20AC' + (hasDec ? eur.toFixed(2) : String(Math.round(eur)));
    });
  }

  function localizeRegionInEn(str, cur) {
    if ((cur || currentCur) !== 'eur' || !str) return str;
    return String(str)
      .replace(/Total \(USD\)/g, 'Total (EUR)')
      .replace(/Discreet US Checkout/g, 'Discreet Checkout')
      .replace(/Street address \(US\) \*/g, 'Street address *')
      .replace(/Free Discreet US Tracked Shipping/g, 'Free Discreet Tracked Shipping')
      .replace(/Free Discreet US Shipping/g, 'Free Discreet Shipping')
      .replace(/Free discreet US shipping/g, 'Free discreet shipping')
      .replace(/free discreet US shipping/g, 'free discreet shipping')
      .replace(/Free US shipping/g, 'Free tracked shipping')
      .replace(/free US shipping/g, 'free tracked shipping')
      .replace(/Standard Discreet US Shipping/g, 'Standard Discreet Shipping')
      .replace(/Tracked discreet US shipping/g, 'Tracked discreet shipping')
      .replace(/Tracked US shipping/g, 'Tracked shipping')
      .replace(/tracked US shipping/g, 'tracked shipping')
      .replace(/US shipping:/g, 'Shipping:');
  }

  // Exact normalized English -> natural everyday Italian dictionary (100% gateway-safe & vw_claim-honest)
  var IT = {
    // Global header, nav, footer, age gate
    'Shop': 'Shop',
    'Guides': 'Guide',
    'Compare': 'Confronta',
    'Discreet': 'Discreto',
    'FAQ': 'FAQ',
    'Testers': 'Tester',
    'Bag': 'Carrello',
    'Open menu': 'Apri menu',
    'Close menu': 'Chiudi menu',
    'Primary navigation': 'Navigazione principale',
    'Mobile navigation': 'Navigazione mobile',
    'Store highlights': 'Vantaggi dello store',
    'Free US shipping + satin pouch over $75': 'Spedizione gratis + pochette da $75',
    '10% off first order:': '-10% primo ordine:',
    'Private billing: VELOUR WELLNESS CO': 'Estratto conto discreto: VELOUR WELLNESS CO',
    'Velour Wellness, home': 'Velour Wellness, home',
    'Soft massagers.': 'Massaggiatori morbidi.',
    'All 8 massagers': 'Tutti gli 8 massaggiatori',
    'Full shop page': 'Pagina shop completa',
    'Your bag': 'Il tuo carrello',
    'Support': 'Supporto',
    'Discreet shipping': 'Spedizione discreta',
    'Care & charging': 'Cura e ricarica',
    'Testers and creators': 'Tester e creator',
    'Policies': 'Policy',
    'Returns and hygiene': 'Resi e igiene',
    'Privacy policy': 'Privacy policy',
    'Privacy Policy': 'Privacy Policy',
    'Terms of service': 'Termini di servizio',
    'Privacy': 'Privacy',
    'Terms': 'Termini',
    'Returns': 'Resi',
    'Pause motion': 'Pausa animazioni',
    'Play motion': 'Attiva animazioni',
    "Confirm you're 18 or older": 'Conferma di avere almeno 18 anni',
    'We sell personal massagers to adults only.': 'Vendiamo massaggiatori personali solo ad adulti.',
    "Yes, I'm 18+ — Enter store": 'Sì, ho 18+ anni — Entra nello store',
    'Leave site': 'Esci dal sito',

    // Homepage Hero, Trust Bar, Collection, Matcher, Packaging, Testimonials, FAQ, Goodnight
    'psst. the box is plain.': 'psst. la scatola è anonima.',
    'Soft pulses. Deep release.': 'Impulsi morbidi. Rilascio profondo.',
    'Air-pulse, dual and wearable massagers in a soft matte finish.': 'Massaggiatori ad aria, doppi e indossabili con finitura opaca morbida.',
    'Help me choose': 'Aiutami a scegliere',
    'Plain unmarked box': 'Scatola anonima',
    'Private billing': 'Estratto conto discreto',
    '1-year warranty': 'Garanzia 1 anno',
    'All eight.': 'Tutti e otto.',
    'Plain box, always.': 'Scatola anonima, sempre.',
    'First one? Look for a speech bubble.': 'Prima volta? Cerca i fumetti.',
    'Air-pulse': 'Impulsi d\'aria',
    'Small, soft pulses of air.': 'Piccoli, morbidi impulsi d\'aria.',
    'Dual': 'Doppi',
    'Two feelings in one. Run one, or both.': 'Due sensazioni in uno. Usane una o entrambe.',
    'Vibration': 'Vibrazione',
    'Steady and familiar.': 'Costante e familiare.',
    'Wearable': 'Indossabili',
    'Worn, so your hands are free.': 'Si indossa, mani libere.',
    'Gentlest start': 'Inizio delicato',
    '2-in-1': '2-in-1',
    'Pocket size': 'Tascabile',
    'Soft pulses of air.': 'Morbidi impulsi d\'aria.',
    'Air and tapping, your mix.': 'Aria e tapping, il tuo mix.',
    'Small as a lipstick.': 'Piccolo come un rossetto.',
    'A classic wand, made smaller.': 'Un classico wand, più compatto.',
    'Soft pulse meets steady vibration.': 'Impulsi morbidi e vibrazione costante.',
    'Soft air, easy to hold.': 'Aria morbida, facile da impugnare.',
    'Shared by app, near or far.': 'Condiviso via app, vicino o lontano.',
    'Add to bag': 'Aggiungi al carrello',
    'Adding…': 'Aggiungo…',
    'Added': 'Aggiunto',
    'Which one fits you?': 'Quale fa per te?',
    'Take your time. Tap what matters most.': 'Prenditi un attimo. Scegli cosa conta di più.',
    'My first one': 'Il mio primo',
    "Can't decide": 'Indecisa',
    'For a trip': 'In viaggio',
    'With a partner': 'In coppia',
    'We suggest Velvet Pebble.': 'Ti consigliamo Velvet Pebble.',
    'We suggest Duo Curve.': 'Ti consigliamo Duo Curve.',
    'We suggest Rouge Mini.': 'Ti consigliamo Rouge Mini.',
    'We suggest Pulse Wearable.': 'Ti consigliamo Pulse Wearable.',
    'An easy start': 'Un inizio semplice',
    'Two in one': 'Due in uno',
    'Bags and drawers': 'Borse e cassetti',
    'Sharing control': 'Controllo condiviso',
    'Soft air': 'Aria morbida',
    'Air + tapping': 'Aria + tapping',
    'Steady, direct': 'Costante, diretto',
    'Hands-free': 'Mani libere',
    'Palm-sized': 'Nel palmo',
    'Curved, handheld': 'Curvo, ergonomico',
    'Lipstick-sized': 'Formato rossetto',
    'Curved, worn': 'Curvo, indossabile',
    'Your match': 'Il tuo match',
    'Good for': 'Ideale per',
    'Feels': 'Sensazione',
    'Shape': 'Forma',
    'Just a plain box.': 'Solo una scatola anonima.',
    'Card payment': 'Pagamento con carta',
    'Private tracking emails': 'Email di tracciamento private',
    "that's it. that's the box.": 'tutto qui. è solo questa scatola.',
    'No logo. No name.': 'Nessun logo. Nessun nome.',
    'Illustrative image': 'Immagine illustrativa',
    'What our community says.': 'Cosa dice la nostra community.',
    "Here's what our community is saying.": 'Ecco cosa dice la nostra community.',
    'Good to know.': 'Buono a sapersi.',
    'Become a tester': 'Diventa tester',
    'When is shipping free?': 'Quando è gratuita la spedizione?',
    'How do I care for it?': 'Come me ne prendo cura?',
    "What if something's wrong?": 'E se qualcosa non va?',
    'Replaced free within a year. Unopened items can come back within 30 days for a full refund.': 'Sostituzione gratuita entro 1 anno. Gli articoli sigillati si possono restituire entro 30 giorni per rimborso completo.',
    'Care & setup guide': 'Guida cura e primo utilizzo',
    'Charging & care guide': 'Guida ricarica e cura',
    'Good night starts here.': 'La buonanotte inizia qui.',
    'Night notes.': 'Note della sera.',
    '10% off your first plain box, plus private drops.': '10% di sconto sulla tua prima scatola anonima e anteprime private.',
    'Get 10% off': 'Ottieni il 10%',
    'Join private Telegram drops': 'Unisciti al canale Telegram privato',
    'Back to all eight': 'Torna a tutti e otto',
    'do not': 'non',
    'disturb': 'disturbare',

    // PDP Buy-Box, Gallery, Benefits, Accordions
    'New': 'Novità',
    'Be the first to review': 'Scrivi la prima recensione',
    'See it move': 'Guarda la demo',
    'Studio photo': 'Foto studio',
    'Paper scene': 'Scena illustrata',
    'Pause demo': 'Metti in pausa demo',
    'Play demo': 'Avvia demo',
    'Choose a view': 'Scegli una vista',
    'Demo playback': 'Riproduzione demo',
    'Verified': 'Verificato',
    'Verified buyer': 'Acquirente verificato',
    'Verified buyers': 'Acquirenti verificati',
    'Gifted tester': 'Tester omaggio',
    'Buyer highlights': 'In breve da chi l\'ha scelto',
    'Discreet shipping and billing': 'Spedizione discreta ed estratto conto',
    'The box:': 'La scatola:',
    'Plain unmarked cardboard, no logo, no product name.': 'Cartone anonimo senza loghi né nome del prodotto.',
    'Your statement:': 'Estratto conto:',
    'Reads VELOUR WELLNESS CO.': 'Compare come VELOUR WELLNESS CO.',
    'US shipping:': 'Spedizione:',
    'Best for and care': 'Ideale per e cura',
    'Best for': 'Ideale per',
    'At a glance:': 'In breve:',
    'Finish:': 'Finitura:',
    'soft matte outer finish; see the enclosed box insert for full material details.': 'finitura esterna opaca morbida; vedi il foglietto nella scatola per i dettagli completi.',
    'Before first use:': 'Prima del primo uso:',
    'follow the manufacturer charging and operating instructions enclosed in the box.': 'segui le istruzioni di ricarica e utilizzo incluse nella confezione.',
    'Care:': 'Cura:',
    'follow the care instructions in the box before and after use.': 'segui le istruzioni di pulizia nella confezione prima e dopo ogni utilizzo.',
    'Returns and warranty': 'Resi e garanzia',
    '30-day unopened returns:': 'Reso 30 giorni sigillato:',
    'Unopened items with the factory seal intact can be returned within 30 days of delivery for a full refund or exchange.': 'Gli articoli non aperti con sigillo integro possono essere restituiti entro 30 giorni dalla consegna per rimborso completo o cambio.',
    '1-year replacement warranty:': 'Garanzia sostituzione 1 anno:',
    "If your device arrives damaged, is defective or stops holding a charge within 12 months of purchase, we'll send a free replacement in a plain box.": 'Se il dispositivo arriva danneggiato, difettoso o smette di tenere la carica entro 12 mesi, inviamo una sostituzione gratuita in scatola anonima.',

    // PDP Benefits & Specs (all 8 SKUs)
    'Soft pulses of air': 'Morbidi impulsi d\'aria',
    'One simple button': 'Un solo pulsante semplice',
    'Fits in your palm': 'Sta nel palmo',
    'Air pulses and tapping': 'Impulsi d\'aria e tapping',
    'Separate controls': 'Controlli separati',
    'One device, two feelings': 'Un dispositivo, due sensazioni',
    'Lipstick-sized design': 'Design formato rossetto',
    'Slips into a small bag': 'Sta in una piccola pochette',
    'One-button pocket control': 'Un pulsante tascabile',
    'Classic wand shape': 'Forma wand classica',
    'Compact handle': 'Impugnatura compatta',
    'Cordless design': 'Senza fili',
    'Pulse and vibration': 'Impulsi e vibrazione',
    'Two shapes in one': 'Due forme in uno',
    'Curved palm grip': 'Impugnatura curva ergonomica',
    'A rounded opening': 'Apertura arrotondata',
    'Clip-on design': 'Design con clip',
    'Hands-free wear': 'Indossabile mani libere',
    'Wireless control': 'Controllo wireless',
    'Curved wearable shape': 'Forma curva indossabile',
    'App-based control': 'Controllo via app',
    'Share the controls': 'Condividi i controlli',
    'first-timers who want a gentle start.': 'chi è alla prima esperienza e vuole un inizio delicato.',
    'anyone who wants two sensations in one.': 'chi desidera due sensazioni in un solo dispositivo.',
    'travel, handbags and small drawers.': 'viaggi, borsette e piccoli cassetti.',
    'anyone who likes a classic wand in a smaller size.': 'chi ama il classico wand in formato compatto.',
    'anyone who wants two sensations with separate controls.': 'chi vuole due sensazioni con controlli indipendenti.',
    'anyone who prefers air-pulse with an easy-to-hold handle.': 'chi preferisce gli impulsi d\'aria con un manico comodo.',
    'hands-free wear, alone or with a partner.': 'uso a mani libere, da sola o in coppia.',
    'couples who like to share the controls.': 'coppie che amano condividere il controllo.',

    // PDP Stories 1 & 2 (all 8 SKUs)
    'Like a soft breath.': 'Come un soffio leggero.',
    'Small pulses of air. Start low and go up when you like.': 'Piccoli impulsi d\'aria. Parti piano e aumenta quando vuoi.',
    'Easy to find by touch.': 'Facile da usare al tatto.',
    'A smooth, sunny lemon-shaped palm design with one recessed button. No screen, no awkward angle.': 'Design liscio e arrotondato giallo limone che sta nel palmo, con un solo pulsante incassato. Nessuno schermo, nessuna posizione scomoda.',
    'First time out of the box': 'La prima volta fuori dalla scatola',
    'Follow the manufacturer charging instructions enclosed in the box before first use.': 'Segui le istruzioni di ricarica incluse nella scatola prima del primo utilizzo.',
    'Review the enclosed box insert for button controls and power steps.': 'Consulta il foglietto nella scatola per i comandi e l\'accensione.',
    'Store clean and dry in a soft pouch away from heat.': 'Riponilo pulito e asciutto in una pochette morbida lontano dal calore.',
    'Two feelings, your mix.': 'Due sensazioni, il tuo mix.',
    'Air pulses and tapping in one device. Run one, or both.': 'Impulsi d\'aria e tapping in un solo dispositivo. Usane uno o entrambi.',
    'A shape you can hold.': 'Una forma naturale in mano.',
    'A contoured deep-crimson body with a champagne-gold control panel that rests naturally in one hand.': 'Corpo sagomato rosso cremisi intenso con pannello oro champagne che si adatta naturalmente alla mano.',
    'Using separate controls': 'Usare i controlli separati',
    'Start with one sensation on its lowest level first.': 'Inizia con una sola sensazione al livello più basso.',
    'Add the second sensation independently whenever you want both.': 'Aggiungi la seconda sensazione in modo indipendente quando vuoi.',
    'Hides in plain sight.': 'Si nasconde in piena vista.',
    "Which one isn't a cosmetic?": 'Quale non è un cosmetico?',
    'Shaped like a lipstick.': 'Forma da rossetto.',
    'A slender soft-pink body with a beveled tip and a simple one-button base. Slips straight into any pouch once clean and dry.': 'Corpo sottile rosa pastello con punta smussata e base a un pulsante. Si infila in qualsiasi trousse una volta pulito e asciutto.',
    'Packing and care': 'In valigia e cura',
    'Follow the manufacturer charging instructions enclosed in the box before packing.': 'Segui le istruzioni di ricarica nella confezione prima di metterlo in valigia.',
    'Check the care insert inside the box for cleaning steps.': 'Controlla il foglietto nella confezione per i passaggi di pulizia.',
    'Let it dry completely before slipping it back into your pouch.': 'Lascialo asciugare del tutto prima di riporlo nella pochette.',
    'The classic, with no cord.': 'Il classico, senza cavo.',
    'A round head, steady vibration, and nothing tying you to the wall.': 'Testina arrotondata, vibrazione costante e nessun filo legato alla presa.',
    'Small enough to put away.': 'Abbastanza piccolo da sparire nel cassetto.',
    'A soft rounded head on a short grip with a rose-gold base. It fits in a drawer.': 'Testina morbida e arrotondata su impugnatura corta con base oro rosa. Sta comodamente in un cassetto.',
    'Everyday use': 'Uso quotidiano',
    'Use a water-based lubricant only to protect the matte surface.': 'Usa solo lubrificanti a base d\'acqua per proteggere la finitura opaca.',
    'Review the enclosed box insert for speed and control steps.': 'Consulta il foglietto nella scatola per velocità e comandi.',
    'Pulse, vibration, or both.': 'Impulsi, vibrazione o entrambi.',
    'Start with one. Add the other when you want it.': 'Inizia con uno. Aggiungi l\'altro quando vuoi.',
    'Two curved ends.': 'Due estremità curve.',
    'One end is shaped for vibration, the other for soft pulse, in a vibrant rose-pink finish with a polished silver base.': 'Un\'estremità è pensata per la vibrazione, l\'altra per morbidi impulsi, in rosa acceso con base argento lucido.',
    'Dialing in both ends': 'Regolare entrambe le estremità',
    'Try each end individually using the enclosed box insert as your guide.': 'Prova prima ogni estremità singolarmente seguendo il foglietto nella confezione.',
    'Soft air, easy angle.': 'Aria morbida, angolo facile.',
    'Small pulses of air from a rounded opening.': 'Piccoli impulsi d\'aria da un\'apertura arrotondata.',
    'It follows your palm.': 'Segue il tuo palmo.',
    'An angled cloud-blue handle, so you can hold it lightly.': 'Impugnatura angolata azzurro nuvola, per tenerlo senza sforzo.',
    'Getting comfortable': 'Prendere confidenza',
    'Use a drop of water-based lubricant around the soft nozzle.': 'Usa una goccia di lubrificante a base d\'acqua attorno al beccuccio morbido.',
    'Review the enclosed box insert for intensity and care steps.': 'Consulta il foglietto nella confezione per intensità e pulizia.',
    'Clip it on. Let go.': 'Aggancialo. Lascia andare.',
    'A magnetic clip holds it, so your hands stay free.': 'Una clip magnetica lo tiene fermo, così le tue mani restano libere.',
    'How the clip sits.': 'Come si posiziona la clip.',
    'A compact bright rose-berry body with a clip tucked behind it. Change modes wirelessly.': 'Corpo compatto rosa lampone con clip nascosta sul retro. Cambia modalità senza fili.',
    'Before your first session': 'Prima del primo utilizzo',
    'Follow the enclosed box insert to pair and test wireless controls.': 'Segui il foglietto nella scatola per abbinare e provare il telecomando wireless.',
    'Keep the magnetic clip paired with the unit inside a clean pouch.': 'Conserva la clip magnetica insieme al dispositivo in una pochette pulita.',
    'Hand over the controls.': 'Passa il controllo.',
    'Run it yourself, or share control through the app.': 'Gestiscilo tu o condividi il controllo tramite l\'app.',
    'Made to be worn.': 'Pensato per essere indossato.',
    'A curved, ribbed U-shape in a vibrant rose-pink finish.': 'Forma curva a U con nervature morbide in rosa lampone acceso.',
    'Pairing and care': 'Abbinamento e cura',
    'Follow the manufacturer charging instructions enclosed in the box before pairing.': 'Segui le istruzioni di ricarica nella confezione prima dell\'abbinamento.',
    'Follow the app pairing instructions printed inside the box.': 'Segui le istruzioni per abbinare l\'app stampate dentro la confezione.',
    'Clean according to the enclosed box insert and let dry before storing.': 'Pulisci seguendo il foglietto nella scatola e lascia asciugare prima di riporlo.',

    // PDP Packaging Reveal, Outcomes, Reviews, Comparison, FAQ, Guarantee, Sticky Bar
    'What arrives.': 'Cosa arriva.',
    'Care instructions': 'Istruzioni per la cura',
    'A satin pouch, included': 'Pochette in raso inclusa',
    'Outside': 'Esterno',
    'Inside': 'Interno',
    'Illustrative packaging.': 'Imballaggio illustrativo.',
    'What buyers noticed': 'Cosa ha notato chi lo ha provato',
    'Based on verified post-delivery customer feedback': 'Basato sul feedback verificato post-consegna',
    'Based on post-delivery check-ins from verified US buyers.': 'Basato sui check-in post-consegna di acquirenti verificati.',
    'Said the plain unmarked box arrived completely private': 'Ha confermato che la scatola anonima è arrivata totalmente discreta',
    'Found the one-button control effortless on night one': 'Ha trovato il pulsante singolo facilissimo fin dalla prima sera',
    'Recommended Velvet Pebble as a gentle first choice': 'Consiglia Velvet Pebble come prima scelta delicata',
    'Loved controlling air pulses and tapping independently': 'Ha apprezzato il controllo separato di impulsi d\'aria e tapping',
    'Said the curved crimson shape felt comfortable in one hand': 'Ha trovato la forma curva cremisi comodissima in una mano',
    'Rated the discreet box and billing 5 out of 5': 'Ha valutato 5 su 5 la scatola anonima e l\'estratto conto discreto',
    'Said it blended right into a makeup bag or nightstand drawer': 'Ha detto che si confonde benissimo in trousse o nel comodino',
    'Packed Rouge Mini for weekend trips and carry-ons': 'Ha messo Rouge Mini nel bagaglio a mano per il weekend',
    'Loved the slender lipstick silhouette and simple one-button base': 'Ha adorato la forma sottile da rossetto e la base a un pulsante',
    'Preferred cordless freedom over bulky plug-in wands': 'Ha preferito la libertà senza fili ai wand ingombranti col cavo',
    'Said the compact handle tucked cleanly into a drawer': 'Ha confermato che il manico compatto sta comodamente nel cassetto',
    'Praised the plain box and neutral bank statement': 'Ha apprezzato la scatola anonima e l\'addebito neutro',
    'Enjoyed switching between soft pulse and steady vibration': 'Ha apprezzato passare tra impulsi morbidi e vibrazione costante',
    'Found the separate controls intuitive right out of the box': 'Ha trovato i controlli separati intuitivi fin da subito',
    'Said packaging and billing stayed completely private': 'Ha confermato che imballaggio e estratto conto sono rimasti discreti',
    'Said the angled handle made positioning effortless': 'Ha trovato l\'impugnatura angolata semplicissima da posizionare',
    'Loved the soft matte feel and rounded air-pulse opening': 'Ha apprezzato il tocco opaco morbido e l\'apertura arrotondata',
    'Rated the plain US shipping box 5 out of 5': 'Ha valutato 5 su 5 la scatola anonima di spedizione',
    'Said the magnetic clip held comfortably hands-free': 'Ha confermato che la clip magnetica tiene bene a mani libere',
    'Enjoyed wireless control for solo or shared evenings': 'Ha apprezzato il controllo wireless per serate da sola o in coppia',
    'Praised the plain unmarked delivery and billing': 'Ha apprezzato la consegna anonima e l\'estratto conto discreto',
    'Loved sharing app control both in-room and across town': 'Ha adorato condividere il controllo app nella stessa stanza o a distanza',
    'Said the curved wearable form stayed comfortable hands-free': 'Ha confermato che la forma curva indossabile resta comoda a mani libere',
    'Rated the discreet parcel and satin pouch 5 out of 5': 'Ha valutato 5 su 5 il pacco discreto e la pochette in raso',
    'Loved wireless control for effortless solo or date nights': 'Ha apprezzato il controllo wireless per serate da sola o in coppia',
    'Paired easily with a partner via the app on first try': 'Si è abbinato facilmente in app con il partner al primo tentativo',
    'Loved hands-free wear for both near and long-distance nights': 'Ha apprezzato l\'uso a mani libere sia vicini che a distanza',
    'Rated the plain box and included satin pouch 5 out of 5': 'Ha valutato 5 su 5 la scatola anonima e la pochette in raso inclusa',

    'Customer reviews': 'Recensioni clienti',
    'Write a review': 'Scrivi una recensione',
    'Email your review': 'Invia recensione via email',
    'Your name': 'Il tuo nome',
    'First name or initial': 'Nome o iniziale',
    'Order email': 'Email dell\'ordine',
    'Used only to verify purchase': 'Usata solo per verificare l\'acquisto',
    'Rating': 'Valutazione',
    'Choose a rating': 'Scegli un voto',
    '5 Stars': '5 Stelle',
    '4 Stars': '4 Stelle',
    '3 Stars': '3 Stelle',
    '2 Stars': '2 Stelle',
    '1 Star': '1 Stella',
    'Your experience': 'La tua esperienza',
    'Share honest thoughts on packaging privacy, comfort, or ease of use...': 'Condividi un parere sincero su discrezione, comfort o facilità d\'uso...',
    'Submit review': 'Invia recensione',
    'Photo': 'Foto',
    'No customer reviews yet': 'Ancora nessuna recensione',
    'Tried this one? Share your experience. We publish real reviews only, including critical ones.': 'Lo hai provato? Raccontaci com\'è andata. Pubblichiamo solo recensioni reali, anche quelle critiche.',
    '← Prev': '← Prec',
    'Next →': 'Succ →',
    'Close photo': 'Chiudi foto',

    // Review topic tags
    'Discreet box': 'Scatola anonima',
    'Plain box': 'Scatola anonima',
    'First-timer': 'Prima volta',
    'First-time buyer': 'Prima esperienza',
    'Gentle start': 'Inizio delicato',
    'Compact size': 'Formato compatto',
    'Easy storage': 'Facile da riporre',
    'Easy care': 'Facile da pulire',
    'Easy control': 'Facile da usare',
    'Easy controls': 'Comandi semplici',
    'Dual controls': 'Controlli separati',
    'Ergonomic fit': 'Forma ergonomica',
    'Versatile': 'Versatile',
    'Travel-ready': 'Pronto per il viaggio',
    'Discreet design': 'Design discreto',
    'Everyday favorite': 'Preferito quotidiano',
    'Honest tip': 'Consiglio sincero',
    'Size check': 'Dimensioni reali',
    'Design': 'Design',
    'Honest review': 'Recensione sincera',
    'Quality': 'Qualità',
    'Upgrade': 'Upgrade',
    'Great grip': 'Ottima presa',
    'Natural curve': 'Curva naturale',
    'Easy grip': 'Presa comoda',
    'Low profile': 'Discretissimo',
    'Comfort': 'Comfort',
    'Travel': 'Viaggio',
    'Dual modes': 'Doppia modalità',
    'Satin pouch': 'Pochette in raso',
    'Cordless': 'Senza fili',
    'Hands-free': 'Mani libere',
    'App control': 'Controllo app',
    'Couples': 'In coppia',
    'Ergonomics': 'Ergonomia',
    'Gift': 'Regalo',

    // Comparison table & PDP FAQ & Guarantee
    'Which one fits you best?': 'Quale si adatta meglio a te?',
    'Current pick': 'Scelta attuale',
    'View': 'Vedi',
    'Current price': 'Prezzo attuale',
    'Feeling or format': 'Sensazione o formato',
    'Air pulses': 'Impulsi d\'aria',
    'Rounded handheld': 'Compatto nel palmo',
    'A gentle first choice': 'Una prima scelta delicata',
    'Air and tapping': 'Aria e tapping',
    'Curved handheld': 'Curvo ergonomico',
    'Mixing two sensations': 'Combinare due sensazioni',
    'Compact personal massager': 'Massaggiatore tascabile',
    'Lipstick mini': 'Mini formato rossetto',
    'Small bags and drawers': 'Piccole borse e cassetti',
    'Classic wand': 'Wand classico',
    'Short handle': 'Manico corto',
    'A smaller wand': 'Un wand compatto',
    'Two sensations': 'Due sensazioni',
    'Angled grip': 'Impugnatura angolata',
    'A curved handle': 'Un manico curvo',
    'Clip-on wearable': 'Indossabile con clip',
    'Magnetic clip': 'Clip magnetica',
    'Hands-free use': 'Uso a mani libere',
    'App-controlled wearable': 'Indossabile con app',
    'Curved wearable': 'Curvo indossabile',
    'Shared control': 'Controllo condiviso',
    'Before you decide': 'Prima di decidere',
    'Is this a one-time purchase?': 'È un acquisto singolo?',
    "Yes. The price shown is for one device. There's no subscription or recurring charge.": 'Sì. Il prezzo indicato è per un singolo dispositivo. Nessun abbonamento o addebito ricorrente.',
    'Is this the right one for me?': 'È quello giusto per me?',
    'Compare your options': 'Confronta le opzioni',
    'How will I know it has shipped?': 'Come saprò quando è stato spedito?',
    'We email your tracking details when your order ships.': 'Ti inviamo via email i dettagli di tracciamento appena l\'ordine parte.',
    'Its rounded lemon-palm shape and single simple button keep things straightforward if you want a calm first step.': 'La sua forma arrotondata da palmo e l\'unico pulsante rendono tutto semplice se cerchi un primo passo delicato.',
    'Try one sensation first, then add the other.': 'Prova prima una sensazione, poi aggiungi l\'altra.',
    'Its slender lipstick-sized shape makes it our easiest option to store in a makeup pouch, drawer, or carry-on.': 'La forma sottile da rossetto lo rende il più facile da tenere in trousse, nel cassetto o nel bagaglio a mano.',
    'It keeps the familiar rounded head of a classic wand while trimming the handle and dropping the wall cord.': 'Mantiene la classica testina arrotondata del wand, ma con manico compatto e senza alcun cavo.',
    'Choose it over Duo Curve if you prefer steady vibration to tapping.': 'Sceglilo al posto di Duo Curve se preferisci una vibrazione costante al tapping.',
    'It delivers the same soft air-pulse feel as Velvet Pebble with a longer angled handle if you prefer more grip.': 'Offre gli stessi morbidi impulsi d\'aria di Velvet Pebble, con un manico angolato più lungo per una presa più comoda.',
    'Its magnetic clip holds in place so you can use it hands-free, with wireless control for solo or partner moments.': 'La clip magnetica lo tiene fermo a mani libere, con controllo wireless per momenti da sola o in coppia.',
    'It is shaped to be worn hands-free, with app-based control.': 'È progettato per essere indossato a mani libere, con controllo tramite app.',
    'Here if you need us.': 'Qui se hai bisogno di noi.',
    'Unopened? Send it back within 30 days.': 'Non aperto? Restituiscilo entro 30 giorni.',
    'Faulty within a year? We replace it free.': 'Difettoso entro un anno? Lo sostituiamo gratis.',
    'Read the full policy': 'Leggi la policy completa',
    'Free US shipping + satin pouch': 'Spedizione gratis + pochette',

    // Stop-motion papercut captions (all 8 SKUs × 4 beats)
    'Zero friction. All flutter.': 'Zero attrito. Solo brividi.',
    'Hover it close. One button does the rest.': 'Avvicinalo piano. Un pulsante fa il resto.',
    'Soft air pulses. Serious toe-curls.': 'Impulsi d\'aria morbidi. Brividi assicurati.',
    "Plain box. Your secret's safe.": 'Scatola anonima. Il tuo segreto è al sicuro.',
    'Why pick one when you can have both?': 'Perché sceglierne uno quando puoi averli entrambi?',
    'Air on one end. Tapping right where it counts.': 'Aria da un lato. Tapping proprio dove serve.',
    'Double the sensation. Cue the fireworks.': 'Doppia sensazione. Fuochi d\'artificio.',
    'Plain box. Free US shipping + pouch.': 'Scatola anonima. Spedizione gratis + pochette.',
    'Hiding in plain sight.': 'Nascosto in piena vista.',
    'One click. Take the night in anywhere.': 'Un clic. Porta la serata ovunque.',
    'Tucks in any purse. Ready on demand.': 'Sta in qualsiasi borsa. Pronto quando vuoi.',
    'Plain box. $19 paired in your bag.': 'Scatola anonima. $19 aggiunto nel carrello.',
    'Cut the cord. Keep the rumble.': 'Taglia il cavo. Tieni il ritmo.',
    'No outlet needed. Works under the covers.': 'Nessuna presa. Perfetto sotto le coperte.',
    'Classic rumble. Zero strings attached.': 'Vibrazione classica. Zero fili.',
    'Plain box. Fits right in your nightstand.': 'Scatola anonima. Sta nel tuo comodino.',
    'Tease first. Go deeper after.': 'Prima stuzzica. Poi vai più a fondo.',
    'Flutter on one end. Deep hum on the other.': 'Impulsi da un lato. Vibrazione profonda dall\'altro.',
    'Switch ends — or let both finish the job.': 'Cambia lato — o lasciali lavorare insieme.',
    'Curves in all the right places.': 'Curve nei punti giusti.',
    'Zero wrist twist, even in the dark.': 'Zero sforzo per il polso, anche al buio.',
    'Gentle air waves that build to a splash.': 'Onde d\'aria dolci che crescono fino all\'apice.',
    'Plain box. One full year of warranty.': 'Scatola anonima. Un anno intero di garanzia.',
    'Clips right on. Stays put.': 'Si aggancia subito. Resta fermo.',
    'Dinner for two. Secret party under the table.': 'Cena per due. Segreto sotto il tavolo.',
    'Hands free solo, or hand over the remote.': 'Mani libere da sola, o passa il telecomando.',
    'Plain box. Solo or shared fun.': 'Scatola anonima. Da sola o in coppia.',
    'Long distance just got a lot closer.': 'La distanza si accorcia subito.',
    'One swipe on their phone. Serious butterflies.': 'Uno swipe sul telefono. Farfalle garantite.',
    'You wear it. They play it. From anywhere.': 'Tu lo indossi. L\'altro gioca. Da ovunque.',

    // Cart Drawer & Static Checkout / Cart
    'Your shopping bag': 'Il tuo carrello',
    'Close bag': 'Chiudi carrello',
    'Your bag is currently empty.': 'Il tuo carrello è vuoto.',
    'Subtotal': 'Subtotale',
    'Tracked discreet US shipping': 'Spedizione anonima tracciata',
    'Plain unmarked box · Statement: VELOUR WELLNESS CO': 'Scatola anonima · Estratto conto: VELOUR WELLNESS CO',
    'Proceed to checkout': 'Procedi al checkout',
    'Continue shopping': 'Continua lo shopping',
    'Free': 'Gratis',
    'Calculated at checkout': 'Calcolata al checkout',
    'Remove': 'Rimuovi',
    'Included automatically': 'Inclusa automaticamente',
    'Bag-only companion price': 'Prezzo speciale carrello',
    'Unlocks free US shipping and your satin pouch.': 'Sblocca la spedizione gratuita e la pochette in raso.',
    'Lipstick-sized, at the bag-only price.': 'Formato rossetto, al prezzo riservato al carrello.',
    '+ Add': '+ Aggiungi',
    'Free discreet US shipping and complimentary satin pouch unlocked.': 'Spedizione anonima gratuita e pochette in raso sbloccate.',
    'Discreet US Checkout': 'Checkout Discreto',
    'Contact and delivery': 'Contatti e consegna',
    'Plain unmarked brown box · Free Discreet Tracked Shipping + satin pouch from $75.': 'Scatola anonima · Spedizione tracciata gratuita + pochette in raso da $75.',
    'Plain unmarked box · Free discreet US shipping + satin pouch from $75.': 'Scatola anonima · Spedizione tracciata gratuita + pochette in raso da $75.',
    'Shipping details': 'Dettagli di spedizione',
    'Email address *': 'Indirizzo email *',
    'First name *': 'Nome *',
    'Last name *': 'Cognome *',
    'Street address (US) *': 'Indirizzo *',
    'House number and street name': 'Via e numero civico',
    'City *': 'Città *',
    'State *': 'Provincia / Stato *',
    'ZIP *': 'CAP *',
    'Promo or creator code (optional)': 'Codice promo o creator (opzionale)',
    'Apply': 'Applica',
    'Live checkout opening soon': 'Checkout live in arrivo a breve',
    'Complete discreet order': 'Completa ordine discreto',
    'Your order': 'Il tuo ordine',
    'Shipping': 'Spedizione',
    'Total (USD)': 'Totale (USD)',
    'Total (EUR)': 'Totale (EUR)',
    'Prices shown in EUR (rounded live rate).': 'Prezzi in EUR (cambio reale arrotondato).',
    'Total': 'Totale',
    'Free Discreet Tracked Shipping': 'Spedizione Discreta Tracciata Gratuita',
    'Free Discreet Tracked Shipping ($0.00)': 'Spedizione Discreta Tracciata Gratuita ($0.00)',
    'Free Discreet Tracked Shipping over $75': 'Spedizione Discreta Gratuita da $75',
    '30-day unopened returns · 1-year replacement warranty ·': 'Resi sigillati 30 giorni · Garanzia 1 anno ·',
    'Browse all eight': 'Scopri tutti e otto',
    'Your bag is empty.': 'Il tuo carrello è vuoto.',

    // /testers/ page
    'Try Velour. Share your experience.': 'Prova Velour. Racconta la tua esperienza.',
    'Apply to join': 'Candidati ora',
    'Two ways to join.': 'Due modi per partecipare.',
    'Product tester': 'Product tester',
    'A complimentary sample if you are selected': 'Un campione gratuito se vieni selezionata',
    'No social following needed': 'Nessun seguito social richiesto',
    'No purchase, and never any pressure to be positive': 'Nessun acquisto e mai alcuna pressione a lasciare recensioni positive',
    'Velour creator': 'Velour creator',
    'Samples and early access': 'Campioni e accesso anticipato',
    'Your own referral link and code': 'Il tuo link referral e codice personale',
    '20% commission on eligible referred sales': '20% di commissione sulle vendite idonee generate',
    'What happens next.': 'Come funziona.',
    'Apply': 'Candidati',
    'Tell us a little about yourself. Pick tester, creator, or both.': 'Raccontaci qualcosa di te. Scegli tester, creator o entrambi.',
    'Receive': 'Ricevi',
    'If you are selected, your sample arrives in a plain box.': 'Se selezionata, il campione arriva in una scatola anonima.',
    'Share': 'Condividi',
    'Send private feedback, or publish your own content and earn 20%.': 'Invia un feedback privato oppure pubblica i tuoi contenuti e guadagna il 20%.',
    'Join the next wave.': 'Unisciti alla prossima selezione.',
    'We ask for a shipping address only after selection. We never share or sell it.': 'Chiediamo l\'indirizzo di spedizione solo dopo la selezione. Non lo condividiamo né vendiamo mai.',
    'Country *': 'Paese *',
    'Program track *': 'Percorso *',
    'Product Tester (no following needed)': 'Product Tester (nessun seguito richiesto)',
    'Velour Creator (20% commission)': 'Velour Creator (20% commissione)',
    'Both Tester & Creator': 'Entrambi (Tester e Creator)',
    'Social profile URL (TikTok / Instagram / YouTube) *': 'URL profilo social (TikTok / Instagram / YouTube) *',
    'Short introduction (optional)': 'Breve presentazione (opzionale)',
    'Anything you would like us to know': 'Tutto ciò che vuoi raccontarci',
    'I confirm I am at least 18 years of age.': 'Confermo di avere almeno 18 anni.',
    'Send my application': 'Invia candidatura',
    'Online form opens at launch': 'Modulo online attivo al lancio',
    'Opening soon': 'In arrivo',
    'e.g. Elena': 'es. Giulia',
    'e.g. United States': 'es. Italia',

    // /guides/ & /care/
    'Velour guides.': 'Le guide Velour.',
    'Honest answers on sensations, plain-box US delivery, setup, and daily care.': 'Risposte chiare su sensazioni, spedizione anonima, primo utilizzo e cura quotidiana.',
    'Read guide': 'Leggi la guida',
    'All guides': 'Tutte le guide',
    'Common questions.': 'Domande frequenti.',
    'More guides.': 'Altre guide.',
    'Sensation guide': 'Guida sensazioni',
    'Privacy & delivery': 'Privacy e consegna',
    'Buying guide': 'Guida alla scelta',
    'Owner manual': 'Manuale d\'uso',
    'Air-Pulse vs. Vibration: How Each Sensation Feels': 'Impulsi d\'aria vs. Vibrazione: come si sente ogni sensazione',
    'Air-Pulse vs. Vibration': 'Impulsi d\'aria vs. Vibrazione',
    'A plain-English look at soft air waves, steady classic rumble, and dual-control massagers.': 'Uno sguardo semplice a morbide onde d\'aria, vibrazione classica e massaggiatori a doppio controllo.',
    'Find your match': 'Trova il tuo modello',
    'How air-pulse feels': 'Come si sentono gli impulsi d\'aria',
    'How steady vibration feels': 'Come si sente la vibrazione costante',
    'When a dual massager makes sense': 'Quando scegliere un modello doppio',
    'Which sensation is easiest for a first-time buyer?': 'Quale sensazione è più semplice per iniziare?',
    'Can I control both sides separately on a dual massager?': 'Posso controllare entrambi i lati separatamente su un modello doppio?',
    'What outer finish do Velour devices have?': 'Che finitura esterna hanno i dispositivi Velour?',
    'Discreet US Shipping & Neutral Billing Explained': 'Spedizione discreta ed estratto conto neutro spiegati bene',
    'Discreet US Shipping & Billing': 'Spedizione discreta e fatturazione',
    'What the outside box looks like, what appears on your card statement, and how US delivery works.': 'Com\'è la scatola esterna, cosa compare sull\'estratto conto e come funziona la consegna.',
    'See outside & inside the box': 'Guarda esterno e interno della scatola',
    'Outside the box: zero logos, zero hints': 'Fuori dalla scatola: zero loghi, zero indizi',
    'On your bank or card statement': 'Sul tuo estratto conto bancario o carta',
    'US shipping rates & complimentary satin pouch': 'Tariffe di spedizione e pochette in raso in omaggio',
    'What exact name appears on my bank statement?': 'Quale nome esatto compare sull\'estratto conto?',
    'When is US shipping free?': 'Quando la spedizione è gratuita?',
    'What if an order arrives damaged or I change my mind?': 'E se un ordine arriva danneggiato o cambio idea?',
    'Picking Your First Massager: Palm-Sized vs. Dual vs. Travel': 'Scegliere il primo massaggiatore: palmo vs. doppio vs. viaggio',
    'Picking Your First Massager': 'Scegliere il primo massaggiatore',
    'How to match size, grip, and controls to your nightstand, carry-on, or partner routine.': 'Come abbinare formato, impugnatura e comandi al tuo comodino, bagaglio a mano o routine di coppia.',
    'Try the 10-second matcher': 'Prova il matcher in 10 secondi',
    'Palm-sized air-pulse: Velvet Pebble ($59)': 'Impulsi d\'aria nel palmo: Velvet Pebble ($59)',
    'Two sensations in one: Duo Curve ($89)': 'Due sensazioni in uno: Duo Curve ($89)',
    'Lipstick-sized travel & hands-free options': 'Formato rossetto da viaggio e opzioni a mani libere',
    'How does the $19 Rouge Mini bag companion work?': 'Come funziona Rouge Mini a $19 nel carrello?',
    'Which starter unlocks free US shipping on its own?': 'Quale modello sblocca subito la spedizione gratuita?',
    'Is there a warranty on every model?': 'C\'è una garanzia su tutti i modelli?',
    'Care, First-Use Setup & Safe Storage': 'Cura, primo utilizzo e conservazione sicura',
    'Care & First-Use Setup': 'Cura e primo utilizzo',
    'General care, cleaning, storage, and following the model-specific setup instructions enclosed in your box.': 'Pulizia generale, conservazione e istruzioni specifiche per il tuo modello incluse nella confezione.',
    '1. First-use charging & power setup': '1. Prima ricarica e accensione',
    '2. Model controls & power steps': '2. Comandi del modello e accensione',
    '3. Cleaning & safe storage': '3. Pulizia e conservazione sicura',
    'My new massager does not turn on right out of the box — what should I check?': 'Il massaggiatore nuovo non si accende subito: cosa controllo?',
    'Can I use any phone or laptop charger?': 'Posso usare qualsiasi caricatore di telefono o laptop?',
    'What lubricant is safe with a soft matte finish?': 'Quale lubrificante è sicuro con la finitura opaca morbida?',
    'Use water-based lubricants only. Avoid oil-based or silicone-based lubricants, which can damage the soft matte surface.': 'Usa solo lubrificanti a base d\'acqua. Evita formule oleose o non a base d\'acqua che possono rovinare la finitura opaca morbida.',

    // /go/ link-in-bio hub
    'One tap. No sign-up.': 'Un tocco. Nessuna registrazione.',
    '10% off your first order': '10% di sconto sul primo ordine',
    'Copy': 'Copia',
    'Copied': 'Copiato',
    'Type at checkout': 'Inserisci al checkout',
    'Saw one in a video?': 'Ne hai visto uno in un video?',
    'What your roommate sees.': 'Cosa vede il tuo coinquilino.',
    'No logo. No product name.': 'Nessun logo. Nessun nome del prodotto.',
    'What your card statement says': 'Cosa compare sull\'estratto conto',
    '30 days to return it unopened and sealed': '30 giorni per il reso se sigillato',
    'Defect in the first year? We replace it': 'Difettoso nel primo anno? Lo sostituiamo',
    'More on the box and billing': 'Scopri di più su scatola e addebito',
    'The private club.': 'Il club privato.',
    'New pieces, codes and night-one tips on Telegram.': 'Nuovi modelli, codici sconto e consigli su Telegram.',
    'Join on Telegram': 'Entra su Telegram',
    'New to this? Read the short guides': 'Prima volta? Leggi le guide brevi',
    'Adults 18+ only ·': 'Solo adulti 18+ ·',
    'Free US shipping + pouch at full price': 'Spedizione gratuita + pochette a prezzo pieno',
    'Regular price': 'Prezzo di listino'
  };

  // Long paragraph exact translations (guides body text)
  var IT_LONG = {
    'Air-pulse devices use a small soft-touch nozzle that moves air gently rather than pressing a spinning motor directly against the skin. Level one starts light and builds gradually, which makes palm-sized models like Velvet Pebble ($59) popular with first-time buyers.':
      'I dispositivi ad aria usano un piccolo beccuccio morbido che muove l\'aria con delicatezza invece di premere un motore diretto sulla pelle. Il livello uno parte leggero e cresce gradualmente, rendendo modelli da palmo come Velvet Pebble ($59) amatissimi da chi inizia.',
    'Classic vibration delivers a direct, familiar hum through the head or tip. Travel shapes like Rouge Mini ($29 solo, or $19 as a bag companion) and cordless wands like Aura Mini Wand focus on steady, predictable patterns.':
      'La vibrazione classica offre un ritmo diretto e familiare dalla testina o dalla punta. Formati da viaggio come Rouge Mini ($29 da solo, o $19 aggiunto nel carrello) e wand senza fili come Aura Mini Wand puntano su ritmi costanti e intuitivi.',
    'If you cannot decide between air waves and rhythmic tapping or vibration, dual-motor pieces such as Duo Curve ($89) and Velvet 2-in-1 give each sensation its own button so you can run one alone or layer both together.':
      'Se non sai scegliere tra onde d\'aria e tapping o vibrazione, i modelli a doppio motore come Duo Curve ($89) e Velvet 2-in-1 danno a ogni sensazione un pulsante dedicato per usarne una sola o combinarle.',
    'Velvet Pebble ($59) is our simplest starting point: soft air pulses, one simple button, and a palm-sized grip.':
      'Velvet Pebble ($59) è il punto di partenza più semplice: morbidi impulsi d\'aria, un solo pulsante e formato da palmo.',
    'Yes. Duo Curve and Velvet 2-in-1 have separate controls so you can adjust each sensation on its own.':
      'Sì. Duo Curve e Velvet 2-in-1 hanno controlli separati così puoi regolare ogni sensazione in modo indipendente.',
    'Every Velour massager has a smooth, soft matte outer finish (see the enclosed box insert for full material specifications per model). Use water-based lubricants only to protect the matte finish.':
      'Ogni massaggiatore Velour ha una finitura esterna opaca morbida (vedi il foglietto nella confezione per i dettagli specifici del modello). Usa solo lubrificanti a base d\'acqua per proteggerla.',
    'Every US order ships in plain brown cardboard sealed with standard courier tape. There is no brand artwork, no product name, and no itemized slip visible on the outside. Even a roommate or front-desk concierge sees an ordinary parcel.':
      'Ogni ordine parte in cartone marrone anonimo chiuso con normale nastro da corriere. Nessun logo, nessun nome del prodotto e nessuna lista visibile all\'esterno: anche coinquilini o portineria vedono solo un pacco comune.',
    'Your statement displays a clean, neutral studio name: VELOUR WELLNESS CO. Order confirmation and tracking emails are written with neutral subject lines as well.':
      'Sull\'estratto conto compare un nome neutro: VELOUR WELLNESS CO. Anche le email di conferma e tracciamento usano oggetti discreti.',
    'Orders of $75 or more qualify automatically for Free Discreet US Tracked Shipping plus a complimentary Satin Travel Pouch added to your bag at $0. Orders under $75 ship for a flat $5.90.':
      'Gli ordini da $75 in su ottengono automaticamente la spedizione US tracciata anonima gratuita più la pochette da viaggio in raso in omaggio nel carrello a $0. Sotto i $75 la spedizione ha tariffa fissa di $5.90.',
    'Your statement shows VELOUR WELLNESS CO — nothing more.':
      'Sull\'estratto conto compare VELOUR WELLNESS CO — nient\'altro.',
    'Tracked US shipping is free from $75 (with a complimentary satin pouch included). Below $75, flat-rate tracked US shipping is $5.90.':
      'La spedizione US tracciata è gratuita da $75 (con pochette in raso inclusa). Sotto i $75 la tariffa fissa tracciata è $5.90.',
    'Unopened factory-sealed items can be returned within 30 days for a full refund. Every device also carries a 1-year free replacement warranty — email hello@velourwellness.co with your order number.':
      'Gli articoli sigillati possono essere restituiti entro 30 giorni per rimborso completo. Ogni dispositivo include 1 anno di garanzia sostitutiva gratuita — scrivi a hello@velourwellness.co col numero d\'ordine.',
    'Best for first-timers who want zero learning curve. Velvet Pebble sits comfortably in one hand with one simple button and soft air pulses that start light.':
      'Ideale per la prima esperienza senza complicazioni. Velvet Pebble sta comodamente in una mano, con un pulsante singolo e morbidi impulsi d\'aria graduali.',
    'Best if you want range from day one. Duo Curve pairs air-pulse with tapping on separate controls, and clears the $75 threshold on its own for Free Discreet US Shipping and the complimentary Satin Pouch.':
      'Perfetto se vuoi versatilità fin dal primo giorno. Duo Curve unisce impulsi d\'aria e tapping con controlli separati e supera subito i $75 sbloccando spedizione gratuita e pochette in raso.',
    'Rouge Mini ($29 solo, or $19 when paired with another massager in your bag) hides easily in a carry-on or drawer. For hands-free solo or couples wear, explore Whisper Magnetic and app-paired Pulse Wearable in our full shop.':
      'Rouge Mini ($29 da solo, o $19 abbinato a un altro modello nel carrello) si nasconde facilmente in valigia o nel cassetto. Per mani libere o coppia, scopri Whisper Magnetic e Pulse Wearable nello shop.',
    'Add any qualifying full-size massager to your bag and you can add Rouge Mini for $19 (normally $29) in one tap inside the bag drawer.':
      'Aggiungi al carrello un massaggiatore principale e potrai aggiungere Rouge Mini a $19 (invece di $29) con un tocco nel carrello.',
    'Duo Curve ($89) unlocks Free Discreet US Shipping and the complimentary Satin Travel Pouch automatically. Pairing Velvet Pebble ($59) with Rouge Mini ($19) reaches $78 and unlocks both too.':
      'Duo Curve ($89) sblocca automaticamente spedizione gratuita e pochette in raso. Anche Velvet Pebble ($59) + Rouge Mini ($19) arriva a $78 e sblocca entrambi.',
    'Yes. All Velour Wellness devices include a 1-year replacement warranty in a plain unmarked box.':
      'Sì. Tutti i dispositivi Velour Wellness includono 1 anno di garanzia sostitutiva in scatola anonima.',
    'Charging ports, cable style, and power requirements vary by model. Before first use, read and follow the manufacturer charging instructions printed on the enclosed box insert, and avoid high-wattage laptop fast chargers unless the insert specifically approves them.':
      'Porta di ricarica, cavo e specifiche variano per modello. Prima del primo utilizzo leggi le istruzioni di ricarica sul foglietto nella scatola ed evita caricatori rapidi da laptop ad alto wattaggio salvo diversa indicazione.',
    'Button layout, power-on presses, and any travel-lock steps differ across our 8 devices. Review the enclosed manufacturer insert inside your box for the exact button and mode controls for your model.':
      'Pulsanti, accensione ed eventuale blocco viaggio variano tra gli 8 modelli. Consulta il foglietto incluso nella scatola per i comandi esatti del tuo dispositivo.',
    'Follow the cleaning instructions printed inside the box before and after every session. Use water-based lubricants only — avoid oil-based or silicone-based lubricants that can dull a soft matte finish over time. Let the device air-dry completely before storing it alone inside a clean soft pouch, away from direct heat.':
      'Segui le istruzioni di pulizia stampate nella scatola prima e dopo ogni utilizzo. Usa solo lubrificanti a base d\'acqua ed evita formule oleose o non a base d\'acqua che possono opacizzare la superficie. Lascialo asciugare bene all\'aria prima di riporlo nella sua pochette morbida, lontano dal calore.',
    'First follow the charging and power-on steps printed on the manufacturer insert inside your box. If it still does not respond after a full charge, email hello@velourwellness.co with your order number for a free 1-year warranty replacement.':
      'Segui prima i passaggi di ricarica e accensione sul foglietto incluso nella scatola. Se dopo una ricarica completa non risponde ancora, scrivi a hello@velourwellness.co col numero d\'ordine per la sostituzione gratuita in garanzia.',
    "Always check the voltage and power rating printed on your model's box insert before plugging in, and use only a compatible charger matching the manufacturer specification.":
      'Controlla sempre voltaggio e specifiche sul foglietto del tuo modello prima di collegarlo, usando solo un caricatore compatibile.'
  };

  // Dynamic regex rules (English normalized -> Italian)
  var IT_PATTERNS = [
    [/^Shop all (\d+) — from ([\$€][\d.,]+)$/, 'Scopri tutti gli $1 — da $2'],
    [/^All (\d+)$/, 'Tutti gli $1'],
    [/^Free US shipping ([\$€][\d.,]+)\+$/, 'Spedizione gratuita da $1'],
    [/^Save ([\$€][\d.,]+)$/, 'Risparmia $1'],
    [/^Your (.+), factory-sealed$/, 'Il tuo $1, sigillato'],
    [/^A satin pouch on orders of ([\$€][\d.,]+)\+$/, 'Pochette in raso da $1+'],
    [/^From ([\$€][\d.,]+), with a satin pouch included\. Below that, tracked US shipping is ([\$€][\d.,]+)\.$/, 'Da $1, con pochette in raso inclusa. Sotto questa soglia la spedizione tracciata è $2.'],
    [/^Tracked US shipping is ([\$€][\d.,]+) below ([\$€][\d.,]+) and free from ([\$€][\d.,]+) \(with a complimentary satin pouch included\)\.$/, 'Spedizione tracciata $1 sotto $2 e gratuita da $3 (con pochette in raso inclusa).'],
    [/^Follow the care instructions in the box, before and after every use\. Let it dry fully, then keep it in a clean pouch, away from silicone-based lubricants\.$/, 'Segui le istruzioni di pulizia nella scatola prima e dopo ogni uso. Lascialo asciugare bene e riponilo in una pochette pulita, solo con lubrificanti a base d\'acqua.'],
    [/^Customer photos \((\d+)\)$/, 'Foto dei clienti ($1)'],
    [/^All \(([\d,]+)\)$/, function (_, n) { return 'Tutte (' + n.replace(/,/g, '.') + ')'; }],
    [/^With photos \((\d+)\)$/, 'Con foto ($1)'],
    [/^(\d) stars \(([\d,]+)\)$/, function (_, s, n) { return s + ' stelle (' + n.replace(/,/g, '.') + ')'; }],
    [/^Showing (\d+) featured of ([\d,]+) reviews?$/, function (_, a, b) { return 'Mostrando ' + a + ' in evidenza su ' + b.replace(/,/g, '.') + ' recensioni'; }],
    [/^Showing (\d+) matching featured reviews? \(from ([\d,]+) total\)$/, function (_, a, b) { return 'Mostrando ' + a + ' recensioni in evidenza (su ' + b.replace(/,/g, '.') + ' totali)'; }],
    [/^No featured review cards for this filter yet — summary reflects all ([\d,]+) reviews$/, function (_, n) { return 'Nessuna recensione in evidenza per questo filtro — il riepilogo include tutte le ' + n.replace(/,/g, '.') + ' recensioni'; }],
    [/^Show all (\d+) featured reviews$/, 'Mostra tutte le $1 recensioni in evidenza'],
    [/^Based on ([\d,]+) buyer reviews?$/, function (_, n) { return 'Basato su ' + n.replace(/,/g, '.') + ' recensioni'; }],
    [/^([1-5])\.(\d{2})$/, '$1,$2'],
    [/^\((\d{1,3}(?:,\d{3})+)\)$/, function (_, n) { return '(' + n.replace(/,/g, '.') + ')'; }],
    [/^([1-5])\.(\d{2}) \(([\d,]+)\)$/, function (_, a, b, n) { return a + ',' + b + ' (' + n.replace(/,/g, '.') + ')'; }],
    [/^Helpful \($/, 'Utile ('],
    [/^Compare with (.+)$/, 'Confronta con $1'],
    [/^Browse all (\d+) massagers$/, 'Scopri tutti gli $1 massaggiatori'],
    [/^See (.+)$/, 'Scopri $1'],
    [/^Your bag \($/, 'Carrello ('],
    [/^Complimentary over ([\$€][\d.,]+)$/, 'In omaggio da $1'],
    [/^Free discreet US shipping \+ satin pouch over ([\$€][\d.,]+)$/, 'Spedizione anonima gratuita + pochette in raso da $1'],
    [/^You're ([\$€][\d.,]+) away from free discreet US shipping \+ a complimentary satin pouch\.$/, 'Ti mancano $1 per la spedizione anonima gratuita + pochette in raso in omaggio.'],
    [/^The ([\$€][\d.,]+) companion price is available when you add one through an eligible bag offer\.$/, 'Il prezzo speciale di $1 è disponibile aggiungendolo dall\'offerta nel carrello.'],
    [/^([\$€][\d.,]+) as a bag add-on$/, '$1 aggiunto nel carrello'],
    [/^Just ([\$€][\d.,]+) added to another piece$/, 'Solo $1 se aggiunto a un altro modello'],
    [/^([\$€][\d.,]+) tracked US shipping$/, 'Spedizione tracciata $1'],
    [/^Free from ([\$€][\d.,]+) after codes, satin pouch included$/, 'Gratuita da $1 dopo i codici, pochette in raso inclusa'],
    [/^Standard Discreet US Shipping \(([\$€][\d.,]+)\)$/, 'Spedizione Discreta Standard ($1)'],
    [/^Standard Discreet Shipping \(([\$€][\d.,]+)\)$/, 'Spedizione Discreta Standard ($1)'],
    [/^Qty (\d+)$/, 'Qtà $1'],
    [/^Qty (\d+) · Complimentary over ([\$€][\d.,]+)$/, 'Qtà $1 · In omaggio da $2'],
    [/^Qty (\d+) · Bag companion price$/, 'Qtà $1 · Prezzo speciale carrello'],
    [/^Code ([A-Z0-9_-]+) applied \(10% off\)\.$/, 'Codice $1 applicato (10% di sconto).'],
    [/^Creator code ([A-Z0-9_-]+) applied \(10% off\)\.$/, 'Codice creator $1 applicato (10% di sconto).'],
    [/^For adults aged 18 and over\. Personal wellness devices, not medical equipment\. © (\d{4}) Velour Wellness\. All rights reserved\.$/, 'Riservato ai maggiori di 18 anni. Dispositivi personali di benessere, non dispositivi sanitari. © $1 Velour Wellness. Tutti i diritti riservati.'],
    [/^Get a sample\. Tell us honestly\. Approved creators earn$/, 'Ricevi un campione. Raccontaci sinceramente com\'è andata. I creator approvati guadagnano'],
    [/^20% commission$/, '20% di commissione'],
    [/^on eligible sales\.$/, 'sulle vendite idonee.'],
    [/^I accept the$/, 'Accetto la'],
    [/^and understand gifted samples require honest disclosure, never forced positive reviews\.$/, 'e accetto che i campioni omaggio richiedono trasparenza sincera, mai recensioni positive forzate.'],
    [/^Your bank statement will show$/, 'Sull\'estratto conto comparirà'],
    [/^\. Ships in a plain unmarked brown box\.$/, '. Spedito in una scatola marrone anonima.'],
    [/^Preview mode — live card checkout opens shortly\. No payment is taken or order saved here\. Questions\? Email$/, 'Modalità anteprima — il checkout live con carta aprirà a breve. Nessun pagamento viene addebitato qui. Domande? Scrivi a'],
    [/^Preview mode — online applications open with our live store\. Apply now by emailing$/, 'Modalità anteprima — le candidature online aprono col lancio dello store. Candidati ora scrivendo a'],
    [/^Preview mode — email signup opens with our live store\. Join our private Telegram drops below or email$/, 'Modalità anteprima — l\'iscrizione email apre col lancio dello store. Unisciti al canale Telegram privato qui sotto o scrivi a'],
    [/^(\d+) out of 5 stars$/, '$1 su 5 stelle'],
    [/^Jump to ([\d.]+) out of 5 stars from ([\d,]+) customer reviews$/, 'Vai a $1 su 5 stelle da $2 recensioni clienti'],
    [/^, (.+)$/, ', $1'],
    [/^items\. Open your bag$/, 'articoli. Apri il carrello'],
    [/^Slide (\d+)$/, 'Slide $1'],
    [/^Quote (\d+)$/, 'Citazione $1'],
    [/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}), (\d{4})$/, function (_, m, d, y) {
      var map = { Jan: 'gen', Feb: 'feb', Mar: 'mar', Apr: 'apr', May: 'mag', Jun: 'giu', Jul: 'lug', Aug: 'ago', Sep: 'set', Oct: 'ott', Nov: 'nov', Dec: 'dic' };
      return d + ' ' + (map[m] || m.toLowerCase()) + ' ' + y;
    }]
  ];

  // SVG comic text words in papercut-demos.php
  var IT_SVG_WORDS = {
    'NO DIRECT CONTACT': 'ZERO CONTATTO',
    'NOT LIPSTICK': 'NON È UN ROSSETTO',
    'MY LITTLE SECRET': 'IL MIO SEGRETO',
    'TEASE': 'STUZZA',
    'GO DEEPER': 'PIÙ A FONDO',
    'YOU': 'TU',
    'THEM': 'LUI / LEI'
  };

  function translateText(raw, lang, cur) {
    var targetCur = cur || currentCur;
    var out = raw;
    if (lang === 'it') {
      var trimmed = norm(raw);
      if (trimmed) {
        var translated = IT[trimmed] || IT_LONG[trimmed];
        if (!translated) {
          for (var i = 0; i < IT_PATTERNS.length; i++) {
            var rx = IT_PATTERNS[i][0];
            if (rx.test(trimmed)) {
              translated = trimmed.replace(rx, IT_PATTERNS[i][1]);
              break;
            }
          }
        }
        if (translated) {
          var lead = raw.match(/^\s*/)[0];
          var trail = raw.match(/\s*$/)[0];
          out = lead + translated + trail;
        }
      }
      if (targetCur === 'eur') {
        out = out.replace(/Totale \(USD\)/g, 'Totale (EUR)');
      }
    } else if (targetCur === 'eur') {
      out = localizeRegionInEn(out, targetCur);
    }
    if (targetCur === 'eur') {
      out = convertPricesInText(out, targetCur);
    }
    return out;
  }

  // Lossless caches (WeakMap so detached nodes GC automatically)
  var origTextMap = new WeakMap();
  var origAttrMap = new WeakMap();
  var origTitle = document.title;

  function isSkippedNode(node) {
    var p = node.parentElement;
    if (!p) return true;
    var tag = p.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CODE' || tag === 'PRE') return true;
    if (p.closest && p.closest('svg, [data-vw-no-i18n], [data-vw-rev-text], [data-vw-rev-title], [data-vw-lb-title], [data-vw-lb-body], [data-vw-rev-tr-bar]')) return true;
    return false;
  }

  function applyDomLang(scope, lang, optsPreserveReviews) {
    var ctx = scope || document;
    var target = lang || currentLang;
    var targetCur = currentCur;

    // 1. Walk text nodes losslessly (translates EN->IT and converts USD->EUR rounded)
    var rootNode = (ctx === document && document.body) ? document.body : ctx;
    if (rootNode) {
      var walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT, null);
      var node;
      while ((node = walker.nextNode())) {
        if (isSkippedNode(node)) continue;
        var val = node.nodeValue;
        if (!val || !val.trim()) continue;
        if (!origTextMap.has(node)) {
          origTextMap.set(node, val);
        }
        var base = origTextMap.get(node);
        var next = (target === 'it' || targetCur === 'eur') ? translateText(base, target, targetCur) : base;
        if (node.nodeValue !== next) node.nodeValue = next;
      }

      // 1b. Reconcile exact (regular - sale) savings in .vw-price-row AND sticky .vw-buybar-prices so math always matches displayed prices
      var priceRows = rootNode.querySelectorAll ? rootNode.querySelectorAll('.vw-price-row, .vw-buybar-prices') : [];
      for (var pr = 0; pr < priceRows.length; pr++) {
        var row = priceRows[pr];
        var nowEl = row.querySelector('.vw-price-now, .vw-buybar-now');
        var delEl = row.querySelector('del');
        var saveEl = row.querySelector('.vw-price-save, .vw-buybar-save');
        if (!nowEl || !delEl || !saveEl) continue;
        var nowNum = parseFloat(String(nowEl.textContent || '').replace(/[^\d.]/g, ''));
        var delNum = parseFloat(String(delEl.textContent || '').replace(/[^\d.]/g, ''));
        if (isFinite(nowNum) && isFinite(delNum) && delNum > nowNum) {
          var diff = Math.round(delNum - nowNum);
          var sym = targetCur === 'eur' ? '\u20AC' : '$';
          var expectedSave = (target === 'it' ? 'Risparmia ' : 'Save ') + sym + diff;
          if (saveEl.textContent !== expectedSave) saveEl.textContent = expectedSave;
        }
      }

      // 2. Attributes (placeholder, aria-label, data-vw-note)
      var attrEls = rootNode.querySelectorAll ? rootNode.querySelectorAll('[placeholder], [aria-label], [data-vw-note]') : [];
      for (var i = 0; i < attrEls.length; i++) {
        var el = attrEls[i];
        if (el.closest && el.closest('[data-vw-no-i18n], [data-vw-rev-tr-bar]')) continue;
        var saved = origAttrMap.get(el);
        if (!saved) {
          saved = {};
          ['placeholder', 'aria-label', 'data-vw-note'].forEach(function (a) {
            if (el.hasAttribute(a)) saved[a] = el.getAttribute(a);
          });
          origAttrMap.set(el, saved);
        }
        Object.keys(saved).forEach(function (a) {
          var origVal = saved[a];
          var nextVal = (target === 'it' || targetCur === 'eur') ? translateText(origVal, target, targetCur) : origVal;
          if (el.getAttribute(a) !== nextVal) el.setAttribute(a, nextVal);
        });
      }

      // 3. Papercut SVG comic tags
      var svgTexts = rootNode.querySelectorAll ? rootNode.querySelectorAll('svg text.pc-word') : [];
      for (var j = 0; j < svgTexts.length; j++) {
        var st = svgTexts[j];
        if (!origTextMap.has(st)) origTextMap.set(st, st.textContent);
        var origW = origTextMap.get(st);
        var trW = target === 'it' ? (IT_SVG_WORDS[norm(origW)] || origW) : origW;
        if (st.textContent !== trW) st.textContent = trW;
      }
    }

    // 4. Sync language toggle buttons, flag triggers & popover labels
    var LOC_META = {
      en: { name: 'English', both: 'Language and currency', language: 'Language', currency: 'Currency' },
      it: { name: 'Italiano', both: 'Lingua e valuta', language: 'Lingua', currency: 'Valuta' }
    };
    var locMeta = LOC_META[target] || LOC_META.en;
    var btns = document.querySelectorAll('[data-vw-lang-opt]');
    for (var b = 0; b < btns.length; b++) {
      var code = btns[b].getAttribute('data-vw-lang-opt');
      var active = code === target;
      btns[b].setAttribute('aria-pressed', active ? 'true' : 'false');
      btns[b].classList.toggle('is-active', active);
    }

    // 4b. Sync currency toggle buttons
    var cbtns = document.querySelectorAll('[data-vw-cur-opt]');
    for (var cb = 0; cb < cbtns.length; cb++) {
      var ccode = cbtns[cb].getAttribute('data-vw-cur-opt');
      var cactive = ccode === targetCur;
      cbtns[cb].setAttribute('aria-pressed', cactive ? 'true' : 'false');
      cbtns[cb].classList.toggle('is-active', cactive);
    }

    // 4c. Sync flag icon & accessible labels on locale triggers/groups
    var flagUses = document.querySelectorAll('[data-vw-loc-flag]');
    for (var fu = 0; fu < flagUses.length; fu++) {
      flagUses[fu].setAttribute('href', '#vw-f-' + target);
    }
    var locGroups = document.querySelectorAll('[data-vw-loc-label]');
    for (var lg = 0; lg < locGroups.length; lg++) {
      var lk = locGroups[lg].getAttribute('data-vw-loc-label');
      if (locMeta[lk]) locGroups[lg].setAttribute('aria-label', locMeta[lk]);
    }
    var locTriggers = document.querySelectorAll('[data-vw-loc-trigger]');
    for (var lt = 0; lt < locTriggers.length; lt++) {
      locTriggers[lt].setAttribute('aria-label', locMeta.both + ': ' + locMeta.name + ', ' + targetCur.toUpperCase());
    }

    // 5. Sync document.title
    if (ctx === document) {
      if (!root._vwOrigTitle) root._vwOrigTitle = origTitle;
      var baseTitle = root._vwOrigTitle || document.title;
      if (target === 'it') {
        document.title = baseTitle
          .replace(/Which one fits you\?/g, 'Quale fa per te?')
          .replace(/Guides — Discreet Shipping, Sensations & Care/g, 'Guide — Spedizione discreta, sensazioni e cura')
          .replace(/Checkout — Velour Wellness/g, 'Checkout — Velour Wellness')
          .replace(/Your Bag — Velour Wellness/g, 'Il tuo carrello — Velour Wellness');
      } else {
        document.title = baseTitle;
      }
    }

    // 6. Sync multilingual review whisper bars, default-translated state & native-first ordering
    syncAllReviews(ctx, target, !!optsPreserveReviews);
  }

  /* =========================================================================
     Multilingual Reviews — Whisper Bar, Default-Translated & Native-First Order
     ========================================================================= */
  var TR_UI = {
    en: {
      from: {
        it: 'Translated from Italian',
        fr: 'Translated from French',
        es: 'Translated from Spanish',
        de: 'Translated from German',
        pt: 'Translated from Portuguese'
      },
      name: {
        it: 'Italian',
        fr: 'French',
        es: 'Spanish',
        de: 'German',
        pt: 'Portuguese'
      },
      orig: 'Show original',
      tr: 'Translate',
      allOrig: 'Show originals',
      allTr: 'Translate all'
    },
    it: {
      from: {
        en: "Tradotto dall'inglese",
        fr: 'Tradotto dal francese',
        es: 'Tradotto dallo spagnolo',
        de: 'Tradotto dal tedesco',
        pt: 'Tradotto dal portoghese'
      },
      name: {
        en: 'Inglese',
        fr: 'Francese',
        es: 'Spagnolo',
        de: 'Tedesco',
        pt: 'Portoghese'
      },
      orig: 'Vedi originale',
      tr: 'Traduci',
      allOrig: 'Mostra originali',
      allTr: 'Traduci tutte'
    }
  };

  var pageTrDict = {};

  function loadPageReviewDict(ctx) {
    var scripts = (ctx || document).querySelectorAll ? (ctx || document).querySelectorAll('script[data-vw-review-tr]') : [];
    for (var i = 0; i < scripts.length; i++) {
      try {
        var parsed = JSON.parse(scripts[i].textContent || '{}');
        if (parsed && typeof parsed === 'object') {
          Object.keys(parsed).forEach(function (k) { pageTrDict[k] = parsed[k]; });
        }
      } catch (e) {}
    }
  }

  function langLabel(code, uiLang) {
    var info = LANG_NAMES[code];
    if (!info) return String(code || '').toUpperCase();
    return info[uiLang] || info.native;
  }

  function getTranslationForItem(el, targetLang) {
    var id = el.getAttribute('data-vw-rev-id');
    if (id && pageTrDict[id] && pageTrDict[id][targetLang]) {
      return pageTrDict[id][targetLang];
    }
    var attr = el.getAttribute('data-vw-tr-' + targetLang);
    if (attr) {
      try { return JSON.parse(attr); } catch (e) {}
    }
    return null;
  }

  function applyReviewItemState(el, translated, uiLang) {
    var revLang = (el.getAttribute('data-vw-rev-lang') || 'en').toLowerCase();
    var titleEl = el.querySelector('[data-vw-rev-title]');
    var bodyEl = el.querySelector('[data-vw-rev-text]');
    var bar = el.querySelector('[data-vw-rev-tr-bar]');

    // Capture true original native text once
    if (titleEl && el._vwOrigTitle === undefined) el._vwOrigTitle = titleEl.textContent;
    if (bodyEl && el._vwOrigBody === undefined) el._vwOrigBody = bodyEl.textContent;

    var tr = getTranslationForItem(el, uiLang);
    var sameLang = (revLang === uiLang);
    var canTranslate = !sameLang && !!(tr && (tr.body || tr.title));

    var isTranslated = !!translated && canTranslate;
    el.setAttribute('data-vw-translated', isTranslated ? '1' : '0');

    var isQuoteWrap = bodyEl && bodyEl.tagName === 'BLOCKQUOTE';
    var isMiniQuote = bodyEl && bodyEl.classList.contains('vw-mini-rev-quote');
    function formatBody(txt) {
      if (isQuoteWrap || isMiniQuote) return '\u201C' + txt + '\u201D';
      return txt;
    }

    var shownLang = isTranslated ? uiLang : revLang;
    if (isTranslated) {
      if (titleEl && tr.title) {
        titleEl.textContent = convertPricesInText(tr.title, currentCur);
        titleEl.setAttribute('lang', shownLang);
      }
      if (bodyEl && tr.body) {
        bodyEl.textContent = formatBody(convertPricesInText(tr.body, currentCur));
        bodyEl.setAttribute('lang', shownLang);
      }
    } else {
      if (titleEl && el._vwOrigTitle !== undefined) {
        titleEl.textContent = convertPricesInText(el._vwOrigTitle, currentCur);
        titleEl.setAttribute('lang', shownLang);
      }
      if (bodyEl && el._vwOrigBody !== undefined) {
        bodyEl.textContent = convertPricesInText(el._vwOrigBody, currentCur);
        bodyEl.setAttribute('lang', shownLang);
      }
    }

    if (bar) {
      var ui = TR_UI[uiLang] || TR_UI.en;
      if (sameLang) {
        bar.setAttribute('data-state', 'native');
        bar.removeAttribute('hidden');
      } else if (!canTranslate) {
        bar.setAttribute('data-state', 'untranslatable');
        bar.removeAttribute('hidden');
        var uFlag = bar.querySelector('[data-vw-rev-flag]');
        var uLbl = bar.querySelector('[data-vw-rev-tr-label]');
        if (uFlag) uFlag.setAttribute('href', '#vw-f-' + revLang);
        if (uLbl) uLbl.textContent = (ui.name && ui.name[revLang]) || langLabel(revLang, uiLang);
      } else {
        bar.setAttribute('data-state', isTranslated ? 'translated' : 'original');
        bar.removeAttribute('hidden');
        var flagUse = bar.querySelector('[data-vw-rev-flag]');
        var lblEl = bar.querySelector('[data-vw-rev-tr-label]');
        var btn = bar.querySelector('[data-vw-rev-tr-btn]');
        if (flagUse) flagUse.setAttribute('href', '#vw-f-' + revLang);
        if (lblEl) {
          lblEl.textContent = isTranslated
            ? ((ui.from && ui.from[revLang]) || (uiLang === 'it' ? ('Tradotto da ' + langLabel(revLang, 'it')) : ('Translated from ' + langLabel(revLang, 'en'))))
            : ((ui.name && ui.name[revLang]) || langLabel(revLang, uiLang));
        }
        if (btn) {
          btn.setAttribute('aria-pressed', isTranslated ? 'true' : 'false');
          btn.textContent = isTranslated ? ui.orig : ui.tr;
        }
      }
    }
  }

  function itemRank(el, fallback) {
    var r = parseInt(el.getAttribute('data-vw-rank'), 10);
    if (!isNaN(r)) return r;
    el.setAttribute('data-vw-rank', String(fallback));
    return fallback;
  }

  function sortNativeFirst(items, uiLang) {
    return items.slice().sort(function (a, b) {
      var aNat = (a.getAttribute('data-vw-rev-lang') || 'en').toLowerCase() === uiLang ? 0 : 1;
      var bNat = (b.getAttribute('data-vw-rev-lang') || 'en').toLowerCase() === uiLang ? 0 : 1;
      if (aNat !== bNat) return aNat - bNat;
      return itemRank(a, 0) - itemRank(b, 0);
    });
  }

  // Opus v10.7.0 #reviews Top-6 ordering: N N N / T N T (4 native + 2 diverse-language translated),
  // followed by remaining native reviews, then remaining international reviews (never sorted by stars).
  function sortFullReviews(items, uiLang) {
    var sorted = items.slice().sort(function (a, b) { return itemRank(a, 0) - itemRank(b, 0); });
    var nat = [];
    var intl = [];
    for (var i = 0; i < sorted.length; i++) {
      var rl = (sorted[i].getAttribute('data-vw-rev-lang') || 'en').toLowerCase();
      if (rl === uiLang) nat.push(sorted[i]);
      else intl.push(sorted[i]);
    }
    var seen = {};
    var top = [];
    var pattern = 'NNNTNT';
    for (var p = 0; p < pattern.length; p++) {
      var wantNat = pattern.charAt(p) === 'N';
      var pool = wantNat ? (nat.length ? nat : intl) : (intl.length ? intl : nat);
      if (!pool.length) break;
      var pickIdx = 0;
      if (pool === intl) {
        for (var k = 0; k < intl.length; k++) {
          var kl = (intl[k].getAttribute('data-vw-rev-lang') || 'en').toLowerCase();
          if (!seen[kl]) { pickIdx = k; break; }
        }
      }
      var picked = pool.splice(pickIdx, 1)[0];
      var pl = (picked.getAttribute('data-vw-rev-lang') || 'en').toLowerCase();
      seen[pl] = true;
      top.push(picked);
    }
    return top.concat(nat, intl);
  }

  function reorderReviewContainers(ctx, uiLang) {
    var rootNode = ctx || document;
    if (!rootNode.querySelectorAll) return;

    // 1. Home #testimonials, PDP #pdp-testimonials, and buy-box [data-vw-mini-rev]: native first
    var nativeSelectors = ['#testimonials .vw-tcards', '#pdp-testimonials .vw-tcards', '[data-vw-mini-rev] .vw-mini-rev-slides'];
    for (var s = 0; s < nativeSelectors.length; s++) {
      var containers = rootNode.querySelectorAll(nativeSelectors[s]);
      for (var c = 0; c < containers.length; c++) {
        var box = containers[c];
        var kids = Array.prototype.slice.call(box.children).filter(function (el) {
          return el.hasAttribute && el.hasAttribute('data-vw-rev-item');
        });
        if (kids.length < 2) continue;
        for (var r = 0; r < kids.length; r++) itemRank(kids[r], r);
        var ordered = sortNativeFirst(kids, uiLang);
        for (var o = 0; o < ordered.length; o++) {
          box.appendChild(ordered[o]);
          if (ordered[o].hasAttribute('data-vw-mini-slide')) {
            ordered[o].setAttribute('data-vw-mini-slide', String(o));
            ordered[o].hidden = o !== 0;
          }
        }
      }
    }

    // 2. PDP #reviews full list: N N N / T N T top 6, then remaining native, then remaining international
    var revLists = rootNode.querySelectorAll('#reviews [data-vw-reviews-list]');
    for (var l = 0; l < revLists.length; l++) {
      var list = revLists[l];
      var initialShow = parseInt(list.getAttribute('data-initial-show'), 10) || 6;
      var cards = Array.prototype.slice.call(list.children).filter(function (el) {
        return el.hasAttribute && el.hasAttribute('data-vw-rev-item');
      });
      if (!cards.length) continue;
      for (var cr = 0; cr < cards.length; cr++) itemRank(cards[cr], cr);
      var orderedCards = sortFullReviews(cards, uiLang);
      for (var ci = 0; ci < orderedCards.length; ci++) {
        var card = orderedCards[ci];
        list.appendChild(card);
        if (ci >= initialShow) {
          card.setAttribute('data-vw-rev-extra', '');
          card.classList.add('is-extra');
        } else {
          card.removeAttribute('data-vw-rev-extra');
          card.classList.remove('is-extra');
          card.hidden = false;
          card.style.display = '';
        }
      }
    }

    try {
      document.dispatchEvent(new CustomEvent('vw:reviewsordered', { detail: { lang: uiLang } }));
    } catch (e) {}
  }

  function syncTranslateAllButton(ctx, uiLang) {
    var allBtn = (ctx || document).querySelector ? (ctx || document).querySelector('[data-vw-translate-all]') : null;
    if (!allBtn) return;
    var items = (ctx || document).querySelectorAll('#reviews [data-vw-rev-item]');
    var translatable = 0;
    var translated = 0;
    for (var i = 0; i < items.length; i++) {
      var rl = (items[i].getAttribute('data-vw-rev-lang') || 'en').toLowerCase();
      if (rl !== uiLang && getTranslationForItem(items[i], uiLang)) {
        translatable++;
        if (items[i].getAttribute('data-vw-translated') === '1') translated++;
      }
    }
    var anyOn = translated > 0;
    var ui = TR_UI[uiLang] || TR_UI.en;
    allBtn.hidden = translatable === 0;
    allBtn.setAttribute('aria-pressed', anyOn ? 'true' : 'false');
    allBtn.classList.toggle('is-active', anyOn);
    allBtn.textContent = anyOn ? ui.allOrig : ui.allTr;
  }

  function syncAllReviews(ctx, uiLang, preserveExisting) {
    loadPageReviewDict(ctx);
    var items = (ctx || document).querySelectorAll ? (ctx || document).querySelectorAll('[data-vw-rev-item]') : [];
    for (var i = 0; i < items.length; i++) {
      var wantTr = preserveExisting ? (items[i].getAttribute('data-vw-translated') === '1') : true;
      applyReviewItemState(items[i], wantTr, uiLang);
    }
    if (!preserveExisting) {
      reorderReviewContainers(ctx, uiLang);
    }
    syncTranslateAllButton(ctx, uiLang);
    // If lightbox is currently open, re-sync it too
    var lb = document.querySelector('#vw-review-lightbox');
    if (lb && lb.open && lb._vwActiveEntry) {
      var lbTr = preserveExisting ? !!lb._vwLbTranslated : true;
      syncLightboxReview(lb, lb._vwActiveEntry, lbTr, lb._vwSourceCard || null);
    }
  }

  function syncLightboxReview(lightbox, entry, translated, sourceCard) {
    if (!lightbox || !entry) return;
    lightbox._vwActiveEntry = entry;
    if (sourceCard !== undefined) lightbox._vwSourceCard = sourceCard;
    var uiLang = currentLang;
    var revLang = (entry.lang || 'en').toLowerCase();
    var tr = entry.tr && entry.tr[uiLang];
    var sameLang = (revLang === uiLang);
    var canTranslate = !sameLang && !!(tr && (tr.body || tr.title));
    var isTr = (translated === undefined ? true : !!translated) && canTranslate;
    lightbox._vwLbTranslated = isTr;

    var titleEl = lightbox.querySelector('[data-vw-lb-title]');
    var bodyEl = lightbox.querySelector('[data-vw-lb-body]');
    var shownLang = isTr ? uiLang : revLang;
    if (titleEl) {
      var tVal = convertPricesInText(isTr && tr.title ? tr.title : (entry.title || ''), currentCur);
      titleEl.textContent = tVal;
      titleEl.setAttribute('lang', shownLang);
      titleEl.hidden = !tVal;
    }
    if (bodyEl) {
      var bVal = convertPricesInText(isTr && tr.body ? tr.body : (entry.body || ''), currentCur);
      bodyEl.textContent = bVal;
      bodyEl.setAttribute('lang', shownLang);
      bodyEl.hidden = !bVal;
    }

    var bar = lightbox.querySelector('[data-vw-lb-tr-bar]');
    if (!bar) return;
    var ui = TR_UI[uiLang] || TR_UI.en;
    if (sameLang) {
      bar.setAttribute('data-state', 'native');
      bar.removeAttribute('hidden');
      return;
    }
    if (!canTranslate) {
      bar.setAttribute('data-state', 'untranslatable');
      bar.removeAttribute('hidden');
      var uFlag = bar.querySelector('[data-vw-rev-flag]');
      var uLbl = bar.querySelector('[data-vw-rev-tr-label]');
      if (uFlag) uFlag.setAttribute('href', '#vw-f-' + revLang);
      if (uLbl) uLbl.textContent = (ui.name && ui.name[revLang]) || langLabel(revLang, uiLang);
      return;
    }
    bar.setAttribute('data-state', isTr ? 'translated' : 'original');
    bar.removeAttribute('hidden');
    var flagUse = bar.querySelector('[data-vw-rev-flag]');
    var lblEl = bar.querySelector('[data-vw-rev-tr-label]');
    var btn = bar.querySelector('[data-vw-lb-tr-btn]');
    if (flagUse) flagUse.setAttribute('href', '#vw-f-' + revLang);
    if (lblEl) {
      lblEl.textContent = isTr
        ? ((ui.from && ui.from[revLang]) || (uiLang === 'it' ? ('Tradotto da ' + langLabel(revLang, 'it')) : ('Translated from ' + langLabel(revLang, 'en'))))
        : ((ui.name && ui.name[revLang]) || langLabel(revLang, uiLang));
    }
    if (btn) {
      btn.setAttribute('aria-pressed', isTr ? 'true' : 'false');
      btn.textContent = isTr ? ui.orig : ui.tr;
    }
  }

  // Flag popover state management (shared by Storefront header & /go/)
  function getOpenLocTrigger() {
    return document.querySelector('[data-vw-loc-trigger][aria-expanded="true"]');
  }
  function setLocPopover(trig, open) {
    if (!trig) return;
    trig.setAttribute('aria-expanded', open ? 'true' : 'false');
    var popId = trig.getAttribute('aria-controls');
    var pop = popId ? document.getElementById(popId) : null;
    if (pop) pop.hidden = !open;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var open = getOpenLocTrigger();
      if (open) {
        setLocPopover(open, false);
        open.focus();
      }
    }
  });
  document.addEventListener('focusout', function (e) {
    var open = getOpenLocTrigger();
    if (!open) return;
    var box = open.closest('[data-vw-loc]');
    if (box && box.contains(e.target) && e.relatedTarget && !box.contains(e.relatedTarget)) {
      setLocPopover(open, false);
    }
  });

  // Delegated click handlers (bound ONCE)
  document.addEventListener('click', function (e) {
    var openLoc = getOpenLocTrigger();

    // 0. Flag popover trigger
    var locTrig = e.target && e.target.closest ? e.target.closest('[data-vw-loc-trigger]') : null;
    if (locTrig) {
      e.preventDefault();
      if (openLoc && openLoc !== locTrig) setLocPopover(openLoc, false);
      setLocPopover(locTrig, locTrig !== openLoc);
      return;
    }

    // 1. Header popover / mobile / footer / /go/ language switcher button
    var langBtn = e.target && e.target.closest ? e.target.closest('[data-vw-lang-opt]') : null;
    if (langBtn) {
      e.preventDefault();
      var want = langBtn.getAttribute('data-vw-lang-opt');
      if (openLoc && openLoc.closest('[data-vw-loc]') && openLoc.closest('[data-vw-loc]').contains(langBtn)) {
        setLocPopover(openLoc, false);
        openLoc.focus();
      }
      if (SUPPORTED[want] && want !== currentLang) {
        setLang(want);
      }
      return;
    }

    // 1b. Header popover / mobile / footer / /go/ currency switcher button (keeps popover open!)
    var curBtn = e.target && e.target.closest ? e.target.closest('[data-vw-cur-opt]') : null;
    if (curBtn) {
      e.preventDefault();
      var wantCur = curBtn.getAttribute('data-vw-cur-opt');
      if (SUPPORTED_CUR[wantCur] && wantCur !== currentCur) {
        setCur(wantCur, true);
      }
      return;
    }

    // Close open locale popover on outside click
    if (openLoc) {
      var locBox = openLoc.closest('[data-vw-loc]');
      if (!locBox || !locBox.contains(e.target)) {
        setLocPopover(openLoc, false);
      }
    }

    // 2. Single-review 1-tap translate button
    var trBtn = e.target && e.target.closest ? e.target.closest('[data-vw-rev-tr-btn]') : null;
    if (trBtn) {
      e.preventDefault();
      var item = trBtn.closest('[data-vw-rev-item]');
      if (!item) return;
      var wasTr = item.getAttribute('data-vw-translated') === '1';
      applyReviewItemState(item, !wasTr, currentLang);
      syncTranslateAllButton(document, currentLang);
      return;
    }

    // 3. Bulk "Show originals / Translate all" button in #reviews toolbar
    var allBtn = e.target && e.target.closest ? e.target.closest('[data-vw-translate-all]') : null;
    if (allBtn) {
      e.preventDefault();
      var turnOn = allBtn.getAttribute('aria-pressed') !== 'true';
      var items = document.querySelectorAll('#reviews [data-vw-rev-item]');
      for (var i = 0; i < items.length; i++) {
        applyReviewItemState(items[i], turnOn, currentLang);
      }
      syncTranslateAllButton(document, currentLang);
      return;
    }

    // 4. Lightbox 1-tap translate button (also syncs back to source card!)
    var lbBtn = e.target && e.target.closest ? e.target.closest('[data-vw-lb-tr-btn]') : null;
    if (lbBtn) {
      e.preventDefault();
      var lb = document.querySelector('#vw-review-lightbox');
      if (lb && lb._vwActiveEntry) {
        var nextLbState = !lb._vwLbTranslated;
        syncLightboxReview(lb, lb._vwActiveEntry, nextLbState);
        if (lb._vwSourceCard) {
          applyReviewItemState(lb._vwSourceCard, nextLbState, currentLang);
          syncTranslateAllButton(document, currentLang);
        }
      }
    }
  });

  function setCur(cur, pin) {
    if (!SUPPORTED_CUR[cur]) return;
    currentCur = cur;
    persistCur(cur, pin !== false);
    root.setAttribute('data-vw-cur', cur);
    applyDomLang(document, currentLang, true);
    try {
      document.dispatchEvent(new CustomEvent('vw:currencychange', { detail: { cur: cur } }));
    } catch (e) {}
  }

  function setLang(lang) {
    if (!SUPPORTED[lang]) return;
    currentLang = lang;
    persistLang(lang);
    root.setAttribute('data-vw-lang', lang);
    root.setAttribute('lang', lang);
    var curChanged = false;
    if (!isCurPinned()) {
      var autoCur = (lang === 'it' || isEuroLocale()) ? 'eur' : 'usd';
      if (autoCur !== currentCur) {
        currentCur = autoCur;
        root.setAttribute('data-vw-cur', currentCur);
        curChanged = true;
      }
    }
    applyDomLang(document, lang, false);
    try {
      document.dispatchEvent(new CustomEvent('vw:langchange', { detail: { lang: lang } }));
      if (curChanged) {
        document.dispatchEvent(new CustomEvent('vw:currencychange', { detail: { cur: currentCur } }));
      }
    } catch (e) {}
  }

  // Public API
  window.VWCurrency = {
    get: function () { return currentCur; },
    set: function (c) { setCur(c, true); },
    symbol: function () { return currentCur === 'eur' ? '\u20AC' : '$'; },
    rate: function () { return currentCur === 'eur' ? EUR_RATE : 1; },
    convertAmount: function (usd) { return currentCur === 'eur' ? convertUsdToEur(usd) : Number(usd || 0); },
    format: formatMoney,
    convertText: function (s) { return convertPricesInText(s, currentCur); }
  };

  window.VWLang = {
    get: function () { return currentLang; },
    set: setLang,
    t: function (str) { return translateText(str, currentLang, currentCur); },
    langName: function (code) { return langLabel(code, currentLang); },
    apply: function (scope) {
      if (scope === document) root._vwOrigTitle = document.title;
      applyDomLang(scope || document, currentLang, false);
    },
    syncLightbox: function (lb, entry, sourceCard) {
      var initTr = true;
      if (sourceCard && sourceCard.hasAttribute('data-vw-translated')) {
        initTr = sourceCard.getAttribute('data-vw-translated') === '1';
      }
      syncLightboxReview(lb, entry, initTr, sourceCard || null);
    }
  };
  window.VWApplyLang = window.VWLang.apply;

  // Apply immediately when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      root._vwOrigTitle = document.title;
      applyDomLang(document, currentLang);
    });
  } else {
    root._vwOrigTitle = document.title;
    applyDomLang(document, currentLang);
  }
})();
