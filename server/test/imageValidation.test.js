const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidImageBuffer, isValidImageData } = require('../src/utils/imageValidation');

test('recognizes JPG, PNG, and WebP image signatures', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00]);
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const webp = Buffer.from('RIFF0000WEBP', 'ascii');

  assert.equal(isValidImageBuffer(jpeg), true);
  assert.equal(isValidImageBuffer(png), true);
  assert.equal(isValidImageBuffer(webp), true);
  assert.equal(isValidImageBuffer(Buffer.from('not an image')), false);
  assert.equal(isValidImageBuffer('not a buffer'), false);
});

test('preserves validation for legacy base64 report photos', () => {
  const pngData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/yJ8AAAAASUVORK5CYII=';

  assert.equal(isValidImageData(pngData), true);
  assert.equal(isValidImageData('data:image/png;base64,Zm9v'), false);
});
