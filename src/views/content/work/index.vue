<template>
  <PageContainer>
    <PageHeader title="作品管理" description="管理全部作品及其章节；付费推荐请前往「作品推广」页面配置" />

    <el-tabs v-model="activeTab">
      <!-- ============ 全部作品 ============ -->
      <el-tab-pane label="全部作品" name="all">
        <FilterBar @query="handleAllQuery" @reset="handleAllReset">
          <el-form-item>
            <el-input
              v-model="allQuery.title"
              placeholder="作品标题"
              style="width: 180px"
              clearable
              @keyup.enter="handleAllQuery"
            />
          </el-form-item>
          <el-form-item>
            <el-input
              v-model="allQuery.authorName"
              placeholder="作者昵称"
              style="width: 160px"
              clearable
              @keyup.enter="handleAllQuery"
            />
          </el-form-item>
          <el-form-item>
            <el-select v-model="allQuery.status" placeholder="全部状态" style="width: 140px" clearable>
              <el-option label="草稿" value="draft" />
              <el-option label="待审核" value="pending" />
              <el-option label="已通过" value="approved" />
              <el-option label="已驳回" value="rejected" />
              <el-option label="已上架" value="on_shelf" />
              <el-option label="已下架" value="off_shelf" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-select v-model="allQuery.channelId" placeholder="全部频道" style="width: 120px" clearable>
              <el-option label="男频" :value="146" />
              <el-option label="女频" :value="147" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-select v-model="allQuery.tradeType" placeholder="全部交易类型" style="width: 160px" clearable>
              <el-option v-for="t in TRADE_TYPE" :key="t.value" :label="t.label" :value="t.value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-select v-model="allQuery.tagId" placeholder="搜索标签" style="width: 160px" clearable filterable remote
              :remote-method="handleTagSearch" :loading="tagOptionsLoading" @visible-change="open => open && loadTagOptions()">
              <el-option v-for="t in tagOptions" :key="t.tagId" :label="t.tagName" :value="t.tagId" />
            </el-select>
          </el-form-item>
        </FilterBar>

        <TableCard
          v-model:page="allQuery.pageNum"
          v-model:pageSize="allQuery.pageSize"
          :data="allList"
          :loading="allLoading"
          :total="allTotal"
          empty-text="暂无作品数据"
          row-key="workId"
          @page-change="loadAllList"
          @size-change="loadAllList"
        >
          <el-table-column label="封面" width="64">
            <template #default="{ row }">
              <CoverThumb :url="row.cover" />
            </template>
          </el-table-column>
          <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
          <el-table-column label="频道" min-width="84">
            <template #default="{ row }">
              <el-tag v-if="row.channelId === 146" size="small" type="primary">男频</el-tag>
              <el-tag v-else-if="row.channelId === 147" size="small" type="danger">女频</el-tag>
              <el-tag v-else size="small" type="info">未设置</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="authorName" label="作者" min-width="120" show-overflow-tooltip />
          <el-table-column label="上下架" min-width="96">
            <template #default="{ row }">
              <el-tooltip
                :disabled="canToggleStatus(row.status)"
                :content="statusToggleTip(row.status)"
                placement="top"
              >
                <!-- 禁用态 el-switch 不触发事件，需外层 span 承载 tooltip -->
                <span class="status-switch-wrap">
                  <el-switch
                    v-permission="['content:bookstore:edit']"
                    :model-value="row.status === 'on_shelf'"
                    :loading="statusChangingWorkId === row.workId"
                    :disabled="!canToggleStatus(row.status)
                      || (statusChangingWorkId !== null && statusChangingWorkId !== row.workId)"
                    @change="(val) => handleStatusChange(row, val)"
                  />
                </span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column prop="viewCount" label="浏览量" min-width="90" />
          <el-table-column label="状态" min-width="90">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" size="small">
                {{ statusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button
                v-permission="['content:work:query']"
                size="small"
                @click="openDetail(row)"
              >详情</el-button>
              <el-button
                v-permission="['content:work:list']"
                size="small"
                @click="openChapters(row)"
              >章节</el-button>
            </template>
          </el-table-column>
        </TableCard>

        <el-dialog v-model="detailDialog.visible" title="作品详情" width="720px" top="6vh" class="work-detail-dialog">
          <el-descriptions v-loading="detailDialog.loading" :column="2" border label-width="96px">
            <el-descriptions-item label="作品标题" :span="2">{{ detail.title || '—' }}</el-descriptions-item>
            <el-descriptions-item label="作者">{{ detail.authorName || '—' }}</el-descriptions-item>
            <el-descriptions-item label="频道">
              <span v-if="detail.channelId === 146">男频</span>
              <span v-else-if="detail.channelId === 147">女频</span>
              <span v-else>未设置</span>
            </el-descriptions-item>
            <el-descriptions-item label="标签">
              <span v-if="!detail.tags || detail.tags.length === 0">—</span>
              <el-tag
                v-for="tag in detail.tags"
                :key="tag.tagId"
                size="small"
                class="work-tag"
              >{{ tag.tagName }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="价格">{{ detail.price ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="授权定价">
              <template v-if="licenseTierRows.length">
                <div v-for="tier in licenseTierRows" :key="tier.licenseKey">
                  {{ tier.licenseName || tier.licenseKey }}：{{ tier.price ?? '—' }}
                </div>
              </template>
              <span v-else>未设置</span>
            </el-descriptions-item>
            <el-descriptions-item label="交易类型">{{ contentEnumLabel(TRADE_TYPE, detail.tradeType) }}</el-descriptions-item>
            <el-descriptions-item label="作品状态">
              <el-tag :type="statusTagType(detail.status)" size="small">
                {{ statusText(detail.status) }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="字数">{{ detail.wordCount ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="章节数">{{ detail.episodeCount ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="阅读量">{{ detail.viewCount ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="收藏量">{{ detail.favoriteCount ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="销售量">{{ detail.saleCount ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="评分">{{ detail.rating ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ detail.createTime || '—' }}</el-descriptions-item>
            <el-descriptions-item label="驳回理由" :span="2">{{ detail.rejectReason || '—' }}</el-descriptions-item>
            <el-descriptions-item label="作品简介" :span="2">{{ detail.summary || '—' }}</el-descriptions-item>
          </el-descriptions>
          <template #footer>
            <el-button @click="detailDialog.visible = false">关闭</el-button>
          </template>
        </el-dialog>

        <el-dialog v-model="chapterDialog.visible" :title="`「${chapterDialog.title}」章节列表`" width="780px">
          <el-table v-loading="chapterDialog.loading" :data="chapterDialog.list" style="width: 100%">
            <el-table-column prop="chapterNo" label="章节号" width="100" />
            <el-table-column prop="chapterTitle" label="章节标题" min-width="200" show-overflow-tooltip />
            <el-table-column prop="wordCount" label="字数" width="100" />
            <el-table-column label="免费" width="100">
              <template #default="{ row }">
                <!-- is_free 为 tinyint，后端实体 String 返回字符串 "1"/"0"，须按字符串比较 -->
                <el-tag :type="row.isFree === '1' ? 'success' : 'warning'" size="small">
                  {{ row.isFree === '1' ? '免费' : '付费' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <!-- 章节 status：0=正常 1=停用 -->
                <el-tag :type="row.status === '1' ? 'danger' : 'success'" size="small">
                  {{ row.status === '1' ? '停用' : '正常' }}
                </el-tag>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无章节数据" :image-size="80" />
            </template>
          </el-table>
          <div class="chapter-pager">
            <el-pagination
              background
              layout="total, prev, pager, next"
              :total="chapterDialog.total"
              :current-page="chapterDialog.pageNum"
              :page-size="chapterDialog.pageSize"
              @current-change="onChapterPageChange"
            />
          </div>
          <template #footer>
            <el-button @click="chapterDialog.visible = false">关闭</el-button>
          </template>
        </el-dialog>
      </el-tab-pane>

      <!-- ============ 分镜管理 ============ -->
      <el-tab-pane label="分镜管理" name="storyboard" lazy>
        <PageHeader title="分镜管理" description="独立管理作品分镜成果；分镜与章节目录同级，支持查看、筛选和状态追踪。人工审核请前往版权审核管理中的审核工作台" />
        <FilterBar @query="handleStoryboardQuery" @reset="handleStoryboardReset">
          <el-form-item><el-input v-model="storyboardQuery.title" placeholder="分镜标题" clearable style="width: 180px" @keyup.enter="handleStoryboardQuery" /></el-form-item>
          <el-form-item><el-input v-model="storyboardQuery.workTitle" placeholder="关联作品" clearable style="width: 180px" @keyup.enter="handleStoryboardQuery" /></el-form-item>
          <el-form-item><el-input v-model="storyboardQuery.authorName" placeholder="作者昵称" clearable style="width: 160px" @keyup.enter="handleStoryboardQuery" /></el-form-item>
          <el-form-item><el-select v-model="storyboardQuery.status" placeholder="全部状态" clearable style="width: 140px"><el-option label="AI审核中" value="ai_reviewing" /><el-option label="待人工审核" value="pending" /><el-option label="审核通过" value="approved" /><el-option label="审核驳回" value="rejected" /></el-select></el-form-item>
        </FilterBar>
        <TableCard v-model:page="storyboardQuery.pageNum" v-model:pageSize="storyboardQuery.pageSize" :data="storyboardList" :loading="storyboardLoading" :total="storyboardTotal" empty-text="暂无分镜数据" row-key="storyboardId" @page-change="loadStoryboardList" @size-change="loadStoryboardList">
          <el-table-column prop="storyboardId" label="编号" width="90" />
          <el-table-column prop="chapterTitle" label="分镜标题" min-width="180" show-overflow-tooltip />
          <el-table-column prop="workTitle" label="关联作品" min-width="180" show-overflow-tooltip />
          <el-table-column prop="authorName" label="作者" width="130" />
          <el-table-column prop="chapterTitle" label="关联章节" min-width="150" show-overflow-tooltip />
          <el-table-column prop="shotCount" label="镜头数" width="90" />
          <el-table-column label="状态" width="100"><template #default="{ row }"><el-tag size="small">{{ storyboardStatusText(row.status) }}</el-tag></template></el-table-column>
          <el-table-column label="操作" width="150" fixed="right"><template #default="{ row }"><el-button size="small" @click="openStoryboard(row)">详情</el-button><el-button type="danger" link size="small" @click="deleteStoryboardRow(row)">删除</el-button></template></el-table-column>
        </TableCard>
        <el-dialog v-model="storyboardDialog.visible" title="分镜详情" width="760px" top="6vh" class="work-detail-dialog">
          <el-descriptions v-loading="storyboardDialog.loading" :column="2" border label-width="96px">
            <el-descriptions-item label="分镜标题" :span="2">{{ storyboardDetail.chapterTitle || storyboardDetail.title || '—' }}</el-descriptions-item>
            <el-descriptions-item label="关联作品">{{ storyboardDetail.workTitle || '—' }}</el-descriptions-item>
            <el-descriptions-item label="关联章节">{{ storyboardDetail.chapterTitle || '作品级分镜' }}</el-descriptions-item>
            <el-descriptions-item label="作者">{{ storyboardDetail.authorName || '—' }}</el-descriptions-item>
            <el-descriptions-item label="内容字数">{{ storyboardDetail.wordCount ?? '—' }}</el-descriptions-item>
            <el-descriptions-item label="审核状态"><el-tag size="small">{{ storyboardStatusText(storyboardDetail.status) }}</el-tag></el-descriptions-item>
            <el-descriptions-item label="更新时间">{{ storyboardDetail.updateTime || storyboardDetail.updatedAt || '—' }}</el-descriptions-item>
            <el-descriptions-item label="驳回原因" :span="2">{{ storyboardDetail.rejectReason || '—' }}</el-descriptions-item>
            <el-descriptions-item label="分镜内容" :span="2"><div class="storyboard-content">{{ storyboardDetail.content || '暂无分镜内容' }}</div></el-descriptions-item>
          </el-descriptions>
          <template #footer><el-button @click="storyboardDialog.visible = false">关闭</el-button></template>
        </el-dialog>
      </el-tab-pane>
    </el-tabs>
  </PageContainer>
</template>

<script setup>
import { reactive, ref, computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/components/PageContainer.vue'
import PageHeader from '@/components/PageHeader.vue'
import FilterBar from '@/components/FilterBar.vue'
import TableCard from '@/components/TableCard.vue'
import CoverThumb from './cover-thumb.vue'
import { listWork, getWork, listWorkChapters, listTag, changeBookstoreStatus, listStoryboard, getStoryboard, delStoryboard } from '@/api/content'
import { TRADE_TYPE, contentEnumLabel } from '@/constants/contentEnum'

defineOptions({ name: 'ContentWork' })

const activeTab = ref('all')

const storyboardLoading = ref(false)
const storyboardList = ref([])
const storyboardTotal = ref(0)
let storyboardLoaded = false
const storyboardQuery = reactive({ pageNum: 1, pageSize: 10, title: '', workTitle: '', authorName: '', status: '' })
const storyboardDialog = reactive({ visible: false, loading: false, id: null })
const storyboardDetail = reactive({})
const STORYBOARD_STATUS_LABEL = { ai_reviewing: 'AI审核中', pending: '待人工审核', approved: '审核通过', rejected: '审核驳回' }
function storyboardStatusText(status) { return STORYBOARD_STATUS_LABEL[status] || '待审核' }
function buildStoryboardQuery() { return { ...storyboardQuery, title: storyboardQuery.title || undefined, workTitle: storyboardQuery.workTitle || undefined, authorName: storyboardQuery.authorName || undefined, status: storyboardQuery.status || undefined } }
async function loadStoryboardList() {
  storyboardLoading.value = true
  try { const res = await listStoryboard(buildStoryboardQuery()); storyboardList.value = res?.rows || []; storyboardTotal.value = Number(res?.total || 0); storyboardLoaded = true }
  catch { storyboardList.value = []; storyboardTotal.value = 0 }
  finally { storyboardLoading.value = false }
}
function handleStoryboardQuery() { storyboardQuery.pageNum = 1; loadStoryboardList() }
function handleStoryboardReset() { Object.assign(storyboardQuery, { title: '', workTitle: '', authorName: '', status: '', pageNum: 1 }); loadStoryboardList() }
async function openStoryboard(row) {
  storyboardDialog.visible = true; storyboardDialog.loading = true; storyboardDialog.id = row.storyboardId; Object.keys(storyboardDetail).forEach((key) => delete storyboardDetail[key])
  try { const res = await getStoryboard(row.storyboardId); Object.assign(storyboardDetail, res?.data || res || row) } catch { Object.assign(storyboardDetail, row) } finally { storyboardDialog.loading = false }
}
async function deleteStoryboardRow(row) {
  try { await ElMessageBox.confirm('删除后分镜将从目录中隐藏，是否继续？', '删除分镜', { confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning' }) } catch { return }
  try {
    await delStoryboard(row.storyboardId)
    ElMessage.success('分镜已删除')
    await loadStoryboardList()
  } catch { /* 请求层统一提示 */ }
}

// ============ 全部作品 ============
const allLoading = ref(false)
const allList = ref([])
const allTotal = ref(0)
const allQuery = reactive({ pageNum: 1, pageSize: 10, title: '', authorName: '', status: '', tradeType: '', tagId: null, channelId: null })
const tagOptions = ref([])
const tagOptionsLoading = ref(false)
let tagOptionsRequest = 0
let defaultTagOptions = []
let defaultTagOptionsLoaded = false
let tagSearchTimer = null

const STATUS_LABEL_MAP = {
  draft: '草稿',
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
  on_shelf: '已上架',
  off_shelf: '已下架'
}
const STATUS_TAG_TYPE_MAP = {
  draft: 'info',
  pending: 'warning',
  approved: 'primary',
  rejected: 'danger',
  on_shelf: 'success',
  off_shelf: 'danger'
}
function statusText(status) {
  return STATUS_LABEL_MAP[status] || status || '—'
}
function statusTagType(status) {
  return STATUS_TAG_TYPE_MAP[status] || 'info'
}

// ============ 管理员兜底上下架 ============
// 只有已上架/已下架可切换；草稿、待审核、已通过、已驳回必须走审核链路，避免绕过审核直接发布。
const statusChangingWorkId = ref(null)

function canToggleStatus(status) {
  return status === 'on_shelf' || status === 'off_shelf'
}
function statusToggleTip(status) {
  return `当前状态「${statusText(status)}」，需完成审核后才能上下架`
}

async function handleStatusChange(row, nextOn) {
  const targetStatus = nextOn ? 'on_shelf' : 'off_shelf'
  statusChangingWorkId.value = row.workId
  try {
    // 复用书城管理页同一接口：仅改 status，下架时后端联动关闭交易
    await changeBookstoreStatus({ workId: row.workId, status: targetStatus })
    // 受控开关：成功后回写状态，「状态」列同步更新
    row.status = targetStatus
    ElMessage.success(`${nextOn ? '上架' : '下架'}成功`)
  } catch {
    // 失败不写回，开关保持原状态；错误信息已由 request 拦截器统一提示
  } finally {
    statusChangingWorkId.value = null
  }
}

function buildAllQuery() {
  return {
    pageNum: allQuery.pageNum,
    pageSize: allQuery.pageSize,
    title: allQuery.title || undefined,
    status: allQuery.status || undefined,
    authorName: allQuery.authorName || undefined,
    tradeType: allQuery.tradeType || undefined,
    tagId: allQuery.tagId || undefined,
    channelId: allQuery.channelId || undefined
  }
}

async function loadAllList() {
  allLoading.value = true
  try {
    const res = await listWork(buildAllQuery())
    allList.value = res?.rows || []
    allTotal.value = Number(res?.total || 0)
  } catch {
    allList.value = []
    allTotal.value = 0
  } finally {
    allLoading.value = false
  }
}

function handleAllQuery() {
  allQuery.pageNum = 1
  loadAllList()
}

function handleAllReset() {
  allQuery.title = ''
  allQuery.status = ''
  allQuery.authorName = ''
  allQuery.tradeType = ''
  allQuery.tagId = null
  allQuery.channelId = null
  handleAllQuery()
}

const detailDialog = reactive({ visible: false, loading: false })
const detail = reactive({})
// 作者自定义授权档位优先（后端已回填）；旧数据用三列内置价格兜底展示。
const licenseTierRows = computed(() => {
  const list = Array.isArray(detail.licensePrices) ? detail.licensePrices : []
  if (list.length) return list.filter((tier) => tier && tier.licenseKey)
  return [
    { licenseKey: 'non_exclusive', licenseName: '非独家授权', price: detail.priceNonExclusive },
    { licenseKey: 'exclusive', licenseName: '独家授权', price: detail.priceExclusive },
    { licenseKey: 'adaptation', licenseName: '改编授权', price: detail.priceAdaptation }
  ].filter((tier) => tier.price != null)
})
async function openDetail(row) {
  detailDialog.visible = true
  detailDialog.loading = true
  Object.keys(detail).forEach((k) => delete detail[k])
  try {
    const res = await getWork(row.workId)
    const data = res?.data || res || {}
    Object.assign(detail, data)
  } catch {
    // 错误信息已由 request 拦截器统一提示
  } finally {
    detailDialog.loading = false
  }
}

const chapterDialog = reactive({
  visible: false,
  loading: false,
  workId: null,
  title: '',
  list: [],
  total: 0,
  pageNum: 1,
  pageSize: 10
})
async function loadChapters() {
  chapterDialog.loading = true
  try {
    const res = await listWorkChapters(chapterDialog.workId, {
      pageNum: chapterDialog.pageNum,
      pageSize: chapterDialog.pageSize
    })
    chapterDialog.list = res?.rows || []
    chapterDialog.total = Number(res?.total || 0)
  } catch {
    chapterDialog.list = []
    chapterDialog.total = 0
  } finally {
    chapterDialog.loading = false
  }
}
function openChapters(row) {
  chapterDialog.workId = row.workId
  chapterDialog.title = row.title || ''
  chapterDialog.pageNum = 1
  chapterDialog.list = []
  chapterDialog.total = 0
  chapterDialog.visible = true
  loadChapters()
}
function onChapterPageChange(pageNum) {
  chapterDialog.pageNum = pageNum
  loadChapters()
}

// ============ 切换 Tab ============
watch(activeTab, (tab) => {
  if (tab === 'storyboard' && !storyboardLoaded && !storyboardLoading.value) loadStoryboardList()
})

onMounted(() => {
  loadAllList()
})

onBeforeUnmount(() => {
  if (tagSearchTimer) {
    clearTimeout(tagSearchTimer)
    tagSearchTimer = null
  }
})

function applyTagRows(rows) {
  const selected = tagOptions.value.find(tag => tag.tagId === allQuery.tagId)
  tagOptions.value = selected && !rows.some(tag => tag.tagId === selected.tagId) ? [selected, ...rows] : rows
}

function handleTagSearch(keyword = '') {
  if (tagSearchTimer) {
    clearTimeout(tagSearchTimer)
    tagSearchTimer = null
  }
  const trimmed = keyword.trim()
  if (!trimmed && defaultTagOptionsLoaded) {
    applyTagRows(defaultTagOptions)
    return
  }
  tagSearchTimer = setTimeout(() => {
    tagSearchTimer = null
    loadTagOptions(trimmed)
  }, 250)
}

async function loadTagOptions(keyword = '') {
  const trimmed = keyword.trim()
  if (!trimmed && defaultTagOptionsLoaded) {
    applyTagRows(defaultTagOptions)
    return
  }
  const run = ++tagOptionsRequest
  tagOptionsLoading.value = true
  try {
    const res = await listTag({ pageNum: 1, pageSize: 15, tagName: trimmed || undefined })
    if (run !== tagOptionsRequest) return
    const rows = res?.rows || []
    if (!trimmed) {
      defaultTagOptions = rows
      defaultTagOptionsLoaded = true
    }
    applyTagRows(rows)
  } catch {
    if (run === tagOptionsRequest) tagOptions.value = []
  } finally {
    if (run === tagOptionsRequest) tagOptionsLoading.value = false
  }
}
</script>

<style scoped>
.chapter-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.work-tag {
  margin-right: 6px;
  margin-bottom: 2px;
}
.status-switch-wrap {
  display: inline-flex;
}
.storyboard-content {
  max-height: 260px;
  overflow: auto;
  white-space: pre-wrap;
  line-height: 1.7;
  color: #303133;
}
/* 详情弹窗整体压紧到一屏内：收窄行高与内边距，标签列给足宽度防止竖排；
   内容特别长（如长简介）时也只在弹窗体内滚动，不撑出屏幕。 */
.work-detail-dialog {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 48px);
}
.work-detail-dialog :deep(.el-dialog__body) {
  padding-top: 10px;
  padding-bottom: 10px;
  overflow-y: auto;
}
.work-detail-dialog :deep(.el-descriptions__cell) {
  padding: 7px 12px;
}
.work-detail-dialog :deep(.el-descriptions__label) {
  white-space: nowrap;
}
</style>


