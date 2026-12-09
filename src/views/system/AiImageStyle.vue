<template>
  <div class="style-head">
    <div class="style-hint">用户端三视图生成可按画风选择提示词组；某条提示词留空时，该环节回落系统内置默认提示词。</div>
    <el-button type="primary" class="black-button" @click="openAdd">新增画风</el-button>
  </div>
  <el-card shadow="never">
    <div class="style-toolbar">
      <el-input v-model="query.name" placeholder="画风名称" clearable @keyup.enter="search" />
      <el-button type="primary" class="black-button" @click="search">查询</el-button>
    </div>
    <el-table v-loading="loading" :data="list" style="width: 100%">
      <el-table-column prop="styleId" label="ID" width="70" />
      <el-table-column prop="styleName" label="画风名称" min-width="140" show-overflow-tooltip />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === '0' ? 'success' : 'info'">{{ row.status === '0' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="80" />
      <el-table-column label="已配置提示词" width="130">
        <template #default="{ row }">{{ row.promptCount }}/{{ promptSlots.length }}</template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
      <el-table-column prop="updateTime" label="更新时间" min-width="170" />
      <el-table-column label="操作" width="180">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dialogVisible" :title="form.styleId ? `编辑画风：${form.originName}` : '新增画风'" width="760px" destroy-on-close :close-on-click-modal="!saving" :show-close="!saving" :close-on-press-escape="!saving" top="5vh">
    <el-form label-width="90px" :disabled="saving">
      <div class="style-row">
        <el-form-item label="画风名称" required>
          <el-input v-model="form.styleName" maxlength="50" show-word-limit placeholder="如：2D 动漫、3D 动漫、写实" />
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
      <el-form-item label="备注">
        <el-input v-model="form.remark" maxlength="255" show-word-limit placeholder="选填，展示给用户端下拉提示时可参考" />
      </el-form-item>
      <el-divider content-position="left">提示词组</el-divider>
      <div class="prompt-note" v-text="tailHint"></div>
      <div v-for="slot in promptSlots" :key="slot.key" class="prompt-slot">
        <div class="prompt-label">
          {{ slot.label }}
          <span class="prompt-key">{{ slot.key }}</span>
          <span v-if="slot.variables" class="prompt-vars">可用变量：{{ slot.variables }}</span>
        </div>
        <el-input v-model="form.prompts[slot.key]" type="textarea" :rows="slot.rows" maxlength="20000"
          :placeholder="`留空则使用内置默认提示词（${slot.shortName}）`" />
      </div>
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

const BASE = '/api/v1/admin/content/ai-style'
// 画风与补充要求由用户端渲染后追加，模板不再承载这两个占位符（写成整行时留空会吃掉整条提示词）。
const tailHint = '「整体画风」「补充要求」由用户端在生成时自动追加到提示词末尾，模板里无需写 '
  + '{' + '{style}' + '} / ' + '{' + '{notes}' + '}。'
  + ' 构图要求请写在提示词开头（模型对开头最敏感），用「远景全身镜头 + 人物占比 + 上下留白百分比」这类正面可执行描述，'
  + '只写「严禁裁切」效果差；用户端不再出图后判裁切重画，一张就是一张额度。'
const promptSlots = [
  { key: 'ai.image.character_front', label: '人物·正面定稿', shortName: '人物正面', rows: 5, variables: 'name / meta / appearance / viewCaption / direction' },
  { key: 'ai.image.character_ref', label: '人物·侧/背（参考正面）', shortName: '人物侧背', rows: 5, variables: 'name / meta / appearance / viewCaption / direction' },
  { key: 'ai.image.character_negative', label: '人物·负向词', shortName: '人物负向', rows: 2, variables: '' },
  { key: 'ai.image.item_front', label: '道具·主视定稿', shortName: '道具主视', rows: 5, variables: 'name / desc / state / viewCaption / direction' },
  { key: 'ai.image.item_ref', label: '道具·侧/背（参考主视）', shortName: '道具侧背', rows: 5, variables: 'name / desc / state / viewCaption / direction' },
  { key: 'ai.image.item_negative', label: '道具·负向词', shortName: '道具负向', rows: 2, variables: '' }
]
const query = reactive({ name: '' })
const list = ref([])
const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const form = reactive({ styleId: null, originName: '', styleName: '', status: '0', sort: 0, remark: '', prompts: {} })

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
    ElMessage.error(error.message || '加载画风列表失败')
  } finally {
    loading.value = false
  }
}

function search() {
  load()
}

function resetForm() {
  form.styleId = null
  form.originName = ''
  form.styleName = ''
  form.status = '0'
  form.sort = 0
  form.remark = ''
  form.prompts = {}
  for (const slot of promptSlots) form.prompts[slot.key] = ''
}

function openAdd() {
  resetForm()
  dialogVisible.value = true
}

async function openEdit(row) {
  resetForm()
  form.styleId = row.styleId
  form.originName = row.styleName
  form.styleName = row.styleName
  form.status = row.status || '0'
  form.sort = row.sort ?? 0
  form.remark = row.remark || ''
  dialogVisible.value = true
  try {
    const result = await request(`${BASE}/${row.styleId}/prompts`)
    for (const item of result.data || []) {
      if (item.promptKey in form.prompts) form.prompts[item.promptKey] = item.content || ''
    }
  } catch (error) {
    ElMessage.error(error.message || '加载提示词失败')
  }
}

async function save() {
  if (!form.styleName.trim()) {
    ElMessage.warning('请填写画风名称')
    return
  }
  saving.value = true
  try {
    const body = {
      styleName: form.styleName.trim(),
      status: form.status,
      sort: form.sort,
      remark: form.remark,
      prompts: form.prompts
    }
    if (form.styleId) {
      await request(`${BASE}/${form.styleId}`, { method: 'PUT', body: JSON.stringify(body) })
      ElMessage.success('画风已更新')
    } else {
      await request(BASE, { method: 'POST', body: JSON.stringify(body) })
      ElMessage.success('画风已添加')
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
    await ElMessageBox.confirm(`确定删除画风「${row.styleName}」及其全部提示词吗？删除后用户端将无法选择该画风。`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await request(`${BASE}/${row.styleId}`, { method: 'DELETE' })
    ElMessage.success('画风已删除')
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
.prompt-slot {
  margin-bottom: 14px;
}
.prompt-note {
  margin: -6px 0 12px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.6;
}
.prompt-label {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
  font-weight: 600;
}
.prompt-key {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 400;
}
.prompt-vars {
  color: var(--el-text-color-placeholder);
  font-size: 12px;
  font-weight: 400;
}
.black-button {
  background-color: #1f1f1f;
  border-color: #1f1f1f;
}
</style>
