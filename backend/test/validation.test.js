import assert from 'node:assert/strict';
import test from 'node:test';
import { studentEmail } from '../src/validation.js';

test('student email accepts only the student UISI domain', () => {
  assert.equal(studentEmail('  Nama@Student.UISI.Ac.Id  '), 'nama@student.uisi.ac.id');
  assert.equal(studentEmail('nama@uisi.ac.id'), null);
  assert.equal(studentEmail('nama@example.com'), null);
});
