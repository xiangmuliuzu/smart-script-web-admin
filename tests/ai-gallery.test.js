import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { parse } from '@vue/compiler-sfc'
import { reactive, ref } from 'vue'

class FormDataStub {
  constructor() { this.values = new Map() }
  append(key, value) { this.values.set(key, value) }
  get(key) { return this.values.get(key) }
}

const adminFetchSource = await readFile(new URL('../src/utils/adminFetch.js', import.meta.url), 'utf8')
const adminFetchCode = adminFetchSource.replace("import { getToken } from '@/utils/auth'", 'const getToken = () => ""')
const { adminFetchJson: rawAdminFetchJson } = await import(`data:text/javascript;base64,${Buffer.from(adminFetchCode).toString('base64')}`)

async function setup(adminFetch) {
  const source = await readFile(new URL('../src/views/system/AiGallery.vue', import.meta.url), 'utf8')
  const { descriptor, errors } = parse(source)
  assert.equal(errors.length, 0)
  const code = descriptor.scriptSetup.content
    .replace(/^import[\s\S]*?from ['"][^'"]+['"]\r?$/gm, '')
    .replaceAll('import.meta.env', '{}')
  const context = {
    reactive, ref, URLSearchParams, FormData: FormDataStub,
    adminFetchJson: (url, options) => rawAdminFetchJson(url, options, adminFetch),
    onMounted() {},
    ElMessage: { error() {}, warning() {}, success() {} },
    ElMessageBox: { confirm: async () => true }
  }
  runInNewContext(`${code}\nthis.page = { form, selected, batchForm, dialogVisible, selectFile, save, saveBatch }`, context)
  return context.page
}

const response = (code, extra = {}) => ({ ok: code < 400, status: code, json: async () => ({ code, ...extra }) })

test('逐张命名，失败项重试时不重复上传成功项', async () => {
  const uploads = []
  const page = await setup(async (url, options = {}) => {
    if (!url.endsWith('/upload')) return response(200, { rows: [], total: 0 })
    uploads.push({ file: options.body.get('file').name, name: options.body.get('name') })
    return uploads.length === 2 ? response(400, { msg: '格式错误' }) : response(200)
  })
  page.selectFile({ target: { files: [{ name: 'one.jpg', size: 1 }, { name: 'two.png', size: 2 }] } })
  assert.equal(page.form.files[0].name, 'one')
  assert.equal(page.form.files[1].name, 'two')
  page.form.files[0].name = '第一张'
  page.form.files[1].name = '第二张'
  page.form.style = '2d'
  page.dialogVisible.value = true
  await page.save()
  assert.deepEqual(uploads, [{ file: 'one.jpg', name: '第一张' }, { file: 'two.png', name: '第二张' }])
  assert.equal(page.form.files[0].status, 'success')
  assert.equal(page.form.files[1].status, 'failed')
  assert.equal(page.dialogVisible.value, true)
  await page.save()
  assert.equal(uploads.length, 3)
  assert.equal(uploads[2].name, '第二张')
  assert.equal(page.form.files[1].status, 'success')
})

test('网络异常导致结果不确定时不会重复提交', async () => {
  let uploads = 0
  const page = await setup(async url => {
    if (!url.endsWith('/upload')) return response(200, { rows: [], total: 0 })
    uploads++
    throw new Error('网络中断')
  })
  page.selectFile({ target: { files: [{ name: 'one.jpg', size: 1 }] } })
  page.form.style = '2d'
  await page.save()
  assert.equal(page.form.files[0].status, 'unknown')
  await page.save()
  assert.equal(uploads, 1)
})

test('批量编辑只发送选定字段，成功后清除选择', async () => {
  const requests = []
  const page = await setup(async (url, options = {}) => {
    requests.push({ url, body: options.body })
    return response(200, { rows: [], total: 0 })
  })
  page.selected.value = [{ id: 1 }, { id: 2 }]
  page.batchForm.style = '2d'
  await page.saveBatch()
  assert.deepEqual(JSON.parse(requests[0].body), { ids: [1, 2], type: null, style: '2d' })
  assert.equal(page.selected.value.length, 0)
})
