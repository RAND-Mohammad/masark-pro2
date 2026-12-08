const test = require('node:test');
const assert = require('node:assert/strict');
const projectModule = require('./helpers/project-module.cjs');

// English mirrors the Arabic (right-to-left) styles; Arabic styles stay exactly as written.
const load = projectModule({ 'react-native': { StyleSheet: { create: value => value } } });
const design = load('src/constants/design.ts');
const plain = value => JSON.parse(JSON.stringify(value));

test('English flips right-aligned text and reversed rows; Arabic is untouched', () => {
  const styles = design.createAdaptiveStyles(() => ({
    title: { textAlign: 'right', fontSize: 18 },
    row: { flexDirection: 'row-reverse', alignItems: 'center' },
    input: { textAlign: 'right', writingDirection: 'rtl' },
    centered: { textAlign: 'center' },
    column: { alignItems: 'flex-end' },
    bubbleEn: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
    ltr: { textAlign: 'left', writingDirection: 'ltr' },
  }));
  design.setDesignDirection('rtl');
  assert.deepEqual(plain(styles.title), { textAlign: 'right', fontSize: 18 });
  assert.equal(styles.row.flexDirection, 'row-reverse');
  design.setDesignDirection('ltr');
  assert.deepEqual(plain(styles.title), { textAlign: 'left', fontSize: 18 });
  assert.deepEqual(plain(styles.row), { flexDirection: 'row', alignItems: 'center' });
  assert.deepEqual(plain(styles.input), { textAlign: 'left', writingDirection: 'ltr' });
  assert.equal(styles.centered.textAlign, 'center');
  // Column alignment can mean vertical alignment inside a row, so it is set per screen instead.
  assert.equal(styles.column.alignItems, 'flex-end');
  // Styles written for one language are left alone.
  assert.equal(styles.bubbleEn.flexDirection, 'row-reverse');
  assert.equal(styles.ltr.textAlign, 'left');
  design.setDesignDirection('rtl');
  assert.equal(styles.title.textAlign, 'right');
});

test('shared ui styles follow the language too', () => {
  design.setDesignDirection('ltr');
  assert.equal(design.ui.title.textAlign, 'left');
  assert.equal(design.ui.input.textAlign, 'left');
  assert.equal(design.ui.row.flexDirection, 'row');
  design.setDesignDirection('rtl');
  assert.equal(design.ui.title.textAlign, 'right');
  assert.equal(design.ui.row.flexDirection, 'row-reverse');
});
