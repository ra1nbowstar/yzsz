<template>
	<view class="jars-page">
		<!-- 顶部 Tab -->
		<view class="tab-bar">
			<view
				class="tab-item"
				:class="{ active: activeTab === 'held' }"
				@tap="onTabChange('held')"
			>
				<text class="tab-text">我持有的</text>
			</view>
			<view
				class="tab-item"
				:class="{ active: activeTab === 'sold' }"
				@tap="onTabChange('sold')"
			>
				<text class="tab-text">我卖出的</text>
			</view>
			<view
				class="tab-item"
				:class="{ active: activeTab === 'queue' }"
				@tap="onTabChange('queue')"
			>
				<text class="tab-text">全站排队</text>
			</view>
		</view>

		<!-- ============ 我持有的 ============ -->
		<block v-if="activeTab === 'held'">
			<!-- 顶部统计 -->
			<view class="summary-bar">
				<view class="summary-item">
					<text class="summary-num">{{ total }}</text>
					<text class="summary-label">名下酒坛</text>
				</view>
				<view class="summary-divider" />
				<view class="summary-item">
					<text class="summary-num">{{ heldCount }}/{{ jarLimit }}</text>
					<text class="summary-label">未提货</text>
				</view>
				<view class="summary-divider" />
				<view class="summary-item">
					<text class="summary-num">{{ jarsRemaining }}</text>
					<text class="summary-label">还能买</text>
				</view>
			</view>
			<view v-if="jarsRemaining <= 0" class="limit-tip">
				<text>名下未提货的酒坛已达 {{ jarLimit }} 坛上限，无法再购买</text>
			</view>

			<!-- 状态筛选 -->
			<scroll-view class="filter-bar" scroll-x>
				<view
					v-for="opt in statusOptions"
					:key="opt.value"
					class="filter-chip"
					:class="{ active: statusFilter === opt.value }"
					@tap="onFilterChange(opt.value)"
				>
					<text class="filter-text">{{ opt.label }}</text>
				</view>
			</scroll-view>

			<!-- 搜索 -->
			<view class="search-bar">
				<input
					class="search-input"
					v-model="keyword"
					placeholder="搜索合同编码"
					confirm-type="search"
					@confirm="onSearch"
				/>
				<view class="search-btn" @tap="onSearch">搜索</view>
			</view>

			<!-- 列表 -->
			<view class="jar-list">
				<view class="jar-item" v-for="item in list" :key="item.jarId">
					<view class="item-head">
						<text class="item-contract">{{ item.contractNo }}</text>
						<text class="item-status" :class="'status-' + item.status">{{ item.statusText }}</text>
					</view>

					<view class="item-row">
						<text class="row-key">金额</text>
						<text class="row-val price">¥{{ item.priceYuan }}</text>
					</view>
					<view class="item-row">
						<text class="row-key">规格</text>
						<text class="row-val">{{ item.weightJin }} 斤坛装</text>
					</view>
					<view class="item-row" v-if="item.queuePosition">
						<text class="row-key">排队序号</text>
						<text class="row-val queue">#{{ item.queuePosition }}</text>
					</view>
					<view class="item-row" v-if="item.acquiredAt">
						<text class="row-key">获得时间</text>
						<text class="row-val">{{ item.acquiredAt }}</text>
					</view>
					<view class="item-row" v-if="item.voidedAt">
						<text class="row-key">提货时间</text>
						<text class="row-val">{{ item.voidedAt }}</text>
					</view>

					<!-- 不可售原因 -->
					<view v-if="item.blockedReason" class="blocked-tip">
						<text>{{ item.blockedReason }}</text>
					</view>

					<!-- 操作区 -->
					<view class="item-actions">
						<view v-if="item.canPickup" class="act-btn danger" @tap.stop="onPickup(item)">
							<text class="act-text">我要提货</text>
						</view>
						<view v-if="item.jarQrcode" class="act-btn" @tap.stop="previewQrcode(item.jarQrcode)">
							<text class="act-text">专属码</text>
						</view>
						<view v-if="item.canTrace" class="act-btn" @tap.stop="onTrace(item)">
							<text class="act-text">溯源</text>
						</view>
					</view>
				</view>

				<view class="empty" v-if="!loading && list.length === 0">
					<text class="empty-text">{{ errorMsg || '暂无酒坛' }}</text>
				</view>

				<view class="load-more" v-if="list.length > 0">
					<text v-if="loading">加载中...</text>
					<text v-else-if="hasMore" @tap="loadMore">加载更多</text>
					<text v-else class="no-more">没有更多了</text>
				</view>
			</view>
		</block>

		<!-- ============ 我卖出的 ============ -->
		<block v-else-if="activeTab === 'sold'">
			<view class="sold-hint">
				<text>已转手给他人的酒坛，仅供查看流转记录</text>
			</view>

			<!-- 状态筛选 -->
			<scroll-view class="filter-bar" scroll-x>
				<view
					v-for="opt in soldStatusOptions"
					:key="opt.value"
					class="filter-chip"
					:class="{ active: soldStatusFilter === opt.value }"
					@tap="onSoldStatusChange(opt.value)"
				>
					<text class="filter-text">{{ opt.label }}</text>
				</view>
			</scroll-view>

			<!-- 搜索 -->
			<view class="search-bar">
				<input
					class="search-input"
					v-model="soldKeyword"
					placeholder="搜索合同编码 / 买家姓名 / 手机号"
					confirm-type="search"
					@confirm="onSoldSearch"
				/>
				<view class="search-btn" @tap="onSoldSearch">搜索</view>
			</view>

			<!-- 列表 -->
			<view class="jar-list">
				<view class="sold-item" v-for="item in soldList" :key="item.recordNo">
					<view class="item-head">
						<text class="item-contract">{{ item.contractNo }}</text>
						<text class="item-status" :class="'status-' + item.status">{{ item.statusText }}</text>
					</view>

					<view class="party-box">
						<text class="party-tag buyer">买家</text>
						<view class="party-main">
							<text class="party-name">{{ item.buyerName || '--' }}</text>
							<text class="party-phone">{{ item.buyerPhone || '' }}</text>
						</view>
					</view>

					<view class="item-row" v-if="item.queuedAt">
						<text class="row-key">成交时间</text>
						<text class="row-val">{{ item.queuedAt }}</text>
					</view>
					<view class="item-row" v-if="item.sourceOrderNo">
						<text class="row-key">来源单号</text>
						<text class="row-val mono">{{ item.sourceOrderNo }}</text>
					</view>

					<view class="item-actions">
						<view class="act-btn" @tap.stop="onTrace({ contractNo: item.contractNo })">
							<text class="act-text">溯源</text>
						</view>
					</view>
				</view>

				<view class="empty" v-if="!soldLoading && soldList.length === 0">
					<text class="empty-text">{{ soldErrorMsg || '暂无卖出记录' }}</text>
				</view>

				<view class="load-more" v-if="soldList.length > 0">
					<text v-if="soldLoading">加载中...</text>
					<text v-else-if="soldHasMore" @tap="loadMoreSold">加载更多</text>
					<text v-else class="no-more">没有更多了</text>
				</view>
			</view>
		</block>

		<!-- ============ 全站排队（公开池） ============ -->
		<block v-else>
			<view class="sold-hint">
				<text>全站藏酒排队公示，按先进先出排序。提货请到「我持有的」操作</text>
			</view>

			<!-- 搜索 -->
			<view class="search-bar">
				<input
					class="search-input"
					v-model="queueKeyword"
					placeholder="搜索合同编码 / 手机号 / 昵称"
					confirm-type="search"
					@confirm="onQueueSearch"
				/>
				<view class="search-btn" @tap="onQueueSearch">搜索</view>
			</view>

			<!-- 列表 -->
			<view class="jar-list">
				<view class="queue-item" v-for="(item, i) in queueList" :key="item.recordNo || i">
					<view class="queue-main">
						<view class="item-head">
							<text class="item-index">#{{ item.position || i + 1 }}</text>
							<text class="item-contract">{{ item.contractNo }}</text>
							<text v-if="item.isMine" class="mine-tag">我的</text>
							<text class="item-status" :class="'status-' + item.status">{{ item.statusText }}</text>
						</view>

						<view class="party-box">
							<text class="party-tag buyer">持有人</text>
							<view class="party-main">
								<text class="party-name">{{ item.buyerName || '--' }}</text>
								<text class="party-phone">{{ item.buyerPhone || '' }}</text>
							</view>
						</view>

						<view class="item-row" v-if="item.queuedAt">
							<text class="row-key">排队时间</text>
							<text class="row-val">{{ item.queuedAt }}</text>
						</view>

						<view class="item-actions">
							<view class="act-btn" @tap.stop="onTrace({ contractNo: item.contractNo })">
								<text class="act-text">溯源</text>
							</view>
						</view>
					</view>

					<image
						v-if="item.buyerQrcode"
						class="item-qrcode"
						:src="item.buyerQrcode"
						mode="aspectFit"
						@tap="previewQrcode(item.buyerQrcode)"
					/>
					<!-- 无收款码：持有人未满 6 星且未进件，暂不可售 -->
					<view v-else class="item-noqr">
						<text class="no-qrcode-tip">待升 6 星或进件后可售</text>
					</view>
				</view>

				<view class="empty" v-if="!queueLoading && queueList.length === 0">
					<text class="empty-text">{{ queueErrorMsg || '暂无排队记录' }}</text>
				</view>

				<view class="load-more" v-if="queueList.length > 0">
					<text v-if="queueLoading">加载中...</text>
					<text v-else-if="queueHasMore" @tap="loadMoreQueue">加载更多</text>
					<text v-else class="no-more">没有更多了</text>
				</view>
			</view>
		</block>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import {
	getMyWineJars,
	getWineCellarRecords,
	getWineQueue,
	getWineDirector,
	chooseWinePostPayAction,
	getWineJarEvents
} from '@/api/wine.js'

/** 未交付酒坛上限（后端 UNDELIVERED_JAR_LIMIT 固定 6） */
const JAR_LIMIT = 6

/** 「我持有的」：状态主体是本人 */
const STATUS_TEXT = {
	owned: '未上架',
	listed: '在售',
	locked: '锁定中',
	delivering: '配送中',
	delivered: '已交付',
	cellared: '已藏酒',
	voided: '已提货'
}

/** 「我卖出的」：状态主体是买家，与持有 tab 明确区分 */
const SOLD_STATUS_TEXT = {
	queued: '买家排队中',
	cellared: '买家已藏酒',
	sold: '已卖出',
	picked_up_voided: '买家已提货'
}

/** 「全站排队」：公开池，后端固定只返回 queued */
const QUEUE_STATUS_TEXT = {
	queued: '排队中',
	cellared: '已入库',
	sold: '已售出',
	picked_up_voided: '已提货'
}

const statusOptions = [
	{ label: '全部', value: '' },
	{ label: '在售', value: 'listed' },
	{ label: '已藏酒', value: 'cellared' },
	{ label: '未上架', value: 'owned' },
	{ label: '已提货', value: 'voided' }
]

const soldStatusOptions = [
	{ label: '全部', value: '' },
	{ label: '已卖出', value: 'sold' },
	{ label: '买家排队中', value: 'queued' },
	{ label: '买家已藏酒', value: 'cellared' },
	{ label: '买家已提货', value: 'picked_up_voided' }
]

const activeTab = ref('held')
const currentUserId = ref('')

const pageSize = 20

// ---------- 我持有的 ----------
const keyword = ref('')
const statusFilter = ref('')
const list = ref([])
const page = ref(1)
const hasMore = ref(true)
const loading = ref(false)
const errorMsg = ref('')
const total = ref(0)

/** 未提货数 / 上限 / 剩余额度：来自后端 /wine/director，不受分页影响 */
const heldCount = ref(0)
const jarLimit = ref(JAR_LIMIT)
const jarsRemaining = ref(JAR_LIMIT)

// ---------- 我卖出的 ----------
const soldKeyword = ref('')
const soldStatusFilter = ref('')
const soldList = ref([])
const soldPage = ref(1)
const soldHasMore = ref(true)
const soldLoading = ref(false)
const soldErrorMsg = ref('')

// ---------- 全站排队 ----------
const queueKeyword = ref('')
const queueList = ref([])
const queuePage = ref(1)
const queueHasMore = ref(true)
const queueLoading = ref(false)
const queueErrorMsg = ref('')

const formatTime = (v) => {
	if (!v) return ''
	const s = String(v).replace('T', ' ')
	return s.length >= 16 ? s.slice(0, 16) : s
}

const toItem = (it) => {
	const status = it.status || ''
	const canSell = status === 'listed' || status === 'cellared'
	return {
		jarId: String(it.jar_id || ''),
		contractNo: it.contract_no || '',
		status,
		statusText: STATUS_TEXT[status] || status || '',
		priceYuan: (Number(it.wine_price_fen || 0) / 100).toFixed(2),
		weightJin: String(Number(it.weight_jin || 0)),
		queuePosition: it.queue_position ?? null,
		acquiredAt: formatTime(it.acquired_at),
		voidedAt: formatTime(it.voided_at),
		blockedReason: canSell && !it.can_buy ? (it.buy_blocked_reason || '') : '',
		// 已藏酒/在售且未作废未交付 → 可提货（编码永久作废，不可逆）
		canPickup: (status === 'cellared' || status === 'listed') && !!it.jar_id,
		jarQrcode: it.qrcode || '',
		canTrace: !!it.contract_no
	}
}

const toSoldItem = (it) => {
	const status = it.status || ''
	return {
		recordNo: it.record_no || '',
		contractNo: it.contract_no || '',
		status,
		statusText: SOLD_STATUS_TEXT[status] || status || '',
		buyerName: it.buyer_name || '',
		buyerPhone: it.buyer_phone || '',
		sourceOrderNo: it.source_order_no || '',
		queuedAt: formatTime(it.queued_at || it.created_at)
	}
}

const toQueueItem = (it) => {
	const status = it.status || ''
	const buyerId = String(it.buyer_id || '')
	return {
		recordNo: it.record_no || '',
		contractNo: it.contract_no || '',
		status,
		statusText: QUEUE_STATUS_TEXT[status] || status || '',
		buyerName: it.buyer_name || '',
		buyerPhone: it.buyer_phone || '',
		buyerQrcode: it.buyer_qrcode || '',
		position: it.queue_position ?? null,
		queuedAt: formatTime(it.queued_at || it.created_at),
		// 仅用于打「我的」角标，不承载任何操作，避免客户端比对不可靠导致误操作
		isMine: !!currentUserId.value && buyerId === currentUserId.value
	}
}

const ensureLogin = () => {
	const token = uni.getStorageSync('token')
	if (!token) {
		uni.showToast({ title: '请先登录', icon: 'none' })
		setTimeout(() => uni.reLaunch({ url: '/pages/index/index' }), 800)
		return false
	}
	const u = uni.getStorageSync('userInfo') || {}
	currentUserId.value = String(u.user_id ?? u.id ?? u.userId ?? '')
	return true
}

/** 拉取额度信息（未提货数 / 上限 / 剩余），失败不阻塞列表 */
const loadQuota = async () => {
	try {
		const res = await getWineDirector()
		const d = (res && res.data) || res || {}
		heldCount.value = Number(d.held_undelivered_jars || 0)
		jarLimit.value = Number(d.jar_limit || JAR_LIMIT)
		jarsRemaining.value = Number(d.jars_remaining ?? (jarLimit.value - heldCount.value))
	} catch (e) {
		console.warn('[我的酒坛] 额度加载失败', e)
	}
}

const load = async (reset = false) => {
	if (loading.value) return
	if (!reset && !hasMore.value) return
	if (!ensureLogin()) return
	loading.value = true
	if (reset) {
		page.value = 1
		list.value = []
		hasMore.value = true
		errorMsg.value = ''
		// 额度只在重置时刷新，避免翻页时重复请求
		loadQuota()
	}
	try {
		const params = { page: page.value, page_size: pageSize }
		const kw = String(keyword.value || '').trim()
		if (kw) params.keyword = kw
		if (statusFilter.value) params.status = statusFilter.value

		const res = await getMyWineJars(params)
		const d = (res && res.data) || res || {}
		const items = d.items || d.rows || d.list || []
		const mapped = items.map(toItem)
		list.value = reset ? mapped : [...list.value, ...mapped]
		total.value = Number(d.pagination?.total ?? d.total ?? 0)
		hasMore.value = d.pagination?.has_more !== undefined
			? !!d.pagination.has_more
			: mapped.length >= pageSize
		if (hasMore.value) page.value++
	} catch (e) {
		console.warn('[我的酒坛] 加载失败', e)
		errorMsg.value = '加载失败，请稍后重试'
	} finally {
		loading.value = false
	}
}

const loadSold = async (reset = false) => {
	if (soldLoading.value) return
	if (!reset && !soldHasMore.value) return
	if (!ensureLogin()) return
	soldLoading.value = true
	if (reset) {
		soldPage.value = 1
		soldList.value = []
		soldHasMore.value = true
		soldErrorMsg.value = ''
	}
	try {
		const params = {
			page: soldPage.value,
			page_size: pageSize,
			scope: 'mine',
			role: 'seller'
		}
		if (soldStatusFilter.value) params.status = soldStatusFilter.value
		const kw = String(soldKeyword.value || '').trim()
		if (kw) params.keyword = kw

		const res = await getWineCellarRecords(params)
		const d = (res && res.data) || res || {}
		const items = d.items || d.rows || d.list || []
		const mapped = items.map(toSoldItem)
		soldList.value = reset ? mapped : [...soldList.value, ...mapped]
		soldHasMore.value = d.has_more !== undefined
			? !!d.has_more
			: mapped.length >= pageSize
		if (soldHasMore.value) soldPage.value++
	} catch (e) {
		console.warn('[卖出记录] 加载失败', e)
		soldErrorMsg.value = '加载失败，请稍后重试'
	} finally {
		soldLoading.value = false
	}
}

const loadQueue = async (reset = false) => {
	if (queueLoading.value) return
	if (!reset && !queueHasMore.value) return
	if (!ensureLogin()) return
	queueLoading.value = true
	if (reset) {
		queuePage.value = 1
		queueList.value = []
		queueHasMore.value = true
		queueErrorMsg.value = ''
	}
	try {
		const params = { page: queuePage.value, page_size: pageSize }
		const kw = String(queueKeyword.value || '').trim()
		if (kw) params.keyword = kw

		const res = await getWineQueue(params)
		const d = (res && res.data) || res || {}
		const items = d.items || d.rows || d.list || []
		const mapped = items.map(toQueueItem)
		queueList.value = reset ? mapped : [...queueList.value, ...mapped]
		queueHasMore.value = d.has_more !== undefined
			? !!d.has_more
			: mapped.length >= pageSize
		if (queueHasMore.value) queuePage.value++
	} catch (e) {
		console.warn('[全站排队] 加载失败', e)
		queueErrorMsg.value = '加载失败，请稍后重试'
	} finally {
		queueLoading.value = false
	}
}

const onTabChange = (tab) => {
	if (activeTab.value === tab) return
	activeTab.value = tab
	if (tab === 'held') {
		if (list.value.length === 0) load(true)
	} else if (tab === 'sold') {
		if (soldList.value.length === 0) loadSold(true)
	} else {
		if (queueList.value.length === 0) loadQueue(true)
	}
}

const onSearch = () => load(true)
const loadMore = () => {
	if (hasMore.value && !loading.value) load(false)
}
const onFilterChange = (val) => {
	if (statusFilter.value === val) return
	statusFilter.value = val
	load(true)
}

const onSoldSearch = () => loadSold(true)
const loadMoreSold = () => {
	if (soldHasMore.value && !soldLoading.value) loadSold(false)
}
const onSoldStatusChange = (val) => {
	if (soldStatusFilter.value === val) return
	soldStatusFilter.value = val
	loadSold(true)
}

const onQueueSearch = () => loadQueue(true)
const loadMoreQueue = () => {
	if (queueHasMore.value && !queueLoading.value) loadQueue(false)
}

/** 提货：合同编码永久作废，不可再卖出或退款 */
const onPickup = (item) => {
	uni.showModal({
		title: '确认提货',
		content: `合同编码 ${item.contractNo} 提货后将永久作废，且不可再卖出或退款。确定提货吗？`,
		confirmText: '确认提货',
		confirmColor: '#e74c3c',
		success: async (res) => {
			if (!res.confirm) return
			uni.showLoading({ title: '处理中...' })
			try {
				await chooseWinePostPayAction(item.contractNo, 'pickup')
				uni.hideLoading()
				uni.showToast({ title: '已提货，编码已作废' })
				// 提货后排队池里这条会消失，一并刷新
				setTimeout(() => {
					load(true)
					if (queueList.value.length) loadQueue(true)
				}, 1200)
			} catch (e) {
				uni.hideLoading()
				uni.showModal({
					title: '提货失败',
					content: e?.message || '请稍后重试',
					showCancel: false
				})
			}
		}
	})
}

const previewQrcode = (url) => {
	if (!url) return
	uni.previewImage({ urls: [url], current: url })
}

/** 溯源：按合同编码看权属变更记录 */
const onTrace = async (item) => {
	uni.showLoading({ title: '加载中...' })
	try {
		const res = await getWineJarEvents(item.contractNo, { page: 1, page_size: 20 })
		const d = (res && res.data) || res || {}
		const items = d.items || []
		uni.hideLoading()
		if (!items.length) {
			uni.showModal({ title: '权属记录', content: '暂无流转记录', showCancel: false })
			return
		}
		const lines = items.map((ev, i) => {
			const t = formatTime(ev.created_at)
			return `${i + 1}. ${t}\n   ${ev.from_user_id} → ${ev.to_user_id}（${ev.reason}）`
		})
		uni.showModal({
			title: `权属记录 · ${item.contractNo}`,
			content: lines.join('\n'),
			showCancel: false
		})
	} catch (e) {
		uni.hideLoading()
		uni.showModal({
			title: '加载失败',
			content: e?.message || '请稍后重试',
			showCancel: false
		})
	}
}

onShow(() => {
	if (activeTab.value === 'held') {
		load(true)
	} else if (activeTab.value === 'sold') {
		loadSold(true)
	} else {
		loadQueue(true)
	}
})
</script>

<style scoped>
.jars-page {
	min-height: 100vh;
	background: #f5f5f5;
	padding-bottom: 40rpx;
}

.tab-bar {
	display: flex;
	background: #fff;
	border-bottom: 1rpx solid #eee;
}
.tab-item {
	flex: 1;
	padding: 26rpx 0;
	text-align: center;
	position: relative;
}
.tab-item.active::after {
	content: '';
	position: absolute;
	left: 50%;
	bottom: 0;
	transform: translateX(-50%);
	width: 80rpx;
	height: 6rpx;
	background: #d4a24c;
	border-radius: 3rpx;
}
.tab-text {
	font-size: 28rpx;
	color: #999;
}
.tab-item.active .tab-text {
	color: #d4a24c;
	font-weight: 500;
}

.sold-hint {
	margin: 20rpx 30rpx;
	padding: 16rpx 20rpx;
	background: #f1efe8;
	border-radius: 12rpx;
	font-size: 22rpx;
	color: #888780;
}

.summary-bar {
	display: flex;
	align-items: center;
	background: #fff;
	padding: 28rpx 0;
	margin-bottom: 20rpx;
}
.summary-item {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8rpx;
}
.summary-num {
	font-size: 40rpx;
	font-weight: bold;
	color: #d4a24c;
}
.summary-label {
	font-size: 22rpx;
	color: #999;
}
.summary-divider {
	width: 1rpx;
	height: 56rpx;
	background: #eee;
}

.limit-tip {
	margin: 0 30rpx 20rpx;
	padding: 16rpx 20rpx;
	background: #fff3e0;
	border-radius: 12rpx;
	font-size: 24rpx;
	color: #e67e22;
}

.filter-bar {
	white-space: nowrap;
	background: #fff;
	padding: 20rpx 30rpx;
	margin-bottom: 20rpx;
}
.filter-chip {
	display: inline-block;
	padding: 10rpx 28rpx;
	margin-right: 16rpx;
	background: #f5f5f5;
	border-radius: 32rpx;
}
.filter-chip.active {
	background: #d4a24c;
}
.filter-text {
	font-size: 24rpx;
	color: #666;
}
.filter-chip.active .filter-text {
	color: #fff;
}

.search-bar {
	display: flex;
	gap: 16rpx;
	padding: 20rpx 30rpx;
	background: #fff;
	margin-bottom: 20rpx;
}
.search-input {
	flex: 1;
	height: 72rpx;
	padding: 0 20rpx;
	background: #f5f5f5;
	border-radius: 36rpx;
	font-size: 26rpx;
}
.search-btn {
	padding: 0 28rpx;
	height: 72rpx;
	line-height: 72rpx;
	background: #3d6bff;
	color: #fff;
	border-radius: 36rpx;
	font-size: 26rpx;
}

.jar-list {
	margin: 0 30rpx;
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}
.jar-item,
.sold-item {
	background: #fff;
	border-radius: 16rpx;
	padding: 24rpx;
}

/* 全站排队：左侧信息 + 右侧收款码 */
.queue-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	background: #fff;
	border-radius: 16rpx;
	padding: 24rpx;
}
.queue-main {
	flex: 1;
	min-width: 0;
}

.item-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 16rpx;
	gap: 12rpx;
}
.item-contract {
	font-size: 28rpx;
	font-weight: 600;
	color: #333;
	font-family: monospace;
	flex: 1;
	min-width: 0;
}
.item-index {
	font-size: 26rpx;
	font-weight: bold;
	color: #3d6bff;
	flex-shrink: 0;
}
.mine-tag {
	font-size: 20rpx;
	padding: 4rpx 12rpx;
	border-radius: 6rpx;
	background: #fff8e6;
	color: #d4a24c;
	flex-shrink: 0;
}
.item-status {
	font-size: 22rpx;
	padding: 4rpx 12rpx;
	border-radius: 8rpx;
	background: #f5f5f5;
	color: #999;
	flex-shrink: 0;
}
.status-listed {
	background: #e8f0fe;
	color: #3d6bff;
}
.status-cellared {
	background: #e8f5e9;
	color: #4caf50;
}
.status-owned {
	background: #fff8e6;
	color: #d4a24c;
}
.status-locked {
	background: #fff3e0;
	color: #ff9800;
}
.status-queued {
	background: #fff3e0;
	color: #ff9800;
}
.status-sold {
	background: #e8f0fe;
	color: #3d6bff;
}
.status-voided,
.status-picked_up_voided {
	background: #f5f5f5;
	color: #999;
}

.item-row {
	display: flex;
	justify-content: space-between;
	padding: 6rpx 0;
}
.row-key {
	font-size: 24rpx;
	color: #999;
}
.row-val {
	font-size: 24rpx;
	color: #333;
}
.row-val.price {
	color: #d4a24c;
	font-weight: 500;
}
.row-val.queue {
	color: #3d6bff;
	font-weight: 500;
}
.row-val.mono {
	font-family: monospace;
	font-size: 22rpx;
}

.party-box {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 12rpx 0;
	border-bottom: 1rpx solid #f5f5f5;
	margin-bottom: 8rpx;
}
.party-tag {
	font-size: 20rpx;
	padding: 4rpx 12rpx;
	border-radius: 6rpx;
	flex-shrink: 0;
}
.party-tag.buyer {
	background: #e8f5e9;
	color: #4caf50;
}
.party-main {
	display: flex;
	align-items: baseline;
	gap: 16rpx;
	flex: 1;
	min-width: 0;
}
.party-name {
	font-size: 26rpx;
	color: #333;
}
.party-phone {
	font-size: 24rpx;
	color: #999;
}

.blocked-tip {
	margin-top: 12rpx;
	padding: 12rpx 16rpx;
	background: #fff8e6;
	border-radius: 8rpx;
	font-size: 22rpx;
	color: #8a6d1f;
}

.item-actions {
	display: flex;
	flex-wrap: wrap;
	gap: 16rpx;
	margin-top: 16rpx;
}
.act-btn {
	padding: 10rpx 28rpx;
	border: 2rpx solid #d4a24c;
	border-radius: 28rpx;
}
.act-btn.danger {
	border-color: #e8a0a0;
}
.act-text {
	font-size: 24rpx;
	color: #d4a24c;
}
.act-btn.danger .act-text {
	color: #e74c3c;
}

.item-qrcode {
	width: 80rpx;
	height: 80rpx;
	margin-left: 20rpx;
	border-radius: 8rpx;
	flex-shrink: 0;
}

/* 无收款码占位：与二维码同尺寸，避免布局塌陷 */
.item-noqr {
	width: 80rpx;
	margin-left: 20rpx;
	flex-shrink: 0;
	display: flex;
	align-items: center;
	justify-content: center;
}
.no-qrcode-tip {
	font-size: 18rpx;
	line-height: 1.35;
	color: #d4a24c;
	text-align: center;
}

.empty {
	padding: 120rpx 0;
	text-align: center;
}
.empty-text {
	font-size: 26rpx;
	color: #bbb;
}
.load-more {
	padding: 30rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #3d6bff;
}
.no-more {
	color: #bbb;
}
</style>
