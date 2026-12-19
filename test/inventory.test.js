var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'SKU-1', name: 'Rice', hsn: '1006', price: 640, stock: stock, reserved: reserved };
}

function line(p, qty) {
  return { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: qty };
}

test('CURRENT BEHAVIOUR: check accepts the last sellable unit', function () {
  var p = product(1, 0);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [line(p, 1)]).ok, true);
  assert.equal(inventory.check([p], [line(p, 2)]).ok, false);
  assert.equal(inventory.check([p], [line(p, 0)]).ok, true);
});

test('CURRENT BEHAVIOUR: reserved units reduce sellable stock', function () {
  var p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [line(p, 1)]).ok, true);
  assert.equal(inventory.check([p], [line(p, 2)]).ok, false);
  assert.equal(inventory.check([p], [line(p, 0)]).ok, true);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock once', function () {
  var p = product(4, 3);
  var items = [line(p, 1)];
  var db = { products: [p], orders: [{ id: 1001, status: 'pending', items: items }] };
  assert.deepEqual([p.stock, p.reserved], [4, 3]);
  inventory.reserve(db.products, items);
  assert.deepEqual([p.stock, p.reserved], [3, 3]);
  assert.equal(orders.cancel(db, 1001, 'test').ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual([p.stock, p.reserved], [4, 3]);
  assert.equal(orders.cancel(db, 1001, 'again').ok, false);
  assert.deepEqual([p.stock, p.reserved], [4, 3]);
});

test('sellable stock can be purchased exactly but not exceeded', function () {
  var p = product(4, 3);
  assert.equal(inventory.check([p], [line(p, 1)]).ok, true);
  assert.equal(inventory.check([p], [line(p, 2)]).ok, false);
  assert.equal(inventory.check([p], [line(p, 1), line(p, 1)]).ok, false);
  var q = product(4, 1);
  assert.equal(inventory.check([q], [line(q, 1), line(q, 2)]).ok, true);
});

test('cancelling restores deducted stock exactly once', function () {
  var p = product(4, 3);
  var items = [line(p, 1)];
  var db = { products: [p], orders: [{ id: 1001, status: 'pending', items: items }] };
  assert.equal(inventory.check(db.products, items).ok, true);
  inventory.reserve(db.products, items);
  assert.deepEqual([p.stock, p.reserved], [3, 3]);
  assert.equal(orders.cancel(db, 1001, 'test').ok, true);
  assert.deepEqual([p.stock, p.reserved], [4, 3]);
  assert.equal(orders.cancel(db, 1001, 'again').ok, false);
  assert.deepEqual([p.stock, p.reserved], [4, 3]);
});
