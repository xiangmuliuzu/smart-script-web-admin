import { adminV1Request as request } from '@/utils/request'

/**
 * A4 用户反馈 API（契约 §4 / §5.5）。
 *
 * 状态机：SUBMITTED -> PROCESSING -> REPLIED/CLOSED，REPLIED -> CLOSED。
 * 列表不返回附件引用；详情才按详情权限返回短时引用。
 */

const PREFIX = '/api/v1/admin'

/** 反馈分页。params: status/category/keyword/beginTime/endTime/pageNum/pageSize */
export function listFeedback(params) {
  return request({ url: `${PREFIX}/feedback`, method: 'get', params })
}

/** 反馈详情（需要 user:feedback:query）。 */
export function getFeedback(feedbackId) {
  return request({ url: `${PREFIX}/feedback/${feedbackId}`, method: 'get' })
}

/**
 * 处理反馈。
 * data: { action: 'ACCEPT'|'REPLY'|'CLOSE', reply?, expectedStatus? }
 * REPLY 时 reply 必填。
 */
export function handleFeedback(feedbackId, data) {
  return request({ url: `${PREFIX}/feedback/${feedbackId}/handle`, method: 'put', data })
}

/**
 * 兑换短时材料令牌，返回一次性访问链接。
 *
 * 令牌来自详情接口的 materialRefs / attachmentRefs；兑换后得到 accessUrl，
 * 页面请求该 URL 即可读到真实材料内容（短时且只能用一次）。
 */
export function redeemMaterialToken(token) {
  return request({ url: `${PREFIX}/material-refs/redeem`, method: 'post', data: { token } })
}
