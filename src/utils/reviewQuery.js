// 审核列表按页签隔离目标类型：作品页签不能混进视频投稿，否则会出现错页签审核。
export function reviewListTargetType(target) {
  if (target === 'video') return 'video'
  if (target === 'work') return 'work'
  return ''
}
