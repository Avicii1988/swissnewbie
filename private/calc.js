// SwissNewbie Private - property budget calculator (shared by every /private page).
// Pure logic, no DOM: used by /private/private.js in the browser and by the tests in node.
//
// Every model input is a visible, editable assumption (indicative standard banking practice,
// not financial advice). No cantonal transfer-tax or land-registry rate is built in: the
// visitor enters the rate their canton confirms. CANTONS only maps a canton to its official
// cantonal website (rates are published per canton only once verified against a current
// official canton source - none at the moment).
(function (root) {
  'use strict';
  var DEFAULTS = {
    ownShare: 20,        // % of price as own funds
    interest: 5,         // % imputed interest on the mortgage
    maintenance: 1,      // % of price per year
    ltvThreshold: 67,    // % loan-to-value above which the mortgage is amortised
    amortYears: 15,      // years to amortise the share above the threshold
    incomeShare: 100 / 3, // % of gross income the imputed cost may reach (one third)
    baseline: 1,         // % notary / land register / mortgage note (rough assumption)
    transferRate: 0      // % transfer tax or levy - entered by the visitor, 0 = not included
  };
  var CANTONS = {
    AG: { name: 'Aargau', url: 'https://www.ag.ch/' },
    AI: { name: 'Appenzell Innerrhoden', url: 'https://www.ai.ch/' },
    AR: { name: 'Appenzell Ausserrhoden', url: 'https://www.ar.ch/' },
    BE: { name: 'Bern', url: 'https://www.be.ch/' },
    BL: { name: 'Basel-Landschaft', url: 'https://www.baselland.ch/' },
    BS: { name: 'Basel-Stadt', url: 'https://www.bs.ch/' },
    FR: { name: 'Fribourg', url: 'https://www.fr.ch/' },
    GE: { name: 'Geneva', url: 'https://www.ge.ch/' },
    GL: { name: 'Glarus', url: 'https://www.gl.ch/' },
    GR: { name: 'Graubünden', url: 'https://www.gr.ch/' },
    JU: { name: 'Jura', url: 'https://www.jura.ch/' },
    LU: { name: 'Lucerne', url: 'https://www.lu.ch/' },
    NE: { name: 'Neuchâtel', url: 'https://www.ne.ch/' },
    NW: { name: 'Nidwalden', url: 'https://www.nw.ch/' },
    OW: { name: 'Obwalden', url: 'https://www.ow.ch/' },
    SG: { name: 'St. Gallen', url: 'https://www.sg.ch/' },
    SH: { name: 'Schaffhausen', url: 'https://sh.ch/' },
    SO: { name: 'Solothurn', url: 'https://so.ch/' },
    SZ: { name: 'Schwyz', url: 'https://www.sz.ch/' },
    TG: { name: 'Thurgau', url: 'https://www.tg.ch/' },
    TI: { name: 'Ticino', url: 'https://www.ti.ch/' },
    UR: { name: 'Uri', url: 'https://www.ur.ch/' },
    VD: { name: 'Vaud', url: 'https://www.vd.ch/' },
    VS: { name: 'Valais', url: 'https://www.vs.ch/' },
    ZG: { name: 'Zug', url: 'https://www.zg.ch/' },
    ZH: { name: 'Zurich', url: 'https://www.zh.ch/' }
  };
  var r2 = function (n) { return Math.round(n * 100) / 100; };
  var pct = function (v, def, min, max) {
    var n = (v === undefined || v === null || v === '') ? def : Number(v);
    return (isFinite(n) && n >= min && n <= max) ? n : NaN;
  };

  // inputs: { price, ownFunds, income } in CHF, optional canton code (link only);
  // a: assumptions in percent/years (missing -> DEFAULTS). Returns null for invalid input.
  function calculate(inp, a) {
    a = a || {};
    var price = Number(inp && inp.price), own = Number(inp && inp.ownFunds), income = Number(inp && inp.income);
    if (!(price > 0) || !(own >= 0) || !(income > 0)) return null;
    var A = {
      ownShare: pct(a.ownShare, DEFAULTS.ownShare, 0, 100), interest: pct(a.interest, DEFAULTS.interest, 0, 20),
      maintenance: pct(a.maintenance, DEFAULTS.maintenance, 0, 10), ltvThreshold: pct(a.ltvThreshold, DEFAULTS.ltvThreshold, 0, 100),
      amortYears: pct(a.amortYears, DEFAULTS.amortYears, 1, 50), incomeShare: pct(a.incomeShare, DEFAULTS.incomeShare, 1, 100),
      baseline: pct(a.baseline, DEFAULTS.baseline, 0, 10), transferRate: pct(a.transferRate, DEFAULTS.transferRate, 0, 10)
    };
    for (var k in A) if (isNaN(A[k])) return null;
    var requiredOwn = price * A.ownShare / 100;
    var mortgage = Math.max(0, price - own);
    var interest = mortgage * A.interest / 100;
    var maintenance = price * A.maintenance / 100;
    var amortisation = Math.max(0, (mortgage - price * A.ltvThreshold / 100) / A.amortYears);
    var annualCost = interest + maintenance + amortisation;
    var limit = income * A.incomeShare / 100;
    var canton = inp && CANTONS[inp.canton] ? inp.canton : '';
    return {
      assumptions: A,
      requiredOwnFunds: r2(requiredOwn),
      minNonPension: r2(requiredOwn / 2),
      ownFundsOk: own >= requiredOwn,
      shortfall: r2(Math.max(0, requiredOwn - own)),
      mortgage: r2(mortgage),
      interest: r2(interest),
      maintenance: r2(maintenance),
      amortisation: r2(amortisation),
      annualCost: r2(annualCost),
      incomeLimit: r2(limit),
      affordable: annualCost <= limit + 1e-9,
      closingBaseline: r2(price * A.baseline / 100),
      closingTransfer: r2(price * A.transferRate / 100),
      closingTotal: r2(price * (A.baseline + A.transferRate) / 100),
      transferIncluded: A.transferRate > 0,
      canton: canton,
      cantonName: canton ? CANTONS[canton].name : '',
      cantonUrl: canton ? CANTONS[canton].url : ''
    };
  }

  var api = { CANTONS: CANTONS, DEFAULTS: DEFAULTS, calculate: calculate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PVCalc = api;
})(this);
