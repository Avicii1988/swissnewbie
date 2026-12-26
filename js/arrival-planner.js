'use strict';

(function () {
  // Treat date input as a calendar date, not a local midnight or timestamp.
  var min = '1900-01-01';
  var max = '9998-12-31';
  function readDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < min || value > max) return null;
    var parts = value.split('-').map(Number);
    var date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return date.getUTCMonth() + 1 === parts[1] && date.getUTCDate() === parts[2] ? date : null;
  }
  function addDays(date, days) {
    var copy = new Date(date.getTime());
    copy.setUTCDate(copy.getUTCDate() + days);
    return copy;
  }
  function addMonths(date, months) {
    var y = date.getUTCFullYear();
    var m = date.getUTCMonth() + months;
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(last, date.getUTCDate())));
  }
  function datesFor(value) {
    var movedIn = readDate(value);
    if (!movedIn) return null;
    return { 'move-in': movedIn, registration: addDays(movedIn, 14), insurance: addMonths(movedIn, 3), sim: movedIn, bank: addDays(movedIn, 7) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { datesFor: datesFor };
  if (typeof document === 'undefined') return;

  var form = document.getElementById('sn-90-form');
  if (!form) return;
  var day = document.getElementById('sn-90-date');
  var city = document.getElementById('sn-90-city');
  var print = document.getElementById('sn-90-print');
  var status = document.getElementById('sn-90-feedback');
  var fields = ['move-in', 'registration', 'insurance', 'sim', 'bank'];
  var dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

  function update(values) {
    fields.forEach(function (name) {
      var row = document.getElementById('sn-90-' + name);
      var stamp = row.querySelector('time');
      var date = values && values[name];
      row.hidden = !date;
      stamp.textContent = date ? dateFormat.format(date) : '';
      if (date) stamp.dateTime = date.toISOString().slice(0, 10);
      else stamp.removeAttribute('datetime');
    });
    print.disabled = !values;
  }

  function clearPlan() {
    day.setCustomValidity('');
    update(null);
    status.textContent = '';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var values = city.value === 'zurich' && datesFor(day.value);
    if (!values) {
      clearPlan();
      day.setCustomValidity('Enter a valid Zürich move-in date.');
      day.reportValidity();
      return;
    }
    update(values);
    status.textContent = 'Plan ready. Register by ' + dateFormat.format(values.registration) + ' and take out basic health insurance by ' + dateFormat.format(values.insurance) + '. Full checklist below.';
  });
  day.addEventListener('input', clearPlan);
  day.addEventListener('change', clearPlan);
  city.addEventListener('change', clearPlan);
  print.addEventListener('click', function () { if (!print.disabled) window.print(); });
  form.hidden = false;
  status.hidden = false;
  document.getElementById('sn-90-static').hidden = true;
})();
