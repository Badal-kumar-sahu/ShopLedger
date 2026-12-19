var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function orderFixture() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function customerFixture() {
  return {
    nextSettlementId: 505,
    settlements: [],
    customers: [{
      id: 1,
      name: 'Meera',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }]
  };
}

test('CURRENT BEHAVIOUR: orders sort chronologically', function () {
  var result = orders.list(orderFixture());
  assert.deepEqual(result.map(function (order) { return order.id; }), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: date picker range uses chronological dates', function () {
  var result = orders.list(orderFixture(), { from: '2022-01-01', to: '2022-02-28' });
  assert.deepEqual(result.map(function (order) { return order.id; }), [2]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns day-first dates', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 28/12/2021 '), '28/12/2021');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey('not a date'), 'not a date');
});

test('CURRENT BEHAVIOUR: numeric settlement updates balance', function () {
  var db = customerFixture();
  var result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement updates the numeric total', function () {
  var db = customerFixture();
  var result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected', function () {
  [0, -500].forEach(function (amount) {
    var db = customerFixture();
    var result = ledger.recordSettlement(db, 1, amount);
    assert.equal(result.ok, false);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected', function () {
  var db = customerFixture();
  var result = ledger.recordSettlement(db, 1, 'abc');
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('orders sort and filter by chronological date', function () {
  var db = orderFixture();
  function ids(filters) {
    return orders.list(db, filters).map(function (order) { return order.id; });
  }
  assert.deepEqual(ids(), [1, 2, 3]);
  assert.deepEqual(ids({ from: '2022-01-01', to: '2022-02-28' }), [2]);
  assert.deepEqual(ids({ from: '2022-01-30', to: '2022-03-15' }), [1, 2]);
  assert.deepEqual(ids({ to: '2021-12-28' }), [3]);
});

test('settlements use numeric amounts and reject invalid values', function () {
  [500, '500'].forEach(function (amount) {
    var db = customerFixture();
    var result = ledger.recordSettlement(db, 1, amount);
    assert.equal(result.ok, true);
    assert.equal(db.customers[0].totalSettled, 1700);
    assert.equal(db.customers[0].balance, 732.01);
    assert.equal(db.settlements[0].amount, 500);
  });
  [0, -500, 'abc', '', '   ', null, false, Infinity, NaN].forEach(function (amount) {
    var db = customerFixture();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});
