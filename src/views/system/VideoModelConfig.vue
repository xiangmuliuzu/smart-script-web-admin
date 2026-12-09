<template>
  <div class="vm-head">
    <div class="vm-hint">这里维护「生成模型」里可选生视频模型；只有启用中的模型会出现在用户端与 APP。停用或删除后立即从选择列表消失，视频生成会回落平台默认模型。</div>
    <el-button type="primary" class="black-button" @click="openAdd">新增模型</el-button>
  </div>
  <el-card shadow="never">
    <div class="vm-toolbar">
      <el-input v-model="query.modelKey" placeholder="模型标识" clearable @keyup.enter="search" />
      <el-input v-model="query.displayName" placeholder="模型名称" clearable @keyup.enter="search" />
      <el-select v-model="query.status" placeholder="状态" clearable style="width: 130px">
        <el-option label="启用" value="0" />
        <el-option label="停用" value="1" />
      </el-select>
      <el-button type="primary" class="black-button" @click="search">查询</el-button>
    </div>
    <el-table v-loading="loading" :data="list" style="width: 100%">
      <el-table-column prop="modelKey" label="模型标识" min-width="190" show-overflow-tooltip />
      <el-table-column prop="displayName" label="模型名称" min-width="170" show-overflow-tooltip />
      <el-table-column label="服务商" width="110">
        <template #default="{ row }">{{ providerLabel(row.provider) }}</template>
      </el-table-column>
      <el-table-column prop="defaultSize" label="出片尺寸" width="110" align="center">
        <template #default="{ row }">{{ row.defaultSize || '上游默认' }}</template>
      </el-table-column>
      <el-table-column label="时长" width="90" align="center">
        <template #default="{ row }">{{ row.durationSeconds ? row.durationSeconds + ' 秒' : '上游默认' }}</template>
      </el-table-column>
      <el-table-column prop="priceNote" label="计费说明" min-width="140" show-overflow-tooltip />
      <el-table-column label="默认" width="80" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.isDefault === 1" type="success" size="small">默认</el-tag>
          <span v-else class="muted">-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === '0' ? 'success' : 'info'">{{ row.status === '0' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="70" />
      <el-table-column label="操作" width="270" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" :disabled="row.isDefault === 1 || row.status !== '0'" @click="setDefault(row)">设为默认</el-button>
          <el-button size="small" @click="toggleStatus(row)">{{ row.status === '0' ? '停用' : '启用' }}</el-button>
          <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="vm-pager">
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @size-change="load"
        @current-change="load"
      />
    </div>
  </el-card>

  <el-dialog v-model="dialogVisible" :title="form.modelId ? `编辑模型：${form.originName}` : '新增生视频模型'" width="640px" destroy-on-close :close-on-click-modal="!saving" :show-close="!saving" :close-on-press-escape="!saving" top="6vh">
    <el-form label-width="110px" :disabled="saving">
      <el-form-item label="模型标识" required>
        <el-input v-model="form.modelKey" maxlength="60" placeholder="调用上游用，如 wan2.2-t2v-plus、agnes-video-2.5" />
      </el-form-item>
      <el-form-item label="模型名称" required>
        <el-input v-model="form.displayName" maxlength="60" placeholder="给创作者看的名称，如 万相 2.2 文生视频 Plus" />
      </el-form-item>
      <div class="vm-row">
        <el-form-item label="服务商">
          <el-select v-model="form.provider">
            <el-option label="阿里云百炼" value="aliyun" />
            <el-option label="Agnes AI" value="agnes" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" />
        </el-form-item>
        <el-form-item label="默认">
          <el-switch v-model="form.isDefault" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="0">启用</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </div>
      <div class="vm-row">
        <el-form-item label="出片尺寸">
          <el-input v-model="form.defaultSize" maxlength="30" placeholder="如 832*480；留空用上游默认" />
        </el-form-item>
        <el-form-item label="出片时长">
          <el-input-number v-model="form.durationSeconds" :min="0" :max="60" controls-position="right" />
        </el-form-item>
      </div>
      <el-form-item label="免费额度">
        <el-input v-model="form.freeQuota" maxlength="100" placeholder="如：免费额度约 50 秒" />
      </el-form-item>
      <el-form-item label="计费说明">
        <el-input v-model="form.priceNote" maxlength="100" placeholder="如：0.14 元/秒（480P）" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="255" show-word-limit placeholder="选填，仅管理端可见" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" class="black-button" :loading="saving" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import adminFetch from '@/utils/adminFetch'

const BASE = '/api/v1/admin/content/visual-model'
const query = reactive({ modelKey: '', displayName: '', status: '', page: 1, pageSize: 10 })
const list = ref([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const form = reactive(emptyForm())

function emptyForm() {
  return {
    modelId: null, originName: '', modelKey: '', displayName: '', modelType: 'video', provider: 'aliyun',
    freeQuota: '', priceNote: '', defaultSize: '', durationSeconds: 0, sort: 0, isDefault: 0, status: '0', remark: ''
  }
}

function providerLabel(provider) {
  return { aliyun: '阿里云百炼', agnes: 'Agnes AI' }[provider] || provider || '-'
}

async function request(url, options) {
  let response
  let result
  try {
    response = await adminFetch(url, options)
    result = await response.json()
  } catch (error) {
    error.outcomeUnknown = true
    throw error
  }
  if (!response.ok || result.code !== 200) {
    const error = new Error(result.msg || '请求失败')
    error.outcomeUnknown = response.status >= 500 || Number(result.code) >= 500
    throw error
  }
  return result
}

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ modelType: 'video', pageNum: query.page, pageSize: query.pageSize })
    if (query.modelKey.trim()) params.set('modelKey', query.modelKey.trim())
    if (query.displayName.trim()) params.set('displayName', query.displayName.trim())
    if (query.status) params.set('status', query.status)
    const result = await request(`${BASE}/list?${params}`)
    list.value = result.rows || []
    total.value = result.total || 0
  } catch (error) {
    ElMessage.error(error.message || '加载模型列表失败')
  } finally {
    loading.value = false
  }
}

function search() {
  query.page = 1
  load()
}

function resetForm() {
  Object.assign(form, emptyForm())
}

function openAdd() {
  resetForm()
  dialogVisible.value = true
}

function openEdit(row) {
  resetForm()
  Object.assign(form, {
    modelId: row.modelId,
    originName: row.displayName,
    modelKey: row.modelKey,
    displayName: row.displayName,
    modelType: 'video',
    provider: row.provider || 'aliyun',
    freeQuota: row.freeQuota || '',
    priceNote: row.priceNote || '',
    defaultSize: row.defaultSize || '',
    durationSeconds: row.durationSeconds || 0,
    sort: row.sort || 0,
    isDefault: row.isDefault || 0,
    status: row.status || '0',
    remark: row.remark || ''
  })
  dialogVisible.value = true
}

async function save() {
  if (!form.modelKey.trim()) {
    ElMessage.warning('请填写模型标识')
    return
  }
  if (!form.displayName.trim()) {
    ElMessage.warning('请填写模型名称')
    return
  }
  saving.value = true
  try {
    const body = {
      modelKey: form.modelKey.trim(),
      displayName: form.displayName.trim(),
      modelType: 'video',
      provider: form.provider,
      freeQuota: form.freeQuota,
      priceNote: form.priceNote,
      defaultSize: form.defaultSize,
      durationSeconds: form.durationSeconds,
      sort: form.sort,
      isDefault: form.isDefault,
      status: form.status,
      remark: form.remark
    }
    if (form.modelId) {
      await request(BASE, { method: 'PUT', body: JSON.stringify({ ...body, modelId: form.modelId }) })
      ElMessage.success('模型已更新')
    } else {
      await request(BASE, { method: 'POST', body: JSON.stringify(body) })
      ElMessage.success('模型已添加')
    }
    dialogVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function setDefault(row) {
  try {
    await request(`${BASE}/${row.modelId}/default`, { method: 'POST' })
    ElMessage.success(`已将「${row.displayName}」设为默认`)
    load()
  } catch (error) {
    ElMessage.error(error.message || '设置失败')
  }
}

async function toggleStatus(row) {
  const next = row.status === '0' ? '1' : '0'
  try {
    await request(BASE, { method: 'PUT', body: JSON.stringify({ modelId: row.modelId, status: next }) })
    ElMessage.success(next === '0' ? '已启用' : '已停用')
    load()
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(`确定删除模型「${row.displayName}」吗？删除后用户端与 APP 将不再显示该模型。`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await request(`${BASE}/${row.modelId}`, { method: 'DELETE' })
    ElMessage.success('模型已删除')
    load()
  } catch (error) {
    ElMessage.error(error.message || '删除失败')
  }
}

onMounted(load)
</script>

<style scoped>
.vm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}
.vm-hint {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.vm-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.vm-toolbar .el-input {
  width: 200px;
}
.vm-row {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}
.vm-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.muted {
  color: var(--el-text-color-placeholder);
}
.black-button {
  background-color: #1f1f1f;
  border-color: #1f1f1f;
}
</style>
