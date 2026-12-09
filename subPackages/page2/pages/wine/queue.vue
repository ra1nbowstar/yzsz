<template>
	<view class="queue-page">
		<!-- 搜索 -->
		<view class="search-bar">
			<input
				class="search-input"
				v-model="keyword"
				placeholder="搜索合同编码 / 手机号 / 昵称"
				confirm-type="search"
				@confirm="onSearch"
			/>
			<view class="search-btn" @tap="onSearch">搜索</view>
		</view>

		<!-- 列表 -->
		<view class="queue-list">
			<view class="queue-item" v-for="(item, i) in list" :key="item.recordNo || i">
				<view class="item-main">
					<view class="item-top">
						<text class="item-index">#{{ item.position || i + 1 }}</text>
						<text class="item-contract">{{ item.contractNo }}</text>
						<text class="item-status" :class="'status-' + item.status">{{ item.statusText }}</text>
					</view>
					<view class="item-buyer">
						<text class="buyer-name">{{ item.buyerName || '--' }}</text>
						<text class="buyer-phone">{{ item.buyerPhone || '' }}</text>
					</view>
					<text class="item-time">{{ item.queuedAt }}</text>

					<!-- 自己持有的坛，且未作废/未售出：可提货 -->
					<view
						v-if="item.buyerId && item.buyerId === currentUserId && item.status !== 'sold' && item.status !== 'picked_up_voided'"
						class="pickup-btn"
						@tap.stop="onPickup(item)"
					>
						<text class="pickup-btn-text">我要提货</text>
					</view>
				</view>
				<image
					v-if="item.buyerQrcode"
					class="item-qrcode"
					:src="item.buyerQrcode"
					mode="aspectFit"
					@tap="previewQrcode(item.buyerQrcode)"
				/>
			</view>

			<view class="empty" v-if="!loading && list.length === 0">
				<text class="empty-text">{{ errorMsg || '暂无排队记录' }}</text>
			</view>

			<view class="load-more" v-if="list.length > 0">
				<text v-if="loading">加载中...</text>
				<text v-else-if="hasMore" @tap="loadMore">加载更多</text>
				<text v-else class="no-more">没有更多了</text>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getWineQueue, chooseWinePostPayAction } from '@/api/wine.js'

const STATUS_TEXT = {
	queued: '排队中',
	cellared: '已入库',
	sold: '已售出',
	picked_up_voided: '已提货作废'
}

const keyword = ref('')
const list = ref([])
const page = ref(1)
const pageSize = 20
const hasMore = ref(true)
const loading = ref(false)
const errorMsg = ref('')
const currentUserId = ref('')

const formatTime = (v) => {
	if (!v) return ''
	const s = String(v).replace('T', ' ')
	return s.length >= 16 ? s.slice(0, 16) : s
}

const toItem = (it) => ({
	recordNo: it.record_no || it.recordNo || '',
	buyerId: String(it.buyer_id || ''),
	jarId: String(it.jar_id || ''),
	contractNo: it.contract_no || '',
	buyerName: it.buyer_name || '',
	buyerPhone: it.buyer_phone || '',
	buyerQrcode: it.buyer_qrcode || '',
	sellerName: it.seller_name || '',
	status: it.status || '',
	statusText: STATUS_TEXT[it.status] || it.status || '',
	position: it.queue_position || null,
	queuedAt: formatTime(it.queued_at || it.created_at)
})

const load = async (reset = false) => {
	if (loading.value) return
	if (!reset && !hasMore.value) return
	const token = uni.getStorageSync('token')
	if (!token) {
		uni.showToast({ title: '请先登录', icon: 'none' })
		setTimeout(() => uni.reLaunch({ url: '/pages/index/index' }), 800)
		return
	}
	const u = uni.getStorageSync('userInfo') || {}
	currentUserId.value = String(u.user_id ?? u.id ?? u.userId ?? '')
	loading.value = true
	if (reset) {
		page.value = 1
		list.value = []
		hasMore.value = true
		errorMsg.value = ''
	}
	try {
		const params = { page: page.value, page_size: pageSize }
		const kw = String(keyword.value || '').trim()
		if (kw) params.keyword = kw
		const res = await getWineQueue(params)
		const d = (res && res.data) || res || {}
		const items = d.items || d.rows || d.list || []
		const mapped = items.map(toItem)
		list.value = reset ? mapped : [...list.value, ...mapped]
		const total = Number(d.total || 0)
		hasMore.value = d.has_more !== undefined
			? !!d.has_more
			: (mapped.length >= pageSize)
		if (hasMore.value) page.value++
	} catch (e) {
		console.warn('[藏酒排队] 加载失败', e)
		errorMsg.value = '加载失败，请稍后重试'
	} finally {
		loading.value = false
	}
}

/** 提货：合同编码作废，不可再转售/退款 */
const onPickup = (item) => {
	uni.showModal({
		title: '确认提货',
		content: `合同编码 ${item.contractNo} 提货后将永久作废，且不可再转售或退款。确定提货吗？`,
		confirmText: '确认提货',
		confirmColor: '#e74c3c',
		success: async (res) => {
			if (!res.confirm) return

			uni.showLoading({ title: '处理中...' })
			try {
				await chooseWinePostPayAction(item.contractNo, 'pickup')
				uni.hideLoading()
				uni.showToast({ title: '已提货，编码已作废', icon: 'success' })
				// 刷新列表
				setTimeout(() => load(true), 1200)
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

const onSearch = () => {
	load(true)
}
const loadMore = () => {
	if (hasMore.value && !loading.value) load(false)
}

const previewQrcode = (url) => {
	if (!url) return
	uni.previewImage({ urls: [url] })
}

onShow(() => {
	if (list.value.length === 0) load(true)
})
</script>

<style scoped>
.queue-page {
	min-height: 100vh;
	background: #f5f5f5;
	padding-bottom: 40rpx;
}

.search-bar {
	display: flex;
	gap: 16rpx;
	padding: 20rpx 30rpx;
	background: #fff;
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

.queue-list {
	margin: 20rpx 30rpx;
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}

.queue-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	background: #fff;
	border-radius: 16rpx;
	padding: 24rpx;
}

.item-main {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 10rpx;
}

.item-top {
	display: flex;
	align-items: center;
	gap: 12rpx;
}

.item-index {
	font-size: 26rpx;
	font-weight: bold;
	color: #3d6bff;
}

.item-contract {
	font-size: 28rpx;
	font-weight: 600;
	color: #333;
	flex: 1;
}

.item-status {
	font-size: 22rpx;
	padding: 4rpx 12rpx;
	border-radius: 8rpx;
}

.status-queued {
	background: #fff3e0;
	color: #ff9800;
}

.status-cellared {
	background: #e8f5e9;
	color: #4caf50;
}

.status-sold {
	background: #e8f0fe;
	color: #3d6bff;
}

.status-picked_up_voided {
	background: #f5f5f5;
	color: #999;
}

.item-buyer {
	display: flex;
	align-items: center;
	gap: 16rpx;
}

.buyer-name {
	font-size: 26rpx;
	color: #333;
}

.buyer-phone {
	font-size: 24rpx;
	color: #666;
}

.item-time {
	font-size: 22rpx;
	color: #999;
}

.item-qrcode {
	width: 80rpx;
	height: 80rpx;
	margin-left: 20rpx;
	border-radius: 8rpx;
}

.empty {
	padding: 120rpx 0;
	text-align: center;
}

.empty-text {
	font-size: 26rpx;
	color: #999;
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

.pickup-btn {
	margin-top: 12rpx;
	padding: 10rpx 24rpx;
	border: 2rpx solid #e8a0a0;
	border-radius: 24rpx;
	align-self: flex-start;
	display: inline-flex;
}

.pickup-btn-text {
	font-size: 22rpx;
	color: #e74c3c;
}
</style>