<template>
	<view class="withdraw-page">
		<!-- 可提现金额 -->
		<view class="balance-card">
			<text class="balance-label">可提现金额（元）</text>
			<text class="balance-value">{{ balanceText }}</text>
		</view>

		<!-- 提现表单 -->
		<view class="withdraw-form">
			<view class="form-item">
				<text class="form-label">提现金额</text>
				<view class="input-wrapper">
					<text class="currency">¥</text>
					<input
						class="amount-input"
						type="digit"
						v-model="amount"
						placeholder="请输入提现金额"
						@input="calculateTax"
					/>
				</view>
				<text class="form-tip">最多 2 位小数</text>
			</view>

			<view class="form-item">
				<text class="form-label">手续费（{{ feeRatePercent }}%）</text>
				<view class="tax-display">
					<text class="tax-value">¥{{ tax }}</text>
				</view>
			</view>

			<view class="form-item">
				<text class="form-label">实际到账</text>
				<view class="actual-display">
					<text class="actual-value">¥{{ actualAmount }}</text>
				</view>
				<text class="form-tip">实际到账 = 提现金额 × {{ 100 - feeRatePercent }}%</text>
			</view>
		</view>

		<!-- 发票信息（商家提现必填） -->
		<view class="invoice-section">
			<view class="section-title">发票凭证 <text class="required">*</text></view>

			<view class="form-row">
				<text class="row-label">发票号码</text>
				<input class="row-input" v-model="invoiceNo" placeholder="请输入发票号码" />
			</view>

			<view class="form-row">
				<text class="row-label">发票金额</text>
				<text class="row-value">¥{{ invoiceAmount }}</text>
				<text class="row-tip">须与提现金额一致</text>
			</view>

			<view class="upload-box" @tap="chooseInvoiceFile">
				<text v-if="!invoiceFileId" class="upload-tip">+ 上传发票（PDF/图片，≤10MB）</text>
				<text v-else class="upload-ok">✓ 已上传</text>
			</view>

			<view class="form-row">
				<text class="row-label">收款户名</text>
				<input class="row-input" v-model="payeeName" placeholder="与银行卡一致" />
			</view>
			<view class="form-row">
				<text class="row-label">收款账号</text>
				<input class="row-input" v-model="payeeNo" placeholder="银行卡号" />
			</view>
			<view class="form-row">
				<text class="row-label">开户行</text>
				<input class="row-input" v-model="payeeBank" placeholder="如 招商银行杭州分行" />
			</view>
		</view>

		<!-- 提现说明 -->
		<view class="notice-section">
			<view class="notice-title">提现说明</view>
			<view class="notice-list">
				<text class="notice-item">1. 提现金额最多 2 位小数</text>
				<text class="notice-item">2. 提现时扣除 {{ feeRatePercent }}% 手续费</text>
				<text class="notice-item">3. 提现申请提交后，平台将在1-3个工作日内审核</text>
				<text class="notice-item">4. 审核通过后，资金将打款至您绑定的账户</text>
				<text class="notice-item">5. 每日提现次数不限，单笔最低提现金额为1元</text>
			</view>
		</view>

		<!-- 提现按钮 -->
		<view class="button-section">
			<button class="withdraw-btn" :class="{ disabled: !canWithdraw }" @tap="handleWithdraw" :disabled="!canWithdraw">
				提交申请
			</button>
		</view>

		<!-- 提现记录 -->
		<view class="record-section">
			<view class="record-header">
				<text class="record-title">提现记录</text>
			</view>
			<view class="record-list">
				<view class="record-item" v-for="item in recordList" :key="item.id">
					<view class="record-left">
						<text class="record-amount">¥{{ item.amount }}</text>
						<view class="record-detail">
							<text class="record-fee">手续费 ¥{{ item.fee }}</text>
							<text class="record-actual">实到 ¥{{ item.actual }}</text>
						</view>
						<text class="record-time">{{ item.createTime }}</text>
					</view>
					<view class="record-right">
						<text class="record-status" :class="'status-' + item.status">
							{{ item.statusText }}
						</text>
					</view>
				</view>
				<view class="empty-state" v-if="recordList.length === 0">
					<text class="empty-text">暂无提现记录</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getFinanceBalance } from '@/api/finance.js'
import { applyWithdrawal, listMyWithdrawals, uploadWithdrawalInvoice } from '@/api/withdraw.js'

const FEE_RATE_DEFAULT = 0.01
const WITHDRAW_ATTEMPT_KEY = 'withdraw_attempt'

const balance = ref(0)
const amount = ref('')
const tax = ref('0.00')
const actualAmount = ref('0.00')
const recordList = ref([])
const feeRate = ref(FEE_RATE_DEFAULT)
const submitting = ref(false)

// 发票 / 收款账户
const invoiceNo = ref('')
const invoiceFileId = ref('')
const payeeName = ref('')
const payeeNo = ref('')
const payeeBank = ref('')

// 发票金额自动跟随提现金额
const invoiceAmount = computed(() => Number(amount.value || 0).toFixed(2))

const balanceText = computed(() => {
	const v = Number(balance.value)
	return Number.isFinite(v) ? v.toFixed(2) : '0.00'
})

const feeRatePercent = computed(() => Number((feeRate.value * 100).toFixed(2)))

const canWithdraw = computed(() => {
	const n = String(amount.value).trim()
	if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?$/.test(n)) return false
	const v = Number(n)
	return v > 0 && v <= Number(balance.value)
})

/** 金额校验：最多 2 位小数 */
const isValidAmount = (n) => /^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?$/.test(n) && Number(n) > 0

/** 计算手续费和实际到账（费率以后端为准） */
const calculateTax = () => {
	const n = Number(amount.value)
	if (!Number.isFinite(n) || n <= 0) {
		tax.value = '0.00'
		actualAmount.value = '0.00'
		return
	}
	const fee = Number((n * feeRate.value).toFixed(2))
	const actual = Number((n - fee).toFixed(2))
	tax.value = fee.toFixed(2)
	actualAmount.value = actual.toFixed(2)
}

const makeKey = () => `wd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

/** 同一金额的失败重试复用同一个幂等键；金额变化则换新键 */
const getAttemptKey = (n) => {
	const stored = uni.getStorageSync(WITHDRAW_ATTEMPT_KEY)
	if (stored && stored.amount === n && stored.key) return stored.key
	const key = makeKey()
	uni.setStorageSync(WITHDRAW_ATTEMPT_KEY, { key, amount: n })
	return key
}

/** 加载可提现余额 + 手续费率 */
const loadBalance = async () => {
	if (!uni.getStorageSync('token')) return
	try {
		const res = await getFinanceBalance()
		const d = (res && res.data) || {}
		const b = Number(d.withdrawable_balance ?? d.merchant_balance ?? 0)
		balance.value = Number.isFinite(b) ? b : 0
		const rate = Number(d.withdraw_service_fee_rate ?? FEE_RATE_DEFAULT)
		feeRate.value = Number.isFinite(rate) && rate >= 0 ? rate : FEE_RATE_DEFAULT
		calculateTax()
	} catch (e) {
		console.warn('[提现中心] 余额加载失败', e)
		balance.value = 0
	}
}

const formatTime = (v) => {
	if (!v) return ''
	const s = String(v).replace('T', ' ')
	return s.length >= 16 ? s.slice(0, 16) : s
}

/** 加载提现记录 */
const loadRecordList = async () => {
	if (!uni.getStorageSync('token')) {
		recordList.value = []
		return
	}
	try {
		const res = await listMyWithdrawals({ page: 1, page_size: 20, withdrawal_type: 'merchant' })
		const d = (res && res.data) || res || {}
		const items = d.records || []
		recordList.value = items.map((it) => ({
			id: it.withdrawal_id,
			amount: it.apply_amount,
			fee: it.service_fee,
			actual: it.actual_amount,
			status: it.status,
			statusText: it.status_text,
			createTime: formatTime(it.created_at)
		}))
	} catch (e) {
		console.warn('[提现中心] 记录加载失败', e)
		recordList.value = []
	}
}

/** 选择并上传发票（小程序只能从聊天记录选文件） */
const chooseInvoiceFile = () => {
	uni.chooseMessageFile({
		count: 1,
		type: 'file',
		extension: ['pdf', 'png', 'jpg', 'jpeg', 'webp'],
		success: async (res) => {
			const f = res.tempFiles[0]
			if (f.size > 10 * 1024 * 1024) {
				uni.showToast({ title: '文件不能超过 10MB', icon: 'none' })
				return
			}
			uni.showLoading({ title: '上传中...' })
			try {
				const d = await uploadWithdrawalInvoice(f.path)
				invoiceFileId.value = d.invoice_file_id
				uni.hideLoading()
				uni.showToast({ title: '上传成功', icon: 'success' })
			} catch (e) {
				uni.hideLoading()
				uni.showToast({ title: '上传失败', icon: 'none' })
			}
		}
	})
}

/** 提交提现申请（弹窗确认 + 幂等键复用） */
const handleWithdraw = async () => {
	if (submitting.value) return
	const n = String(amount.value).trim()
	if (!isValidAmount(n)) {
		uni.showToast({ title: '请输入有效金额（最多 2 位小数）', icon: 'none' })
		return
	}
	if (Number(n) > Number(balance.value)) {
		uni.showToast({ title: '超过可提现金额', icon: 'none' })
		return
	}
	if (!invoiceFileId.value) {
		uni.showToast({ title: '请先上传发票', icon: 'none' })
		return
	}
	if (!invoiceNo.value || invoiceNo.value.length < 4) {
		uni.showToast({ title: '请输入发票号码', icon: 'none' })
		return
	}
	if (!payeeName.value || !payeeNo.value || !payeeBank.value) {
		uni.showToast({ title: '请填写完整的收款账户', icon: 'none' })
		return
	}

	uni.showModal({
		title: '确认提现',
		content: `申请提现 ¥${Number(n).toFixed(2)}\n手续费 ¥${tax.value}（${feeRatePercent.value}%）\n实际到账 ¥${actualAmount.value}`,
		confirmText: '确认提现',
		success: async (r) => {
			if (!r.confirm || submitting.value) return
			submitting.value = true
			uni.showLoading({ title: '提交中...', mask: true })
			try {
				await applyWithdrawal({
					amount: n,
					withdrawal_type: 'merchant',
					invoice_no: invoiceNo.value,
					invoice_amount: String(invoiceAmount.value),
					invoice_file_id: invoiceFileId.value,
					payee_account_name: payeeName.value,
					payee_account_no: payeeNo.value,
					payee_bank_name: payeeBank.value,
					idempotencyKey: getAttemptKey(n)
				})
				uni.removeStorageSync(WITHDRAW_ATTEMPT_KEY)
				uni.hideLoading()
				uni.showToast({ title: '申请已提交', icon: 'success' })
				amount.value = ''
				invoiceNo.value = ''
				invoiceFileId.value = ''
				calculateTax()
				await loadBalance()
				await loadRecordList()
			} catch (e) {
				uni.hideLoading()
				// 400 已在 request 层提示，这里不重复
			} finally {
				submitting.value = false
			}
		}
	})
}

onShow(() => {
	loadBalance()
	loadRecordList()
})
</script>

<style scoped>
.withdraw-page {
	min-height: 100vh;
	background: #f5f5f5;
	padding-bottom: 40rpx;
}

/* 余额卡片 */
.balance-card {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	padding: 60rpx 40rpx;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 20rpx;
}

.balance-label {
	font-size: 28rpx;
	color: rgba(255, 255, 255, 0.8);
}

.balance-value {
	font-size: 72rpx;
	font-weight: bold;
	color: #fff;
}

/* 提现表单 */
.withdraw-form {
	background: #fff;
	margin: 30rpx;
	border-radius: 20rpx;
	padding: 40rpx 30rpx;
}

.form-item {
	margin-bottom: 40rpx;
}

.form-item:last-child {
	margin-bottom: 0;
}

.form-label {
	font-size: 28rpx;
	color: #666;
	display: block;
	margin-bottom: 16rpx;
}

.input-wrapper {
	display: flex;
	align-items: center;
	border: 2rpx solid #eee;
	border-radius: 12rpx;
	padding: 0 20rpx;
	height: 88rpx;
}

.currency {
	font-size: 32rpx;
	color: #333;
	margin-right: 12rpx;
}

.amount-input {
	flex: 1;
	font-size: 32rpx;
	color: #333;
}

.form-tip {
	font-size: 24rpx;
	color: #999;
	margin-top: 12rpx;
	display: block;
}

.tax-display,
.actual-display {
	background: #f8f9fa;
	border-radius: 12rpx;
	padding: 24rpx 20rpx;
}

.tax-value,
.actual-value {
	font-size: 36rpx;
	font-weight: bold;
	color: #333;
}

.actual-value {
	color: #ff5252;
}

/* 发票信息 */
.invoice-section {
	background: #fff;
	margin: 0 30rpx 30rpx;
	border-radius: 20rpx;
	padding: 30rpx;
}

.invoice-section .section-title {
	font-size: 28rpx;
	font-weight: bold;
	color: #333;
	margin-bottom: 20rpx;
}

.required {
	color: #ff4757;
}

.form-row {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 14rpx 0;
	border-bottom: 1rpx solid #f5f5f5;
}

.form-row:last-child {
	border-bottom: none;
}

.row-label {
	width: 160rpx;
	font-size: 26rpx;
	color: #666;
}

.row-input {
	flex: 1;
	font-size: 26rpx;
	color: #333;
}

.row-value {
	font-size: 26rpx;
	color: #333;
	font-weight: bold;
}

.row-tip {
	font-size: 22rpx;
	color: #999;
}

.upload-box {
	margin: 16rpx 0;
	padding: 30rpx;
	border: 2rpx dashed #ddd;
	border-radius: 12rpx;
	text-align: center;
}

.upload-tip {
	font-size: 26rpx;
	color: #3d6bff;
}

.upload-ok {
	font-size: 26rpx;
	color: #4caf50;
}

/* 提现说明 */
.notice-section {
	background: #fff;
	margin: 0 30rpx 30rpx;
	border-radius: 20rpx;
	padding: 30rpx;
}

.notice-title {
	font-size: 28rpx;
	font-weight: bold;
	color: #333;
	margin-bottom: 20rpx;
}

.notice-list {
	display: flex;
	flex-direction: column;
	gap: 16rpx;
}

.notice-item {
	font-size: 24rpx;
	color: #666;
	line-height: 1.6;
}

/* 提现按钮 */
.button-section {
	padding: 0 30rpx 30rpx;
}

.withdraw-btn {
	width: 100%;
	height: 88rpx;
	line-height: 88rpx;
	background: linear-gradient(135deg, #667eea, #764ba2);
	color: #fff;
	font-size: 32rpx;
	font-weight: bold;
	border-radius: 44rpx;
	border: none;
}

.withdraw-btn.disabled {
	opacity: 0.5;
}

/* 提现记录 */
.record-section {
	background: #fff;
	margin: 0 30rpx;
	border-radius: 20rpx;
	padding: 30rpx;
}

.record-header {
	margin-bottom: 24rpx;
}

.record-title {
	font-size: 28rpx;
	font-weight: bold;
	color: #333;
}

.record-list {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}

.record-item {
	display: flex;
	justify-content: space-between;
	padding: 24rpx;
	background: #f8f9fa;
	border-radius: 12rpx;
}

.record-left,
.record-right {
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.record-right {
	align-items: flex-end;
}

.record-amount {
	font-size: 32rpx;
	font-weight: bold;
	color: #333;
}

.record-detail {
	display: flex;
	gap: 16rpx;
	font-size: 22rpx;
	color: #999;
}

.record-time {
	font-size: 24rpx;
	color: #999;
}

.record-status {
	font-size: 24rpx;
	padding: 4rpx 12rpx;
	border-radius: 8rpx;
}

.status-pending_auto,
.status-pending_manual {
	background: #fff3e0;
	color: #ff9800;
}

.status-approved {
	background: #e8f5e9;
	color: #4caf50;
}

.status-rejected {
	background: #ffebee;
	color: #f44336;
}

.record-actual {
	font-size: 22rpx;
	color: #666;
}

.empty-state {
	text-align: center;
	padding: 80rpx 0;
}

.empty-text {
	font-size: 28rpx;
	color: #999;
}
</style>
