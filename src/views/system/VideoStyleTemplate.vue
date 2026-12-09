<template>
  <div class="style-head">
    <div class="style-hint">用户端与 APP 生成视频时按这里维护的模板选择风格；套用后仍可在提示词框继续修改。接口不可用时客户端会回落各自内置模板。</div>
    <el-button type="primary" class="black-button" @click="openAdd">新增模板</el-button>
  </div>
  <el-card shadow="never">
    <div class="style-toolbar">
      <el-input v-model="query.name" placeholder="模板名称" clearable @keyup.enter="search" />
      <el-button type="primary" class="black-button" @click="search">查询</el-button>
    </div>
    <el-table v-loading="loading" :data="list" style="width: 100%">
      <el-table-column prop="templateId" label="ID" width="70" />
      <el-table-column prop="templateName" label="模板名称" min-width="130" show-overflow-tooltip />
      <el-table-column prop="summary" label="简介" min-width="180" show-overflow-tooltip />
      <el-table-column prop="prompt" label="提示词" min-width="260" show-overflow-tooltip />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === '0' ? 'success' : 'info'">{{ row.status === '0' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="80" />
      <el-table-column prop="updateTime" label="更新时间" min-width="170" />
      <el-table-column label="操作" width="180">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dialogVisible" :title="form.templateId ? `编辑模板：${form.originName}` : '新增模板'" width="720px" destroy-on-close :close-on-click-modal="!saving" :show-close="!saving" :close-on-press-escape="!saving" top="6vh">
    <el-form label-width="90px" :disabled="saving">
      <div class="style-row">
        <el-form-item label="模板名称" required>
          <el-input v-model="form.templateName" maxlength="50" show-word-limit placeholder="如：电影写实、水墨国风" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="0">启用</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" />
        </el-form-item>
      </div>
      <el-form-item label="简介">
        <el-input v-model="form.summary" maxlength="200" show-word-limit placeholder="一句话概括风格，展示在选择卡片上" />
      </el-form-item>
      <el-form-item label="提示词" required>
        <el-input v-model="form.prompt" type="textarea" :rows="10" maxlength="20000" show-word-limit
          placeholder="用户点选模板后会写入提示词框，可继续自由修改" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.remark" maxlength="255" show-word-limit placeholder="选填，仅管理端可见" />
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

const BASE = '/api/v1/admin/content/video-style'
const query = reactive({ name: '' })
const list = ref([])
const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const form = reactive({ templateId: null, originName: '', templateName: '', summary: '', prompt: '', status: '0', sort: 0, remark: '' })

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
    const params = new URLSearchParams()
    if (query.name.trim()) params.set('name', query.name.trim())
    const result = await request(`${BASE}/list?${params}`)
    list.value = result.data || []
  } catch (error) {
    ElMessage.error(error.message || '加载模板列表失败')
  } finally {
    loading.value = false
  }
}

function search() {
  load()
}

function resetForm() {
  form.templateId = null
  form.originName = ''
  form.templateName = ''
  form.summary = ''
  form.prompt = ''
  form.status = '0'
  form.sort = 0
  form.remark = ''
}

function openAdd() {
  resetForm()
  dialogVisible.value = true
}

function openEdit(row) {
  resetForm()
  form.templateId = row.templateId
  form.originName = row.templateName
  form.templateName = row.templateName
  form.summary = row.summary || ''
  form.prompt = row.prompt || ''
  form.status = row.status || '0'
  form.sort = row.sort ?? 0
  form.remark = row.remark || ''
  dialogVisible.value = true
}

async function save() {
  if (!form.templateName.trim()) {
    ElMessage.warning('请填写模板名称')
    return
  }
  if (!form.prompt.trim()) {
    ElMessage.warning('请填写提示词')
    return
  }
  saving.value = true
  try {
    const body = {
      templateName: form.templateName.trim(),
      summary: form.summary,
      prompt: form.prompt,
      status: form.status,
      sort: form.sort,
      remark: form.remark
    }
    if (form.templateId) {
      await request(`${BASE}/${form.templateId}`, { method: 'PUT', body: JSON.stringify(body) })
      ElMessage.success('模板已更新')
    } else {
      await request(BASE, { method: 'POST', body: JSON.stringify(body) })
      ElMessage.success('模板已添加')
    }
    dialogVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(`确定删除模板「${row.templateName}」吗？删除后用户端与 APP 将不再显示该模板。`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await request(`${BASE}/${row.templateId}`, { method: 'DELETE' })
    ElMessage.success('模板已删除')
    load()
  } catch (error) {
    ElMessage.error(error.message || '删除失败')
  }
}

onMounted(load)
</script>

<style scoped>
.style-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}
.style-hint {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.style-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.style-toolbar .el-input {
  width: 240px;
}
.style-row {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}
.black-button {
  background-color: #1f1f1f;
  border-color: #1f1f1f;
}
</style>
