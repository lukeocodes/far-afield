import { expect, test } from 'vitest'
import { finished, openFrom } from './clear-previews.ts'

test('picks previews whose pull request has closed, and nothing else', () => {
  const names = ['preview-12', 'preview-7', 'preview-12', 'far-afield', 'main', 'production']
  const odd = ['preview-', 'preview-0', 'preview-7x', 'my-preview-7', 'deploy-preview-7', '']
  expect(finished([...names, ...odd], [12])).toEqual(['preview-7'])
  expect(finished(names, [])).toEqual(['preview-12', 'preview-7'])
})

test('won’t guess when it isn’t told which are open', () => {
  expect(openFrom('12 7\n')).toEqual([12, 7])
  expect(openFrom('none')).toEqual([])
  for (const words of [undefined, '', '  ', '12 x', '-1']) expect(() => openFrom(words)).toThrow()
})
