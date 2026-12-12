import request from '@/utils/request'

export function listType(query) {
  return request({ url: '/system/dict/type/list', method: 'get', params: query })
}
export function addType(data) {
  return request({ url: '/system/dict/type', method: 'post', data })
}
export function updateType(data) {
  return request({ url: '/system/dict/type', method: 'put', data })
}
export function delType(dictId) {
  return request({ url: `/system/dict/type/${dictId}`, method: 'delete' })
}
export function listData(query) {
  return request({ url: '/system/dict/data/list', method: 'get', params: query })
}
