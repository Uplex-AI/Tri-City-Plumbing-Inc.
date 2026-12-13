import test from 'node:test';
import assert from 'node:assert/strict';
import { URGENCY_OPTIONS, getUrgencyGuide } from './urgency';

test('every urgency option returns shut-off steps and technician checks', () => {
  assert.equal(URGENCY_OPTIONS.length, 5);
  for (const option of URGENCY_OPTIONS) {
    const guide = getUrgencyGuide(option.kind);
    assert.equal(guide.label, option.label);
    assert.ok(guide.shutoff.length >= 2);
    assert.ok(guide.technicianChecks.length >= 3);
    assert.ok(guide.summary.length > 40);
  }
});

test('leak is an emergency and water quality is not', () => {
  assert.equal(getUrgencyGuide('leak').emergency, 'yes');
  assert.match(getUrgencyGuide('leak').summary, /1-888-981-8811/);
  assert.equal(getUrgencyGuide('water_quality').emergency, 'no');
  assert.match(getUrgencyGuide('water_quality').summary, /NOVO/);
  assert.equal(getUrgencyGuide('drain').emergency, 'conditional');
  assert.equal(getUrgencyGuide('sump').emergency, 'conditional');
  assert.match(getUrgencyGuide('hot_water').summary, /gas/i);
});
