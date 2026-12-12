import { adminV1Request } from '@/utils/request'

const PRODUCT_PREFIX = '/api/v1/admin'

export function getCopyrightAssets(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/assets`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getCopyrightAssetDetail(workId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/assets/${workId}`,
    method: 'get'
  })
}

export function getCopyrightAuthorizationHistory(workId, params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/assets/${workId}/authorization-history`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getCopyrightSealList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/seals`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getCopyrightSealDetail(sealId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/seals/${sealId}`,
    method: 'get'
  })
}

export function getCopyrightSealLogs(sealId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/seals/${sealId}/logs`,
    method: 'get'
  })
}

export function reviewCopyrightSeal(sealId, data) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/seals/${sealId}/review`,
    method: 'post',
    data
  })
}

export function resolveAbnormalCopyrightSeal(sealId, reason) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/seals/${sealId}/resolve-abnormal`,
    method: 'post',
    data: { reason }
  })
}

// 提现审核API
export function getWithdrawList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/withdraw/list`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getWithdrawDetail(withdrawId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/withdraw/${withdrawId}`,
    method: 'get'
  })
}

export function approveWithdraw(withdrawId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/withdraw/${withdrawId}/approve`,
    method: 'post'
  })
}

export function rejectWithdraw(withdrawId, opinion) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/withdraw/${withdrawId}/reject`,
    method: 'post',
    data: { opinion }
  })
}

export function exportWithdrawRecords(params) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/withdraw/export`,
    method: 'post',
    params,
    responseType: 'blob'
  })
}

// 合同管理API
export function getContractList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/contract/list`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function previewContract(contractId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/contract/${contractId}/preview`,
    method: 'get'
  })
}

export function archiveContract(contractId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/contract/${contractId}/archive`,
    method: 'post'
  })
}

// 结算管理 API（与 App 同源 sys_income_settle：列表 / 明细）
export function getSettlementList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/settlement/list`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getSettlementDetail(settlementId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/settlement/${settlementId}`,
    method: 'get'
  })
}

// 个人收益管理（只读：有账户用户 + sys_bill_record 流水）
export function getIncomeAccountList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/income/accounts`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getIncomeAccountDetail(userId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/income/accounts/${userId}`,
    method: 'get'
  })
}

export function getIncomeBillList(userId, params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/income/accounts/${userId}/bills`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

// 电子证书管理API
export function getCopyrightCertList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/cert/list`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getCopyrightCertDetail(certId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/cert/${certId}`,
    method: 'get'
  })
}

export function downloadCopyrightCert(certId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/copyright/cert/${certId}/download`,
    method: 'get',
    responseType: 'blob'
  })
}

// 版权申请管理API
export function getCopyrightApplicationList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/application/list`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getCopyrightApplicationDetail(applyId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/application/${applyId}`,
    method: 'get'
  })
}

// 从配置页提交到第三方API
export function submitApplicationToThirdParty(applyId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/application/submitToApi/${applyId}`,
    method: 'post'
  })
}

// 版权中心配置API
export function getCopyrightCenterConfigList(params) {
  const { pageNo, ...filters } = params || {}
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/config/list`,
    method: 'get',
    params: { ...filters, pageNum: pageNo }
  })
}

export function getCopyrightCenterConfigDetail(configId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/config/${configId}`,
    method: 'get'
  })
}

export function addCopyrightCenterConfig(data) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/config`,
    method: 'post',
    data
  })
}

export function updateCopyrightCenterConfig(data) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/config`,
    method: 'put',
    data
  })
}

// 测试版权中心连接
export function testCopyrightCenterConnection(configId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/config/testConnection/${configId}`,
    method: 'get'
  })
}

// 修改版权中心状态
export function changeCopyrightCenterStatus(data) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/config/changeStatus`,
    method: 'put',
    data
  })
}

/** 第三方消息流水（版权中心配置页抽屉） */
export function getCopyrightThirdPartyMessages(params) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/config/third-party/messages`,
    method: 'get',
    params
  })
}

// 同步单个申请状态
export function syncCopyrightApplicationStatus(applyId) {
  return adminV1Request({
    url: `${PRODUCT_PREFIX}/content/copyright/application/queryStatus/${applyId}`,
    method: 'get'
  })
}

