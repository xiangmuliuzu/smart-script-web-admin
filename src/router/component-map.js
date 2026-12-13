const MainLayout = () => import('@/layout/MainLayout.vue')
const Dashboard = () => import('@/views/dashboard/Dashboard.vue')
const ModuleScaffold = () => import('@/views/common/ModuleScaffold.vue')
const ReviewWorkbench = () => import('@/views/copyright/ReviewWorkbench.vue')
const AiReviewRules = () => import('@/views/copyright/AiReviewRules.vue')
const CopyrightAssets = () => import('@/views/copyright/CopyrightAssets.vue')
const CopyrightSealReview = () => import('@/views/copyright/SealReview.vue')
const WithdrawReview = () => import('@/views/copyright/WithdrawReview.vue')
const ContractManage = () => import('@/views/copyright/ContractManage.vue')
const SettlementManage = () => import('@/views/copyright/SettlementManage.vue')
const SettlementWithdrawManage = () => import('@/views/copyright/SettlementWithdrawManage.vue')
const IncomeManage = () => import('@/views/copyright/IncomeManage.vue')
const CopyrightCertManage = () => import('@/views/copyright/CopyrightCertManage.vue')
const CopyrightApplicationManage = () => import('@/views/copyright/CopyrightApplicationManage.vue')
const CopyrightCenterConfig = () => import('@/views/copyright/CopyrightCenterConfig.vue')
const ContentTag = () => import('@/views/content/tag/index.vue')
const ContentWork = () => import('@/views/content/work/index.vue')
const ContentBookstore = () => import('@/views/content/bookstore/index.vue')
const ContentRanking = () => import('@/views/content/ranking/index.vue')
const ContentPromotion = () => import('@/views/content/promotion/index.vue')
const ExternalDramaChannel = () => import('@/views/content/external-drama/channel/index.vue')
const ExternalDramaContent = () => import('@/views/content/external-drama/drama/index.vue')
const AuthOrders = () => import('@/views/trade/AuthOrders.vue')
const Inquiry = () => import('@/views/trade/Inquiry.vue')
const Demand = () => import('@/views/trade/Demand.vue')
const DemandDetail = () => import('@/views/trade/DemandDetail.vue')
const AdConfig = () => import('@/views/operation/AdConfig.vue')
const UserManageProduct = () => import('@/views/user/UserManage.vue')
const UserRealName = () => import('@/views/user/realname/index.vue')
const MessagesAnnouncements = () => import('@/views/support/MessagesAnnouncements.vue')
const ReceivedAnnouncements = () => import('@/views/support/ReceivedAnnouncements.vue')
const UserFeedback = () => import('@/views/user/feedback/index.vue')
const AiOperations = () => import('@/views/system/AiOperations.vue')
const SystemUser = () => import('@/views/system/user/index.vue')
const SystemRole = () => import('@/views/system/role/index.vue')
const SystemMenu = () => import('@/views/system/menu/index.vue')
const SystemDept = () => import('@/views/system/dept/index.vue')
const SystemPost = () => import('@/views/system/post/index.vue')
const SystemDict = () => import('@/views/system/dict/index.vue')
const SystemConfig = () => import('@/views/system/config/index.vue')
const WelfarePoints = () => import('@/views/welfare/WelfarePoints.vue')
const MonitorOperlog = () => import('@/views/monitor/operlog/index.vue')
const MonitorLogininfor = () => import('@/views/monitor/logininfor/index.vue')
const ChatSessions = () => import('@/views/chat/ChatSessions.vue')
const ChatDetail = () => import('@/views/chat/ChatDetail.vue')

/**
 * 服务端 component 标识 → 本地组件显式白名单。
 * 只回答“组件在哪里”；未登记标识一律拒绝。
 */
export const componentMap = {
  Layout: MainLayout,
  ParentView: MainLayout,

  'dashboard/Dashboard': Dashboard,
  'common/ModuleScaffold': ModuleScaffold,
  'copyright/ReviewWorkbench': ReviewWorkbench,
  'copyright/AiReviewRules': AiReviewRules,
  'copyright/CopyrightAssets': CopyrightAssets,
  'copyright/SealReview': CopyrightSealReview,
  'copyright/WithdrawReview': WithdrawReview,
  'copyright/ContractManage': ContractManage,
  'copyright/SettlementManage': SettlementManage,
  'copyright/SettlementWithdrawManage': SettlementWithdrawManage,
  'copyright/IncomeManage': IncomeManage,
  'copyright/CopyrightCertManage': CopyrightCertManage,
  'copyright/CopyrightApplicationManage': CopyrightApplicationManage,
  'copyright/CopyrightCenterConfig': CopyrightCenterConfig,
  'content/tag/index': ContentTag,
  'content/work/index': ContentWork,
  'content/bookstore/index': ContentBookstore,
  'content/ranking/index': ContentRanking,
  'content/promotion/index': ContentPromotion,
  'content/external-drama/channel/index': ExternalDramaChannel,
  'content/external-drama/drama/index': ExternalDramaContent,
  'trade/AuthOrders': AuthOrders,
  'trade/Inquiry': Inquiry,
  'trade/Demand': Demand,
  'trade/DemandDetail': DemandDetail,
  'operation/AdConfig': AdConfig,
  'user/UserManage': UserManageProduct,
  'user/realname/index': UserRealName,
  'user/message/index': MessagesAnnouncements,
  'support/MessagesAnnouncements': MessagesAnnouncements,
  'support/ReceivedAnnouncements': ReceivedAnnouncements,
  'user/feedback/index': UserFeedback,
  'system/AiOperations': AiOperations,
  'welfare/WelfarePoints': WelfarePoints,

  'system/user/index': SystemUser,
  'system/role/index': SystemRole,
  'system/menu/index': SystemMenu,
  'system/dept/index': SystemDept,
  'system/post/index': SystemPost,
  'system/dict/index': SystemDict,
  'system/config/index': SystemConfig,

  'monitor/operlog/index': MonitorOperlog,
  'monitor/logininfor/index': MonitorLogininfor,

  // A3 用户沟通（管理端菜单 component 标识，见 A3_20261008_002__chat_menu.sql）
  'chat/ChatSessions': ChatSessions,
  'chat/ChatDetail': ChatDetail
}

export function resolveComponent(component) {
  if (!component || typeof component !== 'string') return null
  return Object.prototype.hasOwnProperty.call(componentMap, component)
    ? componentMap[component]
    : null
}