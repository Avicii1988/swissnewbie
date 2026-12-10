// SwissNewbie Private - budget calculator and two-stage private enquiry (all /private pages).
(function () {
  'use strict';
  var calc = window.PVCalc;
  var fmt = function (n) { return 'CHF ' + Math.round(n).toLocaleString('de-CH').replace(/[’’]/g, "'"); };
  var num = function (v) { var s = String(v || '').replace(/[\s'’,]/g, ''); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };
  var page = location.pathname;
  function track(name) { try { window.va && window.va('event', { name: name, data: { page: page } }); } catch (e) {} }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  // ---------- calculator ----------
  var KEYS = ['ownShare', 'interest', 'maintenance', 'ltvThreshold', 'amortYears', 'incomeShare', 'baseline', 'transferRate'];
  var p1 = function (n) { return (Math.round(n * 100) / 100).toString(); };
  document.querySelectorAll('form.pv-calc-form').forEach(function (f) {
    var out = f.querySelector('.pv-result');
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var inp = { price: num(f.elements.price.value), ownFunds: num(f.elements.own.value), income: num(f.elements.income.value), canton: f.elements.canton.value };
      var a = {};
      KEYS.forEach(function (k) {
        var v = String(f.elements['a_' + k].value).trim().replace(',', '.');
        a[k] = v === '' ? NaN : Number(v);
      });
      if (String(f.elements.a_incomeShare.value).trim() === '33.33') a.incomeShare = 100 / 3; // the one-third rule, exactly
      var err = f.querySelector('.pv-err');
      var r = calc && calc.calculate(inp, a);
      if (!r) { err.textContent = 'Please enter price, own funds and gross income in CHF, and keep every assumption a plain number.'; out.hidden = true; return; }
      err.textContent = '';
      var A = r.assumptions;
      var body = out.querySelector('.pv-result-body');
      body.textContent = '';
      body.appendChild(el('span', 'pv-label-ind', 'Indicative only - not financial advice'));
      var v1 = el('p', 'pv-verdict');
      v1.appendChild(el('span', r.ownFundsOk ? 'ok' : 'no', r.ownFundsOk ? 'Own funds: sufficient under your assumptions. ' : 'Own funds: shortfall of ' + fmt(r.shortfall) + ' under your assumptions. '));
      v1.appendChild(el('span', r.affordable ? 'ok' : 'no', r.affordable ? 'Affordability: within the income rule (estimate).' : 'Affordability: above the income rule (estimate).'));
      body.appendChild(v1);
      var dl = el('dl');
      [['Required own funds (' + p1(A.ownShare) + '% of price)', fmt(r.requiredOwnFunds)],
       ['of which at least from non-pension assets (half)', fmt(r.minNonPension)],
       ['Mortgage (price - own funds)', fmt(r.mortgage)],
       ['Imputed interest (' + p1(A.interest) + '% of mortgage)', fmt(r.interest)],
       ['Maintenance (' + p1(A.maintenance) + '% of price)', fmt(r.maintenance)],
       ['Amortisation (share above ' + p1(A.ltvThreshold) + '% over ' + p1(A.amortYears) + ' years)', fmt(r.amortisation)],
       ['Imputed annual housing cost', fmt(r.annualCost)],
       ['Income limit (' + p1(A.incomeShare) + '% of gross income)', fmt(r.incomeLimit)]].forEach(function (row) {
        dl.appendChild(el('dt', '', row[0])); dl.appendChild(el('dd', '', row[1]));
      });
      body.appendChild(dl);
      body.appendChild(el('h3', '', 'Closing-cost estimate (your assumptions)'));
      var cl = el('dl');
      [['Notary / land register / mortgage note (' + p1(A.baseline) + '% assumed)', fmt(r.closingBaseline)],
       ['Transfer tax or levy (' + p1(A.transferRate) + '% entered)', r.transferIncluded ? fmt(r.closingTransfer) : 'not included'],
       ['Estimated closing costs', fmt(r.closingTotal)]].forEach(function (row) {
        cl.appendChild(el('dt', '', row[0])); cl.appendChild(el('dd', '', row[1]));
      });
      body.appendChild(cl);
      var note = el('p', 'pv-note');
      if (r.cantonUrl) {
        note.appendChild(document.createTextNode('This calculator contains no cantonal rates. For ' + r.cantonName + ': check with the canton tax office - '));
        var link = el('a', '', 'official website of the canton'); link.href = r.cantonUrl; link.rel = 'noopener'; note.appendChild(link);
        note.appendChild(document.createTextNode('.'));
      } else note.textContent = 'This calculator contains no cantonal rates: check the transfer tax and land-register fees with the canton tax office.';
      body.appendChild(note);
      out.hidden = false;
    });
  });

  // ---------- private enquiry ----------
  var M = {
    name: 'Please enter your first name.', email: 'Please enter a valid email address.',
    choose: 'Please choose an option.', regions: 'Please choose at least one region.',
    sending: 'Sending …', limited: 'Too many requests in a short time. Please try again later.',
    error: 'Sorry, that did not work. Please try again later or write to info@swissnewbie.ch.'
  };
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function post(data) {
    return fetch('/api/buyer-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, ok: r.ok && j && j.ok === true, id: j && j.id }; }); });
  }
  function mark(f, name, msg) {
    var w = f.querySelector('[data-f="' + name + '"]'); if (!w) return;
    w.classList.toggle('pv-invalid', !!msg);
    var e = w.querySelector('.pv-err'); if (e) e.textContent = msg || '';
  }
  document.querySelectorAll('.pv-enquiry').forEach(function (box) {
    var f1 = box.querySelector('form.pv-enq-1'), f2 = box.querySelector('form.pv-enq-2'), done = box.querySelector('.pv-finished');
    var source = f1.getAttribute('data-source'), id = null;
    function busy(f, on, label) { var b = f.querySelector('button[type=submit]'); b.disabled = on; if (label) b.textContent = label; }
    f1.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var data = { stage: 1, firstName: f1.elements.firstName.value.trim(), email: f1.elements.email.value.trim(),
        consent: f1.elements.consent.checked, website: f1.elements.website.value, source: source };
      var bad = false;
      mark(f1, 'firstName', data.firstName ? '' : M.name); bad = bad || !data.firstName;
      var eok = EMAIL.test(data.email); mark(f1, 'email', eok ? '' : M.email); bad = bad || !eok;
      var st = f1.querySelector('.pv-status'); st.textContent = ''; st.className = 'pv-status';
      if (bad) { var first = f1.querySelector('.pv-invalid input'); if (first) first.focus(); return; }
      var label = f1.querySelector('button[type=submit]').textContent;
      busy(f1, true, M.sending);
      post(data).then(function (res) {
        if (res.ok && res.id) {
          id = res.id;
          track('private_enquiry_stage1');
          f1.hidden = true;
          f2.querySelector('.pv-greet').textContent = 'Thank you, ' + data.firstName + '. Your enquiry has been received.';
          f2.hidden = false;
          var h = f2.querySelector('[tabindex="-1"]'); if (h) h.focus();
        } else { st.textContent = res.status === 429 ? M.limited : M.error; st.className = 'pv-status err'; busy(f1, false, label); }
      }).catch(function () { st.textContent = M.error; st.className = 'pv-status err'; busy(f1, false, label); });
    });
    f2.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var radio = function (n) { var c = f2.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ''; };
      var regions = [].slice.call(f2.querySelectorAll('input[name="regions"]:checked')).map(function (c) { return c.value; });
      var data = { stage: 2, id: id, budget: radio('budget'), regions: regions, timeline: radio('timeline'), financing: radio('financing'),
        message: f2.elements.message.value.trim(), website: f2.elements.website.value, source: source };
      var bad = false;
      ['budget', 'timeline', 'financing'].forEach(function (n) { mark(f2, n, data[n] ? '' : M.choose); bad = bad || !data[n]; });
      mark(f2, 'regions', regions.length ? '' : M.regions); bad = bad || !regions.length;
      var st = f2.querySelector('.pv-status'); st.textContent = ''; st.className = 'pv-status';
      if (bad) return;
      var label = f2.querySelector('button[type=submit]').textContent;
      busy(f2, true, M.sending);
      post(data).then(function (res) {
        if (res.ok) { track('private_enquiry_stage2'); f2.hidden = true; done.hidden = false; done.focus(); }
        else { st.textContent = res.status === 429 ? M.limited : M.error; st.className = 'pv-status err'; busy(f2, false, label); }
      }).catch(function () { st.textContent = M.error; st.className = 'pv-status err'; busy(f2, false, label); });
    });
  });
})();
