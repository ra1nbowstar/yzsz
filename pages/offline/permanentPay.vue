<template>
  <view class="permanent-pay-page">
    <view class="section-card">
      <view class="section-title">
        <text class="iconfont icon-hongbao section-icon"></text>
        <text>扫码付款</text>
      </view>
      <view v-if="!isWineMode" class="tip">扫码付款：请输入支付金额，确认后进入支付页。支持优惠券，不支持积分抵扣。</view>
      <view v-else class="tip">该酒坛需先签署电子合同，再进入支付页完成付款。</view>

      <view v-if="!merchantId && !isWineMode" class="error-tip">
        <text>无效的收款码，缺少商家信息。请重新扫描商户的永久收款码。</text>
      </view>

      <!-- 白酒模式：固定金额 + 酒坛信息 -->
      <view v-else-if="isWineMode" class="form-block">
        <view v-if="jarInfo" class="wine-info-card">
          <view class="wine-row">
            <text class="wine-label">合同编码</text>
            <text class="wine-value mono">{{ jarInfo.contract_no }}</text>
          </view>
          <view class="wine-row">
            <text class="wine-label">规格</text>
            <text class="wine-value">100 斤坛装白酒</text>
          </view>
          <view class="wine-row">
            <text class="wine-label">卖家</text>
            <text class="wine-value">{{ jarInfo.owner_name || '匿名' }}</text>
          </view>
          <view class="wine-row highlight">
            <text class="wine-label">金额</text>
            <text class="wine-amount">¥{{ amount }}</text>
          </view>
        </view>

        <view class="contract-agree">
          <view class="agree-left" @tap="agreedContract = !agreedContract">
            <view class="agree-check" :class="{ checked: agreedContract }">
              <text v-if="agreedContract" class="check-mark">✓</text>
            </view>
            <text class="agree-text">我已阅读并同意</text>
          </view>
          <text class="agree-link" @tap.stop="showContractDoc = true">《禹泽坛装白酒电子购销合同》</text>
        </view>

        <button
          class="btn-primary"
          :disabled="submitting || signing || !jarInfo"
          :class="{ disabled: submitting || signing || !jarInfo }"
          @tap="goPay"
        >
          {{ signing ? '签署中...' : (submitting ? '创建订单中...' : '签署合同并支付') }}
        </button>
      </view>

      <view v-else class="form-block">
        <view class="form-item">
          <text class="form-label">支付金额（元）</text>
          <input
            class="form-input"
            type="digit"
            v-model="amount"
            placeholder="请输入金额"
            placeholder-class="placeholder"
          />
        </view>
        <view class="form-item">
          <text class="form-label">商品/备注（选填）</text>
          <input
            class="form-input"
            v-model="productName"
            placeholder="如：商品名称或备注"
            placeholder-class="placeholder"
          />
        </view>
        <button
          class="btn-primary"
          :disabled="submitting || !isAmountValid"
          :class="{ disabled: submitting || !isAmountValid }"
          @tap="goPay"
        >
          {{ submitting ? '创建订单中...' : '去支付' }}
        </button>
      </view>
    </view>

    <!-- 合同正文预览（只读） -->
    <WineContractDialog
      :visible="showContractDoc"
      :contract-no="jarInfo?.contract_no || ''"
      :price-fen="Number(jarInfo?.wine_price_fen || 300000)"
      :seller-name="jarInfo?.owner_name || ''"
      :seller-id="jarInfo?.owner_id || ''"
      :buyer-name="buyerInfo.name"
      :buyer-id="buyerInfo.id"
      preview
      @cancel="showContractDoc = false"
    />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { createOfflinePaymentOrder } from '../../utils/payment.js'
import { getWineJarDetail, signWineContract } from '@/api/wine.js'
import { getOfflineOrderList, getOfflineOrderDetail } from '@/api/order.js'
import WineContractDialog from '@/components/WineContractDialog.vue'
const merchantId = ref(null)
const amount = ref('')
const productName = ref('')
const submitting = ref(false)
// 白酒模式
const isWineMode = ref(false)
const jarInfo = ref(null)
const agreedContract = ref(false)
const signing = ref(false)
const showContractDoc = ref(false)   // 合同正文预览弹层
// 合同乙方（当前登录用户）信息
const buyerInfo = computed(() => {
  const u = uni.getStorageSync('userInfo') || {}
  return {
    name: u.nickname || u.nickName || u.name || '',
    id: u.user_id ?? u.id ?? u.userId ?? ''
  }
})
const resuming = ref(false)   // 防止「继续支付」流程被重复触发
const postLoginRedirectKey = 'postLoginRedirect'

const isAmountValid = computed(() => {
  const n = Number(amount.value)
  return !isNaN(n) && n > 0
})

function parseScene(scene) {
  if (!scene || typeof scene !== 'string') return {}
  const decoded = safeDecode(scene)
  const params = {}
  decoded.split('&').forEach((pair) => {
    const [k, v] = pair.split('=')
    if (k && v !== undefined) params[k.trim()] = v.trim()
  })
  return params
}

function safeDecode(str) {
  if (!str || typeof str !== 'string') return ''
  let s = str
  for (let i = 0; i < 2; i++) {
    try {
      const d = decodeURIComponent(s)
      if (d === s) break
      s = d
    } catch (e) {
      break
    }
  }
  return s
}

/** 从 URL 或 query 字符串中解析 id（如 https://hzai.tech/offline?id=27 或 id=27） */
function parseIdFromUrlOrQuery(str) {
  if (!str || typeof str !== 'string') return null
  const s = safeDecode(str).trim()
  let query = s
  if (s.includes('?')) {
    query = s.slice(s.indexOf('?') + 1)
  } else if (s.startsWith('id=') || s.includes('&id=')) {
    query = s
  }
  const params = {}
  query.split('&').forEach((pair) => {
    const [k, v] = pair.split('=')
    if (k && v !== undefined) params[k.trim()] = v.trim()
  })
  return params.id ?? params.merchant_id ?? params.mid ?? params.m ?? null
}

onLoad((options) => {
  options = options || {}
  // ===== 临时调试日志（排查专属码 scene 解析）=====
  try {
    console.log('[permanentPay] 原始 options:', JSON.stringify(options))
    console.log('[permanentPay] options.scene:', options.scene)
    console.log('[permanentPay] options.q:', options.q)
    console.log('[permanentPay] options.query:', JSON.stringify(options.query || null))
  } catch (e) {
    console.warn('[permanentPay] 日志打印失败', e)
  }
  const token = uni.getStorageSync('token')
  if (!token) {
    const id = options.id ?? options.merchant_id ?? options.mid ?? ''
    const q = options.q || (options.query && options.query.q) || ''
    const scene = options.scene || (options.query && options.query.scene) || ''
    let redirectUrl = '/pages/offline/permanentPay'
    if (id !== '' && id != null) {
      redirectUrl += `?id=${encodeURIComponent(String(id))}`
    } else if (q) {
      redirectUrl += `?q=${encodeURIComponent(String(q))}`
    } else if (scene) {
      redirectUrl += `?scene=${encodeURIComponent(String(scene))}`
    }
    try {
      uni.setStorageSync(postLoginRedirectKey, { url: redirectUrl, createdAt: Date.now() })
    } catch (e) {}
    uni.showModal({
      title: '请先登录',
      content: '登录后才能继续扫码付款',
      confirmText: '去登录',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          uni.reLaunch({ url: '/pages/index/index' })
        } else {
          uni.navigateBack({ fail: () => uni.switchTab({ url: '/pages/home/home' }) })
        }
      }
    })
    return
  }

  // 白酒专属码：scene/q 形如 c=<contract_no>
  const sceneRaw = options.scene || (options.query && options.query.scene) || ''
  const qRaw = options.q || (options.query && options.query.q) || ''
  const pickContractNo = () => {
    try {
      console.log('[permanentPay] pickContractNo 输入:', {
        sceneRaw,
        qRaw,
        sceneDecoded: safeDecode(sceneRaw),
        qDecoded: safeDecode(qRaw)
      })
    } catch (e) {}
    for (const s of [safeDecode(sceneRaw), safeDecode(qRaw)]) {
      if (!s) continue
      if (/^c=/.test(s)) return s.slice(2).trim()
      const m = s.match(/[?&]c=([^&]+)/)
      if (m) return decodeURIComponent(m[1]).trim()
      const params = parseScene(s)
      if (params.c) return String(params.c).trim()
    }
    return ''
  }
  const wineCno = pickContractNo()
  if (wineCno) {
    isWineMode.value = true
    loadWineJarByContract(wineCno)
    return
  }

  // 扫码进入带 id 参数时作为商家 id；也兼容 merchant_id / mid / scene、以及启动参数为完整 URL
  let mid = options.id ?? options.merchant_id ?? options.mid
  if (mid == null || mid === '') {
    const q = options.q || (options.query && options.query.q) || ''
    const scene = options.scene || (options.query && options.query.scene) || q
    mid = parseIdFromUrlOrQuery(scene) || parseIdFromUrlOrQuery(q)
    if (mid == null || mid === '') {
      const params = parseScene(scene)
      mid = params.id ?? params.merchant_id ?? params.mid ?? params.m
    }
  }
  if (mid == null || mid === '') {
    for (const v of Object.values(options)) {
      const s = String(v ?? '').trim()
      if (!s) continue
      const parsed = parseIdFromUrlOrQuery(s)
      if (parsed != null && parsed !== '') {
        mid = parsed
        break
      }
    }
  }
  if (mid != null && mid !== '') {
    merchantId.value = parseInt(mid, 10)
    if (isNaN(merchantId.value)) merchantId.value = null
  }
})

/** 判断「不可售」原因是否属于「被待支付订单锁定」 */
const isLockedReason = (reason) => /锁定/.test(String(reason || ''))

/** 拉最近 status=1 的待支付单（列表不带 contract_no，需要查详情比对） */
async function findPendingOrderForContract(contractNo, maxProbe = 3) {
  const me = uni.getStorageSync('userInfo') || {}
  const uid = String(me.user_id ?? me.id ?? me.userId ?? '')
  if (!uid) return null

  const res = await getOfflineOrderList({ user_id: Number(uid), page: 1, size: 10 })
  const d = res?.data || res || {}
  const list = d.list || d.items || []
  const pendings = list.filter(o => Number(o.status) === 1).slice(0, maxProbe)
  if (!pendings.length) return null

  for (const o of pendings) {
    try {
      const dr = await getOfflineOrderDetail(o.order_no, Number(uid))
      const detail = dr?.data || dr || {}
      if (detail.contract_no === contractNo && Number(detail.status) === 1) {
        return { order_no: o.order_no, amount_yuan: o.amount }
      }
    } catch (e) {
      // 单条详情失败不影响其他候选
    }
  }
  return null
}

/** 有本人待支付单时，引导继续支付；返回 true 表示已接管流程 */
async function tryResumePendingOrder(contractNo) {
  if (resuming.value) return true
  resuming.value = true
  uni.showLoading({ title: '检查待支付订单...' })
  let hit = null
  try {
    hit = await findPendingOrderForContract(contractNo)
  } catch (e) {
    hit = null
  } finally {
    uni.hideLoading()
  }

  if (!hit) {
    resuming.value = false
    return false
  }

  uni.showModal({
    title: '有一笔待支付订单',
    content: `合同 ${contractNo} 的订单 ${hit.order_no} 尚未支付，是否继续支付？`,
    confirmText: '继续支付',
    cancelText: '放弃',
    success: (r) => {
      if (r.confirm) {
        uni.redirectTo({
          url: `/pages/offline/pay?orderNo=${encodeURIComponent(hit.order_no)}`
        })
      } else {
        resuming.value = false
        uni.navigateBack()
      }
    },
    fail: () => { resuming.value = false }
  })
  return true
}

async function loadWineJarByContract(contractNo) {
  uni.showLoading({ title: '加载中...' })
  try {
    const res = await getWineJarDetail(contractNo)
    const j = res?.data || res
    if (!j || !j.contract_no) {
      throw new Error('酒坛不存在')
    }
    jarInfo.value = j
    // 金额固定
    amount.value = (Number(j.wine_price_fen || 0) / 100).toFixed(2)
  } catch (e) {
    uni.hideLoading()
    uni.showModal({
      title: '无法购买',
      content: e?.message || '该酒坛不存在或已下架',
      showCancel: false,
      success: () => uni.navigateBack()
    })
    return
  }
  uni.hideLoading()

  if (!jarInfo.value.can_buy) {
    const reason = jarInfo.value.buy_blocked_reason || ''
    // 被待支付订单锁定：优先引导继续支付，而不是直接判定不可售
    if (isLockedReason(reason)) {
      const resumed = await tryResumePendingOrder(jarInfo.value.contract_no)
      if (resumed) return
      // 找不到本人待支付单（可能是别人的单），给出可读的降级提示
      uni.showModal({
        title: '该酒暂时不可购买',
        content: '该酒坛正被一笔待支付订单占用，通常 5 分钟内会自动释放，请稍后再试',
        showCancel: false,
        success: () => uni.navigateBack()
      })
      return
    }
    uni.showModal({
      title: '该酒暂不可售',
      content: reason || '持有人尚未开通收款权限',
      showCancel: false,
      success: () => uni.navigateBack()
    })
  }
}

async function handleWinePay() {
  if (!jarInfo.value) return
  if (!agreedContract.value) {
    uni.showToast({ title: '请先阅读并同意合同', icon: 'none' })
    return
  }
  if (signing.value) return

  signing.value = true
  uni.showLoading({ title: '签署合同...' })
  try {
    // 1. 签名
    const signRes = await signWineContract(jarInfo.value.contract_no)
    const signData = signRes?.data || signRes
    const signId = signData?.contract_sign_id
    if (!signId) throw new Error('签署失败，未取得合同存证')

    // 2. 建线下单（merchant_id 用当前持有人 owner_id）
    uni.showLoading({ title: '创建订单...' })
    const orderRes = await createOfflinePaymentOrder({
      merchant_id: jarInfo.value.owner_id,
      store_name: jarInfo.value.owner_name || '白酒卖家',
      amount: Number(jarInfo.value.wine_price_fen || 300000) / 100,
      product_name: '100 斤坛装白酒',
      contract_no: jarInfo.value.contract_no,
      contract_sign_id: signId
    })
    const orderNo = orderRes?.data?.order_no || orderRes?.order_no
    if (!orderNo) throw new Error('创建订单失败')

    // 3. 跳支付页
    uni.hideLoading()
    uni.redirectTo({
      url: `/pages/offline/pay?orderNo=${encodeURIComponent(orderNo)}`
    })
  } catch (e) {
    uni.hideLoading()
    // 建单/签名时撞上「已被锁定」：可能是自己上一笔待支付单，尝试继续支付
    if (isLockedReason(e?.message || e?.detail || '')) {
      signing.value = false
      const resumed = await tryResumePendingOrder(jarInfo.value.contract_no)
      if (resumed) return
    }
    uni.showModal({
      title: '操作失败',
      content: e?.message || '请稍后重试',
      showCancel: false
    })
  } finally {
    signing.value = false
  }
}

async function goPay() {
  if (isWineMode.value) {
    return handleWinePay()
  }
  if (submitting.value || !isAmountValid.value || !merchantId.value) return
  const amountYuan = Number(amount.value)
  if (amountYuan <= 0) {
    uni.showToast({ title: '请输入有效金额', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    // 直接使用静态导入的函数
    const res = await createOfflinePaymentOrder({
      merchant_id: merchantId.value,
      store_name: '线下收款',
      amount: amountYuan,
      product_name: (productName.value || '').trim() || '线下收款商品',
      remark: ''
    })
    const data = res && (res.data != null ? res.data : res)
    const orderNo = (data && (data.order_no ?? data.order_number ?? data.orderNo)) || (typeof data === 'string' ? data.trim() : '')
    if (!orderNo) {
      uni.showToast({ title: '创建订单失败，未返回订单号', icon: 'none' })
      return
    }
    uni.redirectTo({
      url: `/pages/offline/pay?orderNo=${encodeURIComponent(orderNo)}`
    })
  } catch (e) {
    console.error('[永久收款-去支付] 创建订单失败', e)
    const msg = (e && (e.message || e.msg || e.detail)) || '创建订单失败，请重试'
    uni.showToast({ title: msg, icon: 'none', duration: 2500 })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.permanent-pay-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 24rpx;
}
.section-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
  min-height: 320rpx;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 20rpx;
  font-size: 34rpx;
  font-weight: 600;
  color: #333;
}
.section-icon {
  font-size: 40rpx;
  color: #07c160;
}
.tip {
  font-size: 26rpx;
  color: #666;
  line-height: 1.5;
  margin-bottom: 32rpx;
}
.error-tip {
  font-size: 28rpx;
  color: #ee0a24;
  padding: 24rpx 0;
}
.form-block {
  margin-top: 16rpx;
}
.form-item {
  margin-bottom: 28rpx;
}
.form-label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 12rpx;
}
.form-input {
  width: 100%;
  height: 80rpx;
  padding: 0 24rpx;
  font-size: 30rpx;
  background: #f5f5f5;
  border-radius: 12rpx;
  box-sizing: border-box;
}
.btn-primary {
  width: 100%;
  margin-top: 24rpx;
  padding: 28rpx;
  background: linear-gradient(135deg, #07c160 0%, #06ad56 100%);
  color: #fff;
  font-size: 32rpx;
  font-weight: 500;
  border-radius: 48rpx;
  border: none;
}
.btn-primary.disabled {
  opacity: 0.6;
}

/* 白酒模式 */
.wine-info-card {
  margin: 0 0 24rpx;
  padding: 24rpx;
  background: #fff8e6;
  border-radius: 16rpx;
}
.wine-row {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #f0e0c0;
}
.wine-row:last-child {
  border-bottom: none;
}
.wine-row.highlight {
  padding-top: 20rpx;
}
.wine-label {
  font-size: 26rpx;
  color: #8a6d1f;
}
.wine-value {
  font-size: 26rpx;
  color: #333;
}
.wine-value.mono {
  font-family: monospace;
}
.wine-amount {
  font-size: 36rpx;
  font-weight: 500;
  color: #d4a24c;
}
.contract-agree {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
  margin: 0 0 24rpx;
  padding: 24rpx;
  background: #fff;
  border-radius: 12rpx;
}
.agree-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
}
.agree-check {
  width: 36rpx;
  height: 36rpx;
  border: 2rpx solid #ccc;
  border-radius: 6rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.agree-check.checked {
  background: #d4a24c;
  border-color: #d4a24c;
}
.check-mark {
  color: #fff;
  font-size: 24rpx;
}
.agree-text {
  font-size: 24rpx;
  color: #666;
  line-height: 1.5;
}
.agree-link {
  font-size: 24rpx;
  color: #d4a24c;
  text-decoration: underline;
  line-height: 1.5;
}
</style>
