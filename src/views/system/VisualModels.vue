<template>
  <div class="visual-model-container">
    <div class="page-header">
      <h2 class="page-title">视觉模型管理</h2>
    </div>

    <el-card class="table-card">
      <el-alert
        type="info" :closable="false" show-icon
        title="生图 / 生视频模型统一在这里维护。创作者生成视频时只能选择「启用」的生视频模型；停用或删除默认模型后，系统会自动把该类型排序最前的启用模型设为默认。"
        style="margin-bottom: 16px"
      />
      <div class="card-header">
        <div class="search-bar">
          <el-input
            v-model="query.modelKey" placeholder="模型标识" clearable style="width: 180px"
            @keyup.enter="handleSearch"
          />
          <el-input
            v-model="query.displayName" placeholder="模型名称" clearable style="width: 180px"
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.modelType" placeholder="类型" clearable style="width: 120px">
            <el-option label="生视频" value="video" />
            <el-option label="生图" value="image" />
          </el-select>
          <el-select v-model="query.status" placeholder="状态" clearable style="width: 110px">
            <el-option label="启用" value="0" />
            <el-option label="停用" value="1" />
          </el-select>
          <el-button type="primary" class="black-button" @click="handleSearch">查询</el-button>
          <el-button type="primary" class="black-button" @click="handleAdd">新增模型</el-button>
        </div>
      </div>

      <el-table :data="modelList" v-loading="loading" style="width: 100%">
        <el-table-column prop="modelKey" label="模型标识" min-width="200">
          <template #default="{ row }">
            <span class="model-key">{{ row.modelKey }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="displayName" label="模型名称" min-width="180" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.modelType === 'image' ? 'warning' : 'primary'" size="small">
              {{ typeLabel(row.modelType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="freeQuota" label="免费额度" min-width="150">
          <template #default="{ row }">{{ row.freeQuota || '-' }}</template>
        </el-table-column>
        <el-table-column prop="priceNote" label="计费说明" min-width="150">
          <template #default="{ row }">{{ row.priceNote || '-' }}</template>
        </el-table-column>
        <el-table-column prop="defaultSize" label="默认出片尺寸" width="130" align="center">
          <template #default="{ row }">{{ row.defaultSize || '上游默认' }}</template>
        </el-table-column>
        <el-table-column label="出片时长" width="110" align="center">
          <template #default="{ row }">{{ row.durationSeconds ? row.durationSeconds + ' 秒' : '上游默认' }}</template>
        </el-table-column>
        <el-table-column label="排序" width="80" align="center">
          <template #default="{ row }">{{ row.sort }}</template>
        </el-table-column>
        <el-table-column label="默认" width="80" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.isDefault === 1" type="success" size="small">默认</el-tag>
            <span v-else class="muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small">
              {{ row.status === '0' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button size="small" @click="handleEdit(row)">编辑</el-button>
              <el-button
                size="small" :disabled="row.isDefault === 1 || row.status !== '0'"
                @click="handleSetDefault(row)"
              >设为默认</el-button>
              <el-button size="small" @click="handleToggleStatus(row)">
                {{ row.status === '0' ? '停用' : '启用' }}
              </el-button>
              <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-row">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @size-change="fetchModels"
          @current-change="fetchModels"
        />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑模型' : '新增模型'" width="600px">
      <el-form :model="form" label-width="120px">
        <el-form-item label="模型标识" required>
          <el-input v-model="form.modelKey" placeholder="调用上游使用的模型 ID，如 wan2.2-t2v-plus" />
        </el-form-item>
        <el-form-item label="模型名称" required>
          <el-input v-model="form.displayName" placeholder="给创作者看的名称，如 万相 2.2 文生视频 Plus" />
        </el-form-item>
        <el-form-item label="类型" required>
          <el-radio-group v-model="form.modelType">
            <el-radio value="video">生视频</el-radio>
            <el-radio value="image">生图</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="服务商">
          <el-select v-model="form.provider" style="width: 100%">
            <el-option label="阿里云百炼" value="aliyun" />
            <el-option label="Agnes AI" value="agnes" />
          </el-select>
        </el-form-item>
        <el-form-item label="免费额度">
          <el-input v-model="form.freeQuota" maxlength="100" placeholder="如：免费额度约 50 秒 / 500 张" />
        </el-form-item>
        <el-form-item label="计费说明">
          <el-input v-model="form.priceNote" maxlength="100" placeholder="如：0.14 元/秒（480P）" />
        </el-form-item>
        <el-form-item label="默认出片尺寸">
          <el-input v-model="form.defaultSize" maxlength="30" placeholder="宽*高，如 832*480；留空用上游默认" />
        </el-form-item>
        <el-form-item label="出片时长">
          <el-input-number v-model="form.durationSeconds" :min="0" :max="60" controls-position="right" style="width: 100%" />
          <span class="form-hint">单位秒；0 表示用上游默认（万相 2.2/2.1 固定 5 秒，2.6 支持 2-15 秒）</span>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" style="width: 100%" />
          <span class="form-hint">同类型内数字越小越靠前</span>
        </el-form-item>
        <el-form-item label="设为默认">
          <el-switch v-model="form.isDefault" :active-value="1" :inactive-value="0" />
          <span class="form-hint">每个类型只能有一个默认模型</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" active-value="0" inactive-value="1" active-text="启用" inactive-text="停用" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="500" placeholder="备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" class="black-button" :loading="saving" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import adminFetch from '@/utils/adminFetch'

const BASE = '/api/v1/admin/content/visual-model'

const loading = ref(false)
const saving = ref(false)
const total = ref(0)
const modelList = ref([])
const query = reactive({ modelKey: '', displayName: '', modelType: '', status: '', page: 1, pageSize: 10 })

const dialogVisible = ref(false)
const isEdit = ref(false)
const emptyForm = () => ({
  modelId: null, modelKey: '', displayName: '', modelType: 'video', provider: 'aliyun',
  freeQuota: '', priceNote: '', defaultSize: '', durationSeconds: 0, sort: 0, isDefault: 0, status: '0', remark: ''
})
const form = reactive(emptyForm())

const typeLabel = (t) => ({ video: '生视频', image: '生图' }[t] || t)

const fetchModels = async () => {
  loading.value = true
  try {
    let url = `${BASE}/list?page=${query.page}&pageSize=${query.pageSize}`
    if (query.modelKey) url += `&modelKey=${encodeURIComponent(query.modelKey)}`
    if (query.displayName) url += `&displayName=${encodeURIComponent(query.displayName)}`
    if (query.modelType) url += `&modelType=${query.modelType}`
    if (query.status) url += `&status=${query.status}`
    const res = await adminFetch(url)
    const data = await res.json()
    if (data.code === 200) {
      modelList.value = data.rows || []
      total.value = data.total || 0
    } else {
      ElMessage.error(data.msg || '获取模型列表失败')
    }
  } catch (e) {
    ElMessage.error('获取模型列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  query.page = 1
  fetchModels()
}

const handleAdd = () => {
  isEdit.value = false
  Object.assign(form, emptyForm())
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(form, {
    modelId: row.modelId,
    modelKey: row.modelKey,
    displayName: row.displayName,
    modelType: row.modelType,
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

const handleSubmit = async () => {
  if (!form.modelKey || !form.modelKey.trim()) {
    ElMessage.warning('请填写模型标识')
    return
  }
  if (!form.displayName || !form.displayName.trim()) {
    ElMessage.warning('请填写模型名称')
    return
  }
  saving.value = true
  try {
    const res = await adminFetch(BASE, {
      method: isEdit.value ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form })
    })
    const data = await res.json()
    if (data.code === 200) {
      ElMessage.success(isEdit.value ? '修改成功' : '新增成功')
      dialogVisible.value = false
      fetchModels()
    } else {
      ElMessage.error(data.msg || '提交失败')
    }
  } catch (e) {
    ElMessage.error('提交失败')
  } finally {
    saving.value = false
  }
}

const handleSetDefault = async (row) => {
  try {
    const res = await adminFetch(`${BASE}/${row.modelId}/default`, { method: 'POST' })
    const data = await res.json()
    if (data.code === 200) {
      ElMessage.success(`已将「${row.displayName}」设为默认`)
      fetchModels()
    } else {
      ElMessage.error(data.msg || '设置失败')
    }
  } catch (e) {
    ElMessage.error('设置失败')
  }
}

const handleToggleStatus = async (row) => {
  const next = row.status === '0' ? '1' : '0'
  try {
    const res = await adminFetch(BASE, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId: row.modelId, status: next })
    })
    const data = await res.json()
    if (data.code === 200) {
      ElMessage.success(next === '0' ? '已启用' : '已停用')
      fetchModels()
    } else {
      ElMessage.error(data.msg || '操作失败')
    }
  } catch (e) {
    ElMessage.error('操作失败')
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除模型「${row.displayName}」？删除后创作者将无法再选择它。`, '删除确认', {
      confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning'
    })
  } catch (e) {
    return
  }
  try {
    const res = await adminFetch(`${BASE}/${row.modelId}`, { method: 'DELETE' })
    const data = await res.json()
    if (data.code === 200) {
      ElMessage.success('删除成功')
      fetchModels()
    } else {
      ElMessage.error(data.msg || '删除失败')
    }
  } catch (e) {
    ElMessage.error('删除失败')
  }
}

onMounted(fetchModels)
</script>

<style scoped>
.visual-model-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-title { margin: 0; font-size: 20px; font-weight: 600; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.search-bar { display: flex; gap: 10px; flex-wrap: wrap; }
.pagination-row { display: flex; justify-content: flex-end; margin-top: 14px; }
.action-buttons { display: flex; gap: 6px; flex-wrap: wrap; }
.model-key { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; }
.muted { color: #c0c4cc; }
.form-hint { margin-left: 10px; color: #909399; font-size: 12px; }
</style>
