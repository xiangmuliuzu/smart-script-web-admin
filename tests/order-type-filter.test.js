import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { parse } from '@vue/compiler-sfc'
import { computed, ref } from 'vue'

const source = await readFile(new URL('../src/views/trade/AuthOrders.vue', import.meta.url), 'utf8')
const { descriptor } = parse(source)
const setupCode = descriptor.scriptSetup.content.replace(/^import[\s\S]*?from ['"][^'"]+['"]\r?$/gm, '')

const promotionRows = [
  {
    applyId: 70,
    applyNo: 'GF20261210164717881',
    workId: 212,
    workTitle: '律政先锋',
    authorName: '瞿天豪',
    slotType: 'hot',
    slotNo: 3,
    startTime: '2026-12-10 16:47:18',
    endTime: '2026-12-17 16:47:18',
    days: 7,
    amount: 0,
    source: 'admin_grant',
    status: 'paid',
    payStatus: 'paid',
    payTime: '2026-12-10 16:47:18',
    auditBy: 'admin',
    auditTime: '2026-12-10 16:47:18',
    lockExpireAt: null,
    createTime: '2026-12-10 16:47:17'
  }
]

function setup({ orders = { rows: [{ orderId: 9636, orderNo: 'ORD1', orderType: 'direct', status: 'completed' }], total: 1 }, promotions = { rows: promotionRows, total: 1 } } = {}) {
  const calls = { orders: [], promotions: [] }
  const context = {
    ref,
    computed,
    defineOptions: () => {},
    onMounted: () => {},
    ElMessage: { error: () => {}, info: () => {} },
    enumOptions: (type) => {
      if (type === 'order') return [{ value: 'completed', label: '已完成' }]
      if (type === 'orderType') return [{ value: 'inquiry', label: '询盘订单' }, { value: 'quote', label: '报价订单' }, { value: 'direct', label: '直购订单' }]
      if (type === 'promotionStatus') return [{ value: 'pending', label: '待审核' }, { value: 'paid', label: '已支付' }]
      return []
    },
    enumLabel: (type, value) => (type === 'orderType' ? { inquiry: '询盘订单', quote: '报价订单', direct: '直购订单' }[value] || value : value),
    getOrderList: (params) => {
      calls.orders.push(params)
      return Promise.resolve(orders)
    },
    getOrderDetail: () => Promise.resolve({}),
    listPromotionApplications: (params) => {
      calls.promotions.push(params)
      return Promise.resolve(promotions)
    }
  }
  runInNewContext(
    `${setupCode}\nthis.page = { query, list, total, loading, isPromotionView, statusOptions, typeLabel, loadList, handleQuery, handleTypeChange, handleReset, handleDetail, detail }`,
    context
  )
  return { page: context.page, calls }
}

test('订单管理新增订单类型筛选，推广作为独立数据源', () => {
  const template = descriptor.template.content
  assert.match(template, /v-model="query\.orderType"/)
  assert.match(template, /@change="handleTypeChange"/)
  assert.match(template, /<el-option label="推广订单" value="promotion" \/>/)
  // 状态列/状态下拉随数据源切换
  assert.match(template, /:type="row\.isPromotion \? 'promotionStatus' : 'order'"/)
  assert.match(template, /v-for="opt in statusOptions"/)
})

test('默认视图仍走订单接口并把 orderType 传给后端', async () => {
  const { page, calls } = setup()
  await page.loadList()
  assert.equal(calls.promotions.length, 0)
  assert.equal(calls.orders[0].orderType, '')
  assert.equal(page.list.value.length, 1)
  assert.equal(page.typeLabel(page.list.value[0]), '直购订单')
})

test('选直购类型时只筛直购订单', async () => {
  const { page, calls } = setup()
  page.query.value.orderType = 'direct'
  await page.loadList()
  assert.equal(calls.orders[0].orderType, 'direct')
  assert.equal(calls.promotions.length, 0)
})

test('选推广时改走推广申请接口并映射成同一行形态', async () => {
  const { page, calls } = setup()
  page.query.value.orderType = 'promotion'
  page.query.value.orderNo = 'GF20261210164717881'
  await page.loadList()
  assert.equal(calls.orders.length, 0)
  assert.equal(calls.promotions[0].pageNum, 1)
  assert.equal(calls.promotions[0].keyword, 'GF20261210164717881')
  const row = page.list.value[0]
  assert.equal(row.orderNo, 'GF20261210164717881')
  assert.equal(row.status, 'paid')
  assert.equal(row.amountText, '¥0.00')
  assert.equal(row.authorizationTypeLabel, '首页热门精选 第 3 位')
  assert.equal(row.sourceLabel, '运营直上')
  assert.equal(page.typeLabel(row), '推广订单')
  assert.equal(page.total.value, 1)
})

test('切换数据源清空状态，避免带着另一套枚举去查询', async () => {
  const { page, calls } = setup()
  page.query.value.status = 'completed'
  page.query.value.orderType = 'promotion'
  page.handleTypeChange()
  assert.equal(page.query.value.status, '')
  assert.equal(page.query.value.pageNo, 1)
  assert.equal(calls.promotions[0].status, undefined)
  assert.deepEqual(page.statusOptions.value.map((o) => o.label), ['待审核', '已支付'])
})

test('推广单详情直接取行内字段，不请求订单详情', async () => {
  const { page } = setup()
  page.query.value.orderType = 'promotion'
  await page.loadList()
  await page.handleDetail(page.list.value[0])
  assert.equal(page.detail.value.isPromotion, true)
  assert.match(page.detail.value.periodText, /2026-12-10 16:47:18 ~ 2026-12-17 16:47:18（7 天）/)
})
