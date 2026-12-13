<template>
  <div v-if="!chapters.length" class="content-tip">暂无章节内容</div>
  <template v-else-if="chapters.length <= COLLAPSE_THRESHOLD">
    <div v-for="(ch, idx) in chapters" :key="chapterKey(ch, idx)" class="chapter">
      <div class="chapter-title">第{{ ch.chapterNo }}章 {{ ch.chapterTitle || '' }}</div>
      <div class="chapter-body">{{ ch.content || '暂无正文' }}</div>
    </div>
  </template>
  <div v-else class="chapter-lazy">
    <el-collapse v-model="activeNames" class="chapter-collapse">
      <el-collapse-item
        v-for="(ch, idx) in visibleChapters"
        :key="chapterKey(ch, idx)"
        :name="chapterKey(ch, idx)"
      >
        <template #title>
          <span class="chapter-collapse-title">第{{ ch.chapterNo }}章 {{ ch.chapterTitle || '' }}</span>
        </template>
        <div v-if="openedSet.has(chapterKey(ch, idx))" class="chapter-body">{{ ch.content || '暂无正文' }}</div>
      </el-collapse-item>
    </el-collapse>
    <div v-if="remainingCount > 0" class="chapter-more">
      <span class="chapter-more-tip">已展示 {{ visibleChapters.length }} / {{ chapters.length }} 章</span>
      <el-button size="small" @click="loadMore">再加载 {{ nextStep }} 章</el-button>
      <el-button size="small" link type="primary" @click="showAll">加载全部目录</el-button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  chapters: { type: Array, default: () => [] }
})

const COLLAPSE_THRESHOLD = 5
const INITIAL_VISIBLE = 5
const INITIAL_EXPANDED = 3
const PAGE_STEP = 10

function chapterKey(ch, idx) {
  return ch?.chapterId != null ? String(ch.chapterId) : `idx-${idx}`
}

function defaultExpanded(list) {
  return (list || []).slice(0, INITIAL_EXPANDED).map((ch, idx) => chapterKey(ch, idx))
}

const visibleCount = ref(INITIAL_VISIBLE)
const activeNames = ref(defaultExpanded(props.chapters))

watch(
  () => props.chapters,
  (next) => {
    visibleCount.value = INITIAL_VISIBLE
    activeNames.value = defaultExpanded(next)
  }
)

const visibleChapters = computed(() => props.chapters.slice(0, visibleCount.value))
const remainingCount = computed(() => Math.max(0, props.chapters.length - visibleCount.value))
const nextStep = computed(() => Math.min(PAGE_STEP, remainingCount.value))
const openedSet = computed(() => new Set(activeNames.value))

function loadMore() {
  visibleCount.value = Math.min(props.chapters.length, visibleCount.value + PAGE_STEP)
}

function showAll() {
  visibleCount.value = props.chapters.length
}
</script>

<style scoped>
.chapter { margin-bottom: 14px; }
.chapter-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 6px;
}
.chapter-body {
  font-size: 14px;
  color: #303133;
  white-space: pre-wrap;
  line-height: 1.8;
  background: #f7f8fa;
  border-radius: 4px;
  padding: 8px 10px;
}
.content-tip {
  font-size: 13px;
  color: #909399;
  text-align: center;
  padding: 16px 0;
}
.chapter-collapse {
  border-top: none;
}
.chapter-collapse-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
.chapter-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 0 4px;
}
.chapter-more-tip {
  font-size: 12px;
  color: #909399;
}
</style>
