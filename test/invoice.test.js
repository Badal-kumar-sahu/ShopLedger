var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

var cases = [
  {
    name: '#1001 mixed 5% and 12% without coupon',
    items: [
      { price: 640, qty: 1, hsn: '1006' },
      { price: 450, qty: 1, hsn: '0405' }
    ],
    coupon: '',
    invoice: { subtotal: 1090, discount: 0, tax: 86, total: 1176, rates: [5, 12] },
    checkout: { subtotal: 1090, discount: 0, tax: 86, total: 1176, rates: [5, 12] }
  },
  {
    name: '#1002 SAVE10',
    items: [
      { price: 640, qty: 1, hsn: '1006' },
      { price: 190, qty: 2, hsn: '1512' }
    ],
    coupon: 'SAVE10',
    invoice: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9, rates: [5, 5] },
    checkout: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9, rates: [5, 5] }
  },
  {
    name: '#1004 SAVE10 capped at 150',
    items: [{ price: 1120, qty: 2, hsn: '1508' }],
    coupon: 'SAVE10',
    invoice: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5, rates: [5] },
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5, rates: [5] }
  },
  {
    name: '#1008 all 18% without coupon',
    items: [
      { price: 140, qty: 1, hsn: '0902' },
      { price: 180, qty: 2, hsn: '2106' }
    ],
    coupon: '',
    invoice: { subtotal: 500, discount: 0, tax: 90, total: 590, rates: [18, 18] },
    checkout: { subtotal: 500, discount: 0, tax: 90, total: 590, rates: [18, 18] }
  }
];

cases.forEach(function (example) {
  test('CURRENT BEHAVIOUR: ' + example.name, function () {
    var figures = invoice.computeInvoiceFigures({ items: example.items, coupon: example.coupon });
    var checkout = pricing.computeTotals(example.items, example.coupon);
    ['subtotal', 'discount', 'tax', 'total'].forEach(function (field) {
      assert.equal(figures[field], example.invoice[field], 'invoice ' + field);
      assert.equal(checkout[field], example.checkout[field], 'checkout ' + field);
    });
    assert.deepEqual(figures.rows.map(function (row) { return row.gstPercent; }), example.invoice.rates);
    assert.deepEqual(checkout.lines.map(function (line) { return line.gstPercent; }), example.checkout.rates);
  });
});

test('invoice matches checkout for capped mixed-slab orders', function () {
  var items = [
    { price: 1120, qty: 2, hsn: '1508' },
    { price: 450, qty: 1, hsn: '0405' }
  ];
  var checkout = pricing.computeTotals(items, 'SAVE10');
  var figures = invoice.computeInvoiceFigures({ items: items, coupon: 'SAVE10' });
  ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total'].forEach(function (field) {
    assert.equal(figures[field], checkout[field], field);
  });
  assert.deepEqual(figures.rows.map(function (row) {
    return [row.gstPercent, row.lineTax];
  }), checkout.lines.map(function (line) {
    return [line.gstPercent, line.tax];
  }));
});
