<template>
  <div class="gallery-head">
    <el-button :disabled="!selected.length" @click="openBatchEdit">批量编辑（{{ selected.length }}）</el-button>
    <el-button type="primary" class="black-button" @click="openGroup()">新建人物三视图</el-button>
    <el-button type="primary" class="black-button" @click="openAdd">上传图片</el-button>
  </div>
  <el-card shadow="never">
    <div class="gallery-toolbar">
      <el-input v-model="query.name" placeholder="图片名称" clearable @keyup.enter="search" />
      <el-select v-model="query.type" placeholder="图片类型" clearable>
        <el-option label="人物三视图" value="character" />
        <el-option label="其他图片" value="other" />
      </el-select>
      <el-select v-model="query.style" placeholder="图片风格" clearable>
        <el-option v-for="item in styles" :key="item.value" :label="item.label" :value="item.value" />
        <el-option label="未分类" value="unclassified" />
      </el-select>
      <el-button type="primary" class="black-button" @click="search">查询</el-button>
    </div>
    <el-table v-loading="loading" :data="list" style="width: 100%" @selection-change="selected = $event">
      <el-table-column type="selection" width="55" :selectable="row => row.recordKind !== 'group'" />
      <el-table-column label="图片 / 三视图" width="250">
        <template #default="{ row }">
          <div v-if="row.recordKind === 'group'" class="view-row">
            <div v-for="angle in angles" :key="angle.key" class="view-thumb">
              <el-image v-if="row.views?.[angle.key]" class="thumbnail" :src="resolveMediaUrl(row.views[angle.key])" :preview-src-list="[resolveMediaUrl(row.views[angle.key])]" preview-teleported fit="cover" lazy />
              <div v-else class="empty-thumb">暂无</div>
              <span>{{ angle.label }}</span>
            </div>
          </div>
          <el-image v-else class="thumbnail" :src="resolveMediaUrl(row.imageUrl)" :preview-src-list="[resolveMediaUrl(row.imageUrl)]" preview-teleported fit="cover" lazy />
        </template>
      </el-table-column>
      <el-table-column prop="name" label="图片名称" min-width="160" show-overflow-tooltip />
      <el-table-column label="类型" width="150">
        <template #default="{ row }">{{ row.type === 'character' ? '人物三视图' : '其他图片' }}</template>
      </el-table-column>
      <el-table-column label="风格" width="150">
        <template #default="{ row }">{{ styleLabel(row.style) }}</template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" min-width="170" />
      <el-table-column label="操作" width="180">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="gallery-pagination">
      <el-pagination v-model:current-page="query.pageNum" v-model:page-size="query.pageSize"
        :total="total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next"
        @size-change="load" @current-change="load" />
    </div>
  </el-card>

  <el-dialog v-model="dialogVisible" :title="form.id ? '编辑图片' : '上传图片'" width="520px" destroy-on-close :close-on-click-modal="!saving" :show-close="!saving" :close-on-press-escape="!saving">
    <el-form label-width="90px" :disabled="saving">
      <el-form-item v-if="form.id" label="图片名称" required>
        <el-input v-model="form.name" maxlength="100" show-word-limit />
      </el-form-item>
      <el-form-item label="图片类型" required>
        <el-select v-model="form.type" :disabled="!form.id && form.files.some(item => item.status !== 'pending')">
          <el-option label="人物三视图" value="character" />
          <el-option label="其他图片" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item label="图片风格" :required="!form.id">
        <el-select v-model="form.style" placeholder="请选择图片风格" clearable :disabled="!form.id && form.files.some(item => item.status !== 'pending')">
          <el-option v-for="item in styles" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="!form.id" label="图片文件" required>
        <input type="file" accept="image/jpeg,image/png,image/gif,image/bmp" multiple :disabled="saving || form.files.some(item => item.status !== 'pending')" @change="selectFile" />
        <div class="gallery-hint">已选择 {{ form.files.length }} 张图片。支持 JPG、PNG、GIF、BMP，每张最大 5 MB。人物三视图请上传包含三视图的图片。</div>
        <div v-for="item in form.files" :key="item.id" class="upload-item">
          <div class="upload-filename">{{ item.file.name }}</div>
          <el-input v-model="item.name" maxlength="100" show-word-limit :disabled="saving || item.status === 'success' || item.status === 'unknown'" placeholder="图片名称" />
          <div class="gallery-hint" role="status">{{ uploadStatus(item) }}</div>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="dialogVisible = false">{{ !form.id && form.files.some(item => item.status !== 'pending') ? '关闭' : '取消' }}</el-button>
      <el-button type="primary" class="black-button" :loading="saving" :disabled="!form.id && form.files.length > 0 && !form.files.some(item => item.status === 'pending' || item.status === 'failed')" @click="save">{{ !form.id && form.files.some(item => item.status === 'failed') ? '重试失败项' : '保存' }}</el-button>
    </template>
  </el-dialog>
  <el-dialog v-model="groupVisible" :title="groupForm.id ? '编辑人物三视图' : '新建人物三视图'" width="620px" :close-on-click-modal="!saving" :show-close="!saving" :close-on-press-escape="!saving" @closed="closeGroup">
    <el-form label-width="90px" :disabled="saving || groupForm.unknownCreate">
      <el-form-item label="人物名称" required><el-input v-model="groupForm.name" maxlength="100" show-word-limit /></el-form-item>
      <el-form-item label="图片风格" required>
        <el-select v-model="groupForm.style" placeholder="请选择图片风格" clearable>
          <el-option v-for="item in styles" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="三视图" required>
        <div class="gallery-hint">至少上传一张，可分批补传。支持 JPG、PNG、GIF、BMP，每张最大 5 MB。</div>
        <div v-for="angle in angles" :key="angle.key" class="group-view">
          <strong>{{ angle.label }}</strong>
          <el-image v-if="groupForm.views[angle.key] && !groupForm.removed[angle.key]" class="thumbnail" :src="resolveMediaUrl(groupForm.views[angle.key])" :preview-src-list="[resolveMediaUrl(groupForm.views[angle.key])]" preview-teleported fit="cover" />
          <span v-else>暂无图片</span>
          <input type="file" accept="image/jpeg,image/png,image/gif,image/bmp" :disabled="groupForm.unknown[angle.key]" @change="selectGroupFile($event, angle.key)" />
          <span v-if="groupForm.files[angle.key]">{{ groupForm.files[angle.key].name }}</span>
          <el-button v-if="groupForm.views[angle.key] || groupForm.files[angle.key]" size="small" :disabled="groupForm.unknown[angle.key]" @click="removeGroupView(angle.key)">移除</el-button>
          <span v-if="groupForm.unknown[angle.key]" class="gallery-hint">操作结果不确定，请关闭后刷新检查。</span>
        </div>
      </el-form-item>
      <div v-if="groupForm.unknownCreate" class="gallery-hint">创建结果不确定，请关闭后检查图库，避免重复创建。</div>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="groupVisible = false">关闭</el-button>
      <el-button type="primary" class="black-button" :loading="saving" :disabled="groupForm.unknownCreate" @click="saveGroup">保存</el-button>
    </template>
  </el-dialog>
  <el-dialog v-model="batchVisible" title="批量编辑" width="520px" :close-on-click-modal="!saving" :show-close="!saving" :close-on-press-escape="!saving">
    <el-form label-width="90px" :disabled="saving">
      <div class="gallery-hint">已选择当前页 {{ selected.length }} 张图片；未选择的字段保持不变。</div>
      <el-form-item label="图片类型">
        <el-select v-model="batchForm.type" placeholder="保持不变" clearable>
          <el-option label="人物三视图" value="character" />
          <el-option label="其他图片" value="other" />
        </el-select>
      </el-form-item>
      <el-form-item label="图片风格">
        <el-select v-model="batchForm.style" placeholder="保持不变" clearable>
          <el-option v-for="item in styles" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="batchVisible = false">取消</el-button>
      <el-button type="primary" class="black-button" :loading="saving" @click="saveBatch">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminFetchJson } from '@/utils/adminFetch'
import { resolveMediaUrl } from '@/utils/request'

const BASE = '/api/v1/admin/content/gallery'
const angles = [{ key: 'front', label: '正面' }, { key: 'side', label: '侧面' }, { key: 'back', label: '背面' }]
const groupVisible = ref(false)
const groupPreviewUrls = []
let groupDirty = false
function closeGroup() {
  groupPreviewUrls.splice(0).forEach(url => URL.revokeObjectURL(url))
  if (groupDirty) {
    groupDirty = false
    load()
  }
}
const groupForm = reactive({ id: null, name: '', style: '', views: {}, files: {}, removed: {}, unknown: {}, unknownCreate: false })
const styles = [
  { value: '2d', label: '2D风' },
  { value: '3d_anime', label: '3D 动漫风' },
  { value: 'photorealistic', label: '超写实风' },
  { value: 'semi_realistic', label: '半写实风' }
]
const query = reactive({ name: '', type: '', style: '', pageNum: 1, pageSize: 10 })
const list = ref([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const form = reactive({ id: null, name: '', type: 'character', style: '', files: [] })
const selected = ref([])
const batchVisible = ref(false)
const batchForm = reactive({ type: '', style: '' })

function styleLabel(style) {
  return styles.find(item => item.value === style)?.label || (style ? style : '未分类')
}

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ pageNum: query.pageNum, pageSize: query.pageSize, includeGroups: 'true' })
    if (query.name.trim()) params.set('name', query.name.trim())
    if (query.type) params.set('type', query.type)
    if (query.style) params.set('style', query.style)
    const result = await adminFetchJson(`${BASE}/list?${params}`)
    list.value = result.rows || []
    selected.value = []
    total.value = result.total || 0
  } catch (error) {
    ElMessage.error(error.message || '加载图库失败')
  } finally {
    loading.value = false
  }
}

function search() {
  query.pageNum = 1
  load()
}

function openAdd() {
  Object.assign(form, { id: null, name: '', type: 'character', style: '', files: [] })
  dialogVisible.value = true
}

function openEdit(row) {
  if (row.recordKind === 'group') return openGroup(row)
  Object.assign(form, { id: row.id, name: row.name, type: row.type, style: row.style || '', files: [] })
  dialogVisible.value = true
}

function openGroup(row) {
  groupDirty = false
  Object.assign(groupForm, { id: row?.id || null, name: row?.name || '', style: row?.style || '', views: { ...(row?.views || {}) }, files: {}, removed: {}, unknown: {}, unknownCreate: false })
  groupVisible.value = true
}

function selectGroupFile(event, angle) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/gif', 'image/bmp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    ElMessage.warning('请选择不超过 5 MB 的 JPG、PNG、GIF 或 BMP 图片')
    return
  }
  groupForm.files[angle] = file
  groupForm.removed[angle] = false
}

function removeGroupView(angle) {
  delete groupForm.files[angle]
  if (groupForm.views[angle]) groupForm.removed[angle] = true
}

async function saveGroup() {
  const name = groupForm.name.trim()
  if (!name) return ElMessage.warning('请输入人物名称')
  if (!groupForm.style) return ElMessage.warning('请选择图片风格')
  if (!angles.some(({ key }) => groupForm.files[key] || (groupForm.views[key] && !groupForm.removed[key]))) return ElMessage.warning('请至少保留一张视图')
  if (Object.values(groupForm.unknown).some(Boolean)) return ElMessage.warning('部分操作结果不确定，请关闭后检查图库')
  saving.value = true
  try {
    if (!groupForm.id) {
      try {
        const result = await adminFetchJson(`${BASE}/groups`, { method: 'POST', body: JSON.stringify({ name, style: groupForm.style }) })
        if (!result.data?.id) { groupForm.unknownCreate = true; groupDirty = true; throw new Error('创建结果缺少组 ID，请检查图库') }
        groupForm.id = result.data.id
        groupDirty = true
      } catch (error) {
        if (error.outcomeUnknown) { groupForm.unknownCreate = true; groupDirty = true }
        throw error
      }
    } else {
      await adminFetchJson(`${BASE}/groups/${groupForm.id}`, { method: 'PUT', body: JSON.stringify({ name, style: groupForm.style }) })
      groupDirty = true
    }
    let failed = false
    for (const { key, label } of [...angles.filter(a => groupForm.files[a.key]), ...angles.filter(a => !groupForm.files[a.key] && groupForm.removed[a.key])]) {
      if (!groupForm.files[key] && !groupForm.removed[key]) continue
      const file = groupForm.files[key]
      if (!file && failed) continue
      try {
        if (file) {
          const body = new FormData()
          body.append('file', file)
          await adminFetchJson(`${BASE}/groups/${groupForm.id}/views/${key}`, { method: 'POST', body })
          groupForm.views[key] = URL.createObjectURL(file)
          groupPreviewUrls.push(groupForm.views[key])
          delete groupForm.files[key]
          groupDirty = true
        } else {
          await adminFetchJson(`${BASE}/groups/${groupForm.id}/views/${key}`, { method: 'DELETE' })
          delete groupForm.views[key]
          delete groupForm.removed[key]
          groupDirty = true
        }
      } catch (error) {
        failed = true
        if (error.outcomeUnknown) { groupForm.unknown[key] = true; groupDirty = true }
        ElMessage.error(`${label}操作${error.outcomeUnknown ? '结果不确定，请关闭后检查图库' : '失败：' + (error.message || '请求失败')}`)
      }
    }
    if (!failed) {
      groupDirty = false
      groupVisible.value = false
      ElMessage.success('保存成功')
    } else {
      ElMessage.warning('部分视图未完成，成功项已保存；可重试失败项')
    }
    await load()
    if (!Object.values(groupForm.unknown).some(Boolean)) groupDirty = false
    const updated = list.value.find(row => row.recordKind === 'group' && row.id === groupForm.id)
    if (updated) groupForm.views = { ...updated.views }
  } catch (error) {
    ElMessage.error(error.outcomeUnknown ? '操作结果不确定，请关闭后检查图库' : (error.message || '保存失败'))
  } finally {
    saving.value = false
  }
}

function selectFile(event) {
  form.files = Array.from(event.target.files || [], (file, id) => ({ id, file, name: fileName(file), status: 'pending', message: '' }))
}

function uploadStatus(item) {
  if (item.status === 'success') return '上传成功'
  if (item.status === 'uploading') return '上传中'
  if (item.status === 'failed') return `上传失败：${item.message}`
  if (item.status === 'unknown') return `结果不确定：${item.message}。请先检查图库，避免重复上传。`
  return '等待上传'
}

function fileName(file) {
  return file.name.replace(/\.[^.]+$/, '').slice(0, 100).trim()
}

function openBatchEdit() {
  Object.assign(batchForm, { type: '', style: '' })
  batchVisible.value = true
}

async function saveBatch() {
  if (selected.value.some(row => row.recordKind === 'group')) return ElMessage.warning('人物组不能批量编辑')
  if (!selected.value.length) return ElMessage.warning('请选择图片')
  if (!batchForm.type && !batchForm.style) return ElMessage.warning('请选择要修改的类型或风格')
  saving.value = true
  try {
    await adminFetchJson(`${BASE}/batch`, { method: 'PUT', body: JSON.stringify({
      ids: selected.value.map(row => row.id), type: batchForm.type || null, style: batchForm.style || null
    }) })
    batchVisible.value = false
    selected.value = []
    ElMessage.success('批量编辑成功')
    await load()
  } catch (error) {
    ElMessage.error(error.message || '批量编辑失败')
  } finally {
    saving.value = false
  }
}

async function save() {
  const name = form.name.trim()
  if (form.id && !name) return ElMessage.warning('请输入图片名称')
  if (!form.id && !form.style) return ElMessage.warning('请选择图片风格')
  if (!form.id && !form.files.length) return ElMessage.warning('请选择图片文件')
  const pending = form.files.filter(item => item.status === 'pending' || item.status === 'failed')
  if (pending.some(item => !item.name.trim())) return ElMessage.warning('请填写每张图片的名称')
  if (pending.some(item => item.file.size > 5 * 1024 * 1024)) return ElMessage.warning('每张图片不能超过 5 MB')
  saving.value = true
  try {
    if (form.id) {
      await adminFetchJson(`${BASE}/${form.id}`, { method: 'PUT', body: JSON.stringify({ name, type: form.type, style: form.style || null }) })
    } else {
      const UPLOAD_CONCURRENCY = 3
      let cursor = 0
      const uploadOne = async (item) => {
        const body = new FormData()
        body.append('file', item.file)
        body.append('name', item.name.trim())
        body.append('type', form.type)
        body.append('style', form.style)
        item.status = 'uploading'
        item.message = ''
        try {
          await adminFetchJson(`${BASE}/upload`, { method: 'POST', body })
          item.status = 'success'
        } catch (error) {
          item.status = error.outcomeUnknown ? 'unknown' : 'failed'
          item.message = error.message || '上传失败'
        }
      }
      const workers = Math.min(UPLOAD_CONCURRENCY, pending.length)
      await Promise.all(Array.from({ length: workers }, async () => {
        while (cursor < pending.length) {
          const item = pending[cursor++]
          await uploadOne(item)
        }
      }))
      if (form.files.every(item => item.status === 'success')) {
        dialogVisible.value = false
        ElMessage.success(`成功上传 ${form.files.length} 张图片`)
      }
      await load()
      return
    }
    dialogVisible.value = false
    ElMessage.success('保存成功')
    await load()
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(`确定从图库删除“${row.name}”吗？已引用的图片文件会保留。`, '提示', { type: 'warning' })
  } catch { return }
  try {
    await adminFetchJson(row.recordKind === 'group' ? `${BASE}/groups/${row.id}` : `${BASE}/${row.id}`, { method: 'DELETE' })
    if (list.value.length === 1 && query.pageNum > 1) query.pageNum--
    ElMessage.success('删除成功')
    await load()
  } catch (error) {
    ElMessage.error(error.message || '删除失败')
  }
}

onMounted(load)
</script>

<style scoped>
.gallery-head { display: flex; justify-content: flex-end; margin-bottom: 14px; }
.gallery-toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.gallery-toolbar .el-input { width: 220px; }
.gallery-toolbar .el-select { width: 150px; }
.gallery-pagination { display: flex; justify-content: flex-end; margin-top: 20px; }
.thumbnail { width: 64px; height: 64px; border-radius: 4px; cursor: pointer; }
.gallery-hint { color: #909399; font-size: 12px; line-height: 1.5; margin-top: 6px; }
.upload-item { width: 100%; margin-top: 12px; }
.upload-filename { overflow-wrap: anywhere; line-height: 1.5; margin-bottom: 4px; }
.view-row { display: flex; gap: 8px; }
.view-thumb { display: flex; flex-direction: column; align-items: center; font-size: 12px; }
.empty-thumb { width: 64px; height: 64px; background: #f5f7fa; display: grid; place-items: center; color: #909399; }
.group-view { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; width: 100%; margin-top: 10px; }
.group-view input { max-width: 220px; }
.black-button { background: #25282d; border-color: #25282d; }
</style>
