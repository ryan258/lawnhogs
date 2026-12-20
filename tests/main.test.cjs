const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
function setup() {
  const make = () => ({ style: {}, attrs: {}, listeners: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(k, fn) { this.listeners[k] = fn; } });
  const container = make(), before = make(), handle = make(), image = make(), events = {};
  container.getBoundingClientRect = () => ({ left: 0, width: 200 });
  const nodes = { baSliderContainer: container, baBeforeWrapper: before, baHandle: handle, baBeforeImg: image };
  const context = { document: { addEventListener() {}, getElementById: id => nodes[id] },
    window: { addEventListener: (k, fn) => { events[k] = fn; } } };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js/main.js'), 'utf8'), context);
  context.initBeforeAfterSlider();
  return { container, before, handle, events };
}
test('pointer and touch drags reach zero and keep the announced value synchronized', () => {
  const h = setup();
  h.container.listeners.mousedown({ clientX: 0 });
  assert.equal(h.before.style.width, '0%');
  assert.equal(h.handle.attrs['aria-valuenow'], '0');
  h.events.mousemove({ clientX: 150 });
  assert.equal(h.before.style.width, '75%');
  assert.equal(h.handle.attrs['aria-valuenow'], '75');
  h.events.mouseup();
  h.container.listeners.touchstart({ touches: [{ clientX: 0 }] });
  assert.equal(h.before.style.width, '0%');
  assert.equal(h.handle.attrs['aria-valuenow'], '0');
  h.events.touchend();
});
test('keyboard adjustments start from the latest pointer value', () => {
  const h = setup();
  h.container.listeners.mousedown({ clientX: 150 });
  h.events.mouseup();
  h.handle.listeners.keydown({ key: 'ArrowLeft' });
  assert.equal(h.before.style.width, '70%');
  assert.equal(h.handle.attrs['aria-valuenow'], '70');
});
