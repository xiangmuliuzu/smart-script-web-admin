import test from 'node:test'
import assert from 'node:assert/strict'
import { reviewListTargetType } from '../src/utils/reviewQuery.js'

test('作品页签只查 work 目标，视频记录不会混入', () => {
  assert.equal(reviewListTargetType('work'), 'work')
})

test('视频页签只查 video 目标', () => {
  assert.equal(reviewListTargetType('video'), 'video')
})

test('分镜页签由分镜专用查询处理，不带 targetType', () => {
  assert.equal(reviewListTargetType('storyboard'), '')
})
