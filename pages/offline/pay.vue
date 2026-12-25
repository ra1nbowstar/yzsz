<template>
  <view class="confirm-page">
    <!-- 加载中 -->
    <view v-if="loading" class="loading-container">
      <text class="loading-text">正在加载订单信息...</text>
    </view>

    <!-- 订单信息（参照积分确认订单页格式） -->
    <view v-else-if="orderData" class="order-body" key="order">
      <view v-if="!orderData" class="order-error-tip">接口返回异常或需登录，请核对后重试</view>

      <template v-if="orderData">
        <!-- 顶部：到店支付/门店/订单号（参照地址栏样式） -->
        <view class="address-section">
          <view class="address-info">
            <view class="address-header">
              <text class="receiver-name">到店支付</text>
              <text class="receiver-phone">{{ orderData.store_name || '—' }}</text>
            </view>
            <text class="address-detail">订单号：{{ orderData.order_no || orderData.orderNo || orderNo }}</text>
          </view>
          <text class="address-arrow" @tap="copyOrderNo">复制</text>
        </view>

        <!-- 商品清单（与积分确认订单一致） -->
        <view class="products-section">
          <view class="section-header">
            <text class="section-title">商品清单</text>
          </view>
          <template v-if="orderData.items && orderData.items.length > 0">
            <view v-for="(item, index) in orderData.items" :key="index" class="product-item">
              <image v-if="item.image || item.img" :src="item.image || item.img" class="product-image" mode="aspectFill" />
              <view class="product-info">
                <text class="product-name">{{ item.name || item.product_name }}</text>
                <text v-if="item.spec || item.sku_name" class="product-spec">{{ item.spec || item.sku_name }}</text>
                <view class="product-price-row">
                  <text class="product-price">¥{{ formatAmount(item.unit_price || item.price || 0) }}</text>
                  <text class="product-quantity">x{{ item.quantity || 1 }}</text>
                </view>
              </view>
              <text class="product-total">¥{{ formatAmount((item.unit_price || item.price || 0) * (item.quantity || 1)) }}</text>
            </view>
          </template>
          <view v-else class="product-item">
            <view class="product-info">
              <text class="product-name">{{ orderData.product_name || '商品' }}</text>
              <view class="product-price-row">
                <text class="product-price">¥{{ formatAmount(orderData.total_amount || orderData.amount || 0) }}</text>
                <text class="product-quantity">x1</text>
              </view>
            </view>
            <text class="product-total">¥{{ formatAmount(orderData.total_amount || orderData.amount || 0) }}</text>
          </view>
        </view>

        <!-- 优惠券（与积分确认订单一致） -->
        <view class="coupon-section" v-if="availableCount > 0">
          <view class="section-header">
            <text class="section-title">优惠券</text>
            <text class="available-points">可用 {{ availableCount }} 张</text>
          </view>
          <view class="auto-coupon-info">
            <text class="info-text">已选择 {{ selectedCouponCount }} 张优惠券</text>
            <text class="info-desc">抵扣 ¥{{ couponDiscount }}</text>
            <text class="info-tip">（优先使用即将过期的券）</text>
          </view>
          <view class="coupon-slider-row">
            <text class="slider-label">使用张数：{{ selectedCouponCount }} / {{ availableCount }}</text>
            <slider 
              class="coupon-slider"
              :value="selectedCouponCount"
              :min="0"
              :max="availableCount"
              step="1"
              activeColor="#ff9800"
              @change="onCouponCountChange"
            />
          </view>
        </view>
        <view class="coupon-section" v-else-if="!loadingCoupons">
          <view class="section-header">
            <text class="section-title">优惠券</text>
            <text class="available-points">暂无可用</text>
          </view>
          <view class="no-coupons">
            <text class="no-coupons-text">暂无可用优惠券</text>
          </view>
        </view>

        <!-- 积分抵扣（白酒专区单不支持积分） -->
        <view class="points-section" v-if="!disablePoints && !isWineOrder">
          <view class="section-header">
            <text class="section-title">积分抵扣</text>
            <text class="available-points">可用 {{ formatCount(memberPoints) }} 分</text>
          </view>
          <view class="coupon-slider-row">
            <text class="slider-label">使用积分：{{ formatCount(pointsToUse) }}</text>
            <input
              class="points-input"
              type="digit"
              :value="pointsInput"
              placeholder="1 积分 = 1 元"
              @input="onPointsInput"
            />
          </view>
        </view>

        <!-- 咯哒券抵扣（1 张 = 1 元；白酒专区单不可用，见 isWineOrder） -->
        <view class="points-section" v-if="!isWineOrder && godaBalance > 0">
          <view class="section-header">
            <text class="section-title">咯哒券</text>
            <text class="available-points">可用 {{ formatCount(godaBalance) }} 张</text>
          </view>
          <view class="coupon-slider-row">
            <text class="slider-label">使用张数：{{ formatCount(godaToUse) }}</text>
            <input
              class="points-input"
              type="digit"
              :value="godaInput"
              placeholder="1 张 = 1 元"
              @input="onGodaInput"
            />
          </view>
        </view>

        <!-- 支付方式（与积分确认订单的配送方式样式一致） -->
        <view class="delivery-way-section">
          <view class="section-header">
            <text class="section-title">选择支付方式</text>
          </view>
          <view class="delivery-way-options">
            <view
              v-for="method in paymentMethods"
              :key="method.id"
              class="delivery-way-option"
              :class="{ 
                active: selectedMethod === method.id,
                disabled: method.id === 3 && merchantBalance <= 0
              }"
              @tap="selectMethod(method.id)"
            >
              <text class="delivery-way-icon">{{ method.id === 1 ? '💳' : method.id === 2 ? '🔵' : '💰' }}</text>
              <view class="delivery-way-info">
                <text class="delivery-way-name">{{ method.name }}</text>
                <text class="delivery-way-desc">{{ method.desc }}</text>
              </view>
              <text class="delivery-way-radio">{{ selectedMethod === method.id ? '●' : '○' }}</text>
            </view>
          </view>
        </view>

        <!-- 商家余额抵扣：滑块 + 直接输入，均以 0.01 元为最小单位；不足部分微信补差 -->
        <view v-if="selectedMethod === 3" class="points-section">
          <view class="section-header">
            <text class="section-title">余额抵扣</text>
            <text class="available-points">可用 ¥{{ formatAmount(merchantBalance) }}</text>
          </view>
          <view class="coupon-slider-row">
            <text class="slider-label">使用余额：¥{{ formatAmount(balanceYuan) }}</text>
            <input
              class="points-input"
              type="digit"
              :value="balanceInput"
              placeholder="最低 0.01 元"
              @input="onBalanceInput"
              @blur="onBalanceBlur"
            />
          </view>
          <!-- 滑块以「分」为单位：min/max/step 都是分，精度 0.01 元 -->
          <slider
            class="coupon-slider"
            :min="0"
            :max="balanceMaxFen"
            :step="1"
            :value="balanceFen"
            activeColor="#d4a24c"
            block-size="20"
            @changing="onBalanceSlide"
            @change="onBalanceSlide"
          />
          <view class="balance-split">
            <text class="split-text">
              余额支付 ¥{{ formatAmount(balanceYuan) }}
              <text v-if="wechatYuan > 0">，微信补差 ¥{{ formatAmount(wechatYuan) }}</text>
            </text>
          </view>
        </view>

        <!-- 价格明细（与积分确认订单一致） -->
        <view class="price-detail">
          <view class="detail-row">
            <text class="detail-label">商品金额</text>
            <text class="detail-value">¥{{ formatAmount(orderAmount) }}</text>
          </view>
          <view v-if="couponDiscount > 0" class="detail-row discount">
            <text class="detail-label">优惠抵扣</text>
            <text class="detail-value">-¥{{ formatAmount(couponDiscount) }}</text>
          </view>
          <view v-if="pointsToUse > 0" class="detail-row discount">
            <text class="detail-label">积分抵扣</text>
            <text class="detail-value">-¥{{ formatAmount(pointsDiscount) }}</text>
          </view>
          <view v-if="godaDiscount > 0" class="detail-row discount">
            <text class="detail-label">咯哒券抵扣</text>
            <text class="detail-value">-¥{{ formatAmount(godaDiscount) }}</text>
          </view>
          <view v-if="selectedMethod === 3 && balanceYuan > 0" class="detail-row">
            <text class="detail-label">其中商家余额</text>
            <text class="detail-value">¥{{ formatAmount(balanceYuan) }}</text>
          </view>
          <view v-if="selectedMethod === 3 && balanceYuan > 0" class="detail-row">
            <text class="detail-label">微信需支付</text>
            <text class="detail-value">¥{{ formatAmount(wechatYuan) }}</text>
          </view>
          <view class="detail-row total">
            <text class="detail-label">应付合计</text>
            <text class="detail-value">¥{{ formatAmount(actualPayAmount) }}</text>
          </view>
          <view v-if="orderEarnPoints > 0" class="earn-points-row">
            <text class="earn-label">本次可获得积分</text>
            <text class="earn-value">+{{ orderEarnPoints }} 分</text>
          </view>
        </view>

        <!-- 底部提交栏（与积分确认订单一致） -->
        <view class="submit-bar">
          <view class="total-info">
            <text class="total-label">实付</text>
            <text class="total-price">¥{{ formatAmount(actualPayAmount) }}</text>
          </view>
          <button
            class="submit-btn"
            :disabled="paying || !isPendingStatus(orderData.status)"
            @tap="handlePayment"
          >
            {{ paying ? '支付中...' : '提交订单' }}
          </button>
        </view>
      </template>
    </view>

    <!-- 支付结果弹窗（与支付页一致） -->
    <view v-if="showPaymentResult" class="payment-result" @tap="hidePaymentResult">
      <view class="result-content" @tap.stop>
        <view class="result-icon" :class="paymentSuccess ? 'success' : 'failed'">
          <text class="iconfont" :class="paymentSuccess ? 'icon-dianzan' : 'icon-buxihuan'"></text>
        </view>
        <text class="result-title">{{ paymentSuccess ? '支付成功' : '支付失败' }}</text>
        <text class="result-desc">{{ paymentSuccess ? '订单支付成功' : (paymentResultMsg || '支付失败，请重试或选择其他支付方式') }}</text>

        <!-- 白酒单：提货 / 藏酒 二选一 -->
        <view
          v-if="paymentSuccess && isWineOrder && !postPayChosen"
          class="wine-choice"
          @tap.stop
        >
          <text class="wine-choice-title">酒品已入库</text>
          <text class="wine-choice-sub">已自动进入藏酒排队，可等买家接手</text>

          <view class="wine-choice-card primary" @tap="choosePostPay('cellar')">
            <text class="choice-name">保持藏酒</text>
            <text class="choice-desc">继续排队等买家，随时可提货</text>
          </view>

          <view class="wine-choice-card danger" @tap="choosePostPay('pickup')">
            <text class="choice-name">我要提货</text>
            <text class="choice-desc">合同编码将作废，请凭码到店提酒</text>
          </view>

          <text class="wine-choice-tip">如不操作，默认保持藏酒状态</text>
        </view>

        <!-- 已选择后的结果 -->
        <view
          v-if="paymentSuccess && isWineOrder && postPayChosen"
          class="wine-choice-done"
          @tap.stop
        >
          <text class="done-text">{{ postPayResultText }}</text>
        </view>

        <view class="result-actions">
          <button v-if="!paymentSuccess" class="result-btn primary" @tap="hidePaymentResult">重新支付</button>
          <button class="result-btn primary" @tap="goHome">返回首页</button>
        </view>
      </view>
    </view>

    <!-- 错误提示（无订单号、加载失败或接口异常时显示） -->
    <view v-else-if="!loading && !orderData" class="error-container">
      <text class="error-icon">⚠️</text>
      <text class="error-text">{{ errorMessage || '订单信息加载失败' }}</text>
      <text class="error-hint">请重新扫码或点击下方按钮返回</text>
      <button class="retry-btn" @tap="loadOrder" v-if="orderNo">重试</button>
      <button class="back-btn" @tap="goBack">返回</button>
    </view>
    <WineContractDialog
      :visible="showContractDialog"
      :contract-no="wineContractNo"
      :price-fen="winePriceFen"
      :seller-name="contractParties.sellerName"
      :seller-id="contractParties.sellerId"
      :buyer-name="contractParties.buyerName"
      :buyer-id="contractParties.buyerId"
      @confirm="onContractConfirm"
      @cancel="showContractDialog = false"
    />
  </view>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { getPendingReferrer, clearPendingReferrer } from '@/utils/referral.js'
import { getOfflineOrderDetail, getOrderDetail, offlinePayUnified } from '@/api/order.js'
import { getMyCoupons } from '@/api/coupon.js'
import { signWineContract, chooseWinePostPayAction } from '@/api/wine.js'
import WineContractDialog from '@/components/WineContractDialog.vue'
import { bindReferrer, getMobileByUserId } from '@/api/user.js'
import {
  pickWechatPayParamsFromUnifiedResponse,
  buildWxMiniProgramPaymentArgs,
  requestWxMiniProgramPayment,
  parseWechatPaymentFail
} from '@/utils/wechatPay.js'

// 其余 API 按需动态 import




console.log('[线下支付] pay.vue 脚本已执行')
const loading = ref(true)
const orderData = ref(null)
const orderNo = ref('')
const errorMessage = ref('')
const rawOrderResponse = ref(null)
const showRawResponse = ref(false)  // 默认收起，与正常订单页一致
const showPaymentResult = ref(false)
const paymentSuccess = ref(false)
const paymentResultMsg = ref('')
const paying = ref(false)
const selectedMethod = ref(1) // 1-微信支付, 2-支付宝, 3-余额支付
const couponList = ref([])
const couponLoading = ref(false)
const selectedCouponCount = ref(0)   // 选中的张数
const loadingCoupons = ref(false)    // 优惠券加载状态
const disablePoints = ref(false)
const memberPoints = ref(0)      // user_assets.member_points
const godaBalance = ref(0)       // user_assets.goda_coupon_balance
const merchantBalance = ref(0)   // user_assets.merchant_balance（元）

// ===== 三重混合支付：本次使用的商家余额（以「分」为内部单位，精度 0.01 元）=====
const balanceFen = ref(0)
const balanceInput = ref('')

/** 余额可抵扣上限（分）= min(余额, 本次应付) */
const balanceMaxFen = computed(() => {
  const balFen = Math.max(0, Math.round(Number(merchantBalance.value || 0) * 100))
  const payFen = Math.max(0, Math.round(Number(actualPayAmount.value || 0) * 100))
  return Math.min(balFen, payFen)
})
const balanceYuan = computed(() => balanceFen.value / 100)
/** 微信还需付（元） */
const wechatYuan = computed(() => {
  const payFen = Math.max(0, Math.round(Number(actualPayAmount.value || 0) * 100))
  return Math.max(0, payFen - balanceFen.value) / 100
})
const clampBalanceFen = (fen) =>
  Math.max(0, Math.min(Math.round(Number(fen) || 0), balanceMaxFen.value))

const applyBalanceFen = (fen, syncInput = true) => {
  balanceFen.value = clampBalanceFen(fen)
  if (syncInput) balanceInput.value = balanceFen.value > 0 ? (balanceFen.value / 100).toFixed(2) : ''
}

const onBalanceSlide = (e) => applyBalanceFen(e?.detail?.value)
const onBalanceInput = (e) => {
  const raw = String(e?.detail?.value ?? '').replace(/[^\d.]/g, '')
  balanceInput.value = raw
  const yuan = Number(raw)
  if (!raw || !Number.isFinite(yuan)) { balanceFen.value = 0; return }
  balanceFen.value = clampBalanceFen(Math.round(yuan * 100))
}
/** 失焦回写规范值（0.01 元精度、夹紧上限） */
const onBalanceBlur = () => applyBalanceFen(balanceFen.value)

/** 只刷新商家余额（不整页重载） */
const refreshMerchantBalance = async () => {
  try {
    const { getFinanceBalance } = await import('@/api/finance.js')
    const res = await getFinanceBalance()
    const d = res?.data || res || {}
    if (d.merchant_balance != null) {
      merchantBalance.value = Number(d.merchant_balance)
      applyBalanceFen(balanceFen.value)   // 余额变小则自动夹紧
    }
  } catch (e) {}
}
/** 绑定推荐人成功待提示：延后到 hideLoading 之后再弹，避免 toast 被收掉 */
const bindSuccessPending = ref(false)
// 白酒合同
const isWineOrder = ref(false)
const wineContractNo = ref('')
const winePriceFen = ref(300000)
const contractSignId = ref(null)
const showContractDialog = ref(false)
// 合同双方（甲方=卖家，乙方=当前登录用户）
const contractParties = computed(() => {
  const u = uni.getStorageSync('userInfo') || {}
  return {
    sellerName: orderData.value?.store_name || '',
    sellerId: orderData.value?.merchant_id ?? '',
    buyerName: u.nickname || u.nickName || u.name || '',
    buyerId: u.user_id ?? u.id ?? u.userId ?? ''
  }
})
// 白酒支付后二选一
const postPayChosen = ref(false)
const postPayResultText = ref('')
const orderAmount = computed(() => Number(orderData.value?.total_amount ?? orderData.value?.amount ?? 0))
const pointsToUse = ref(0)
const godaToUse = ref(0)
const pointsInput = ref('')
const godaInput = ref('')
const orderEarnPoints = computed(() => Number(orderData.value?.earn_points ?? orderData.value?.earnPoints ?? 0))
// 积分抵：1 积分 = 1 元
const pointsDiscount = computed(() => {
  if (disablePoints.value) return 0
  return Math.min(Number(pointsToUse.value) || 0, memberPoints.value)
})
// 咯哒券抵：1 张 = 1 元
const godaDiscount = computed(() =>
  Math.min(Number(godaToUse.value) || 0, godaBalance.value)
)
// 实际应付 = 原价 - 券 - 积分 - 咯哒券
const actualPayAmount = computed(() =>
  Math.max(0, orderAmount.value - couponDiscount.value - pointsDiscount.value - godaDiscount.value)
)
const rawResponseText = computed(() => {
  const r = rawOrderResponse.value
  if (r == null) return '暂无数据'
  try {
    return typeof r === 'string' ? r : JSON.stringify(r, null, 2)
  } catch (e) {
    return String(r)
  }
})
const selectedCoupons = computed(() =>
  fittingCoupons.value.slice(0, selectedCouponCount.value)
)

const couponDiscount = computed(() =>
  selectedCoupons.value.reduce((sum, c) => sum + couponAmount(c), 0)
)

const selectedCouponIds = computed(() => selectedCoupons.value.map((c) => c.id))
const availableCoupons = computed(() => {
  const amount = orderAmount.value
  const now = Date.now()
  return couponList.value.filter((c) => {
    const min = minSpend(c)
    if (amount < min) return false
    const to = c.valid_to ?? c.validTo ?? c.expire_time ?? c.expireTime
    if (to && new Date(to).getTime() < now) return false
    return (c.status || '') !== 'used'
  })
})

// 可用券（不限面额）：校验 id、状态、门槛、有效期，并按过期时间升序、按 id 去重
const sortedUsableCoupons = computed(() => {
  const amount = orderAmount.value
  const now = Date.now()
  const filtered = couponList.value
    .filter((c) => {
      if (!c || c.id == null) return false
      if ((c.status || '') !== 'unused') return false
      if (Number(c.amount) <= 0) return false
      if (amount < minSpend(c)) return false
      const to = c.valid_to ?? c.validTo ?? c.expire_time ?? c.expireTime
      if (to && new Date(to).getTime() < now) return false
      return true
    })
    .sort((a, b) => {
      const av = a.valid_to ?? a.validTo ?? a.expire_time ?? a.expireTime
      const bv = b.valid_to ?? b.validTo ?? b.expire_time ?? b.expireTime
      return new Date(av) - new Date(bv)
    })

  const seen = new Set()
  const unique = []
  for (const c of filtered) {
    const key = String(c.id)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(c)
  }
  return unique
})

// 按面额试放：券面额合计不超过「订单金额 - 积分抵扣」向上取整；放不下的跳过，继续看更小的券
const fittingCoupons = computed(() => {
  const cap = Math.ceil(Math.max(0, orderAmount.value - pointsDiscount.value))
  const picked = []
  let sum = 0
  for (const c of sortedUsableCoupons.value) {
    const amt = couponAmount(c)
    if (sum + amt > cap + 1e-6) continue
    picked.push(c)
    sum += amt
  }
  return picked
})

const availableCount = computed(() => fittingCoupons.value.length)

function couponAmount(c) {
  return Number(c.amount ?? c.template?.amount ?? 0)
}
function minSpend(c) {
  return Number(c.min_spend ?? c.minSpend ?? c.template?.minSpend ?? 0)
}
function selectCoupon(c) {
  selectedCoupon.value = c
}
function clearCoupon() {
  selectedCoupon.value = null
}

// 新增：优惠券滑块变化处理
const onCouponCountChange = (e) => {
  selectedCouponCount.value = e.detail.value
  clampPointsUse()
  clampGodaUse()
}

/** 积分上限：不超过会员积分，也不超过「原价 - 优惠券」 */
const clampPointsUse = () => {
  const cap = Math.min(memberPoints.value, Math.max(0, orderAmount.value - couponDiscount.value))
  if (pointsToUse.value > cap) {
    pointsToUse.value = Number(cap.toFixed(2))
    pointsInput.value = pointsToUse.value ? String(pointsToUse.value) : ''
  }
}

/** 咯哒券上限：不超过余额，也不超过「原价 - 优惠券 - 积分」 */
const clampGodaUse = () => {
  const cap = Math.min(godaBalance.value, Math.max(0, orderAmount.value - couponDiscount.value - pointsDiscount.value))
  if (godaToUse.value > cap) {
    godaToUse.value = Number(cap.toFixed(2))
    godaInput.value = godaToUse.value ? String(godaToUse.value) : ''
  }
}

const onPointsInput = (e) => {
  const raw = e?.detail?.value ?? e?.target?.value ?? ''
  let v = Number(raw) || 0
  if (v < 0) v = 0
  // 上限：不能超过会员积分，也不能超过「原价 - 优惠券」
  const cap = Math.min(memberPoints.value, Math.max(0, orderAmount.value - couponDiscount.value))
  if (v > cap) v = cap
  pointsToUse.value = Number(v.toFixed(2))
  pointsInput.value = pointsToUse.value ? String(pointsToUse.value) : ''
  console.log('[积分输入] raw=', raw, 'pointsToUse=', pointsToUse.value, 'cap=', cap)
}

const onGodaInput = (e) => {
  const raw = e?.detail?.value ?? e?.target?.value ?? ''
  let v = Number(raw) || 0
  if (v < 0) v = 0
  const cap = Math.min(godaBalance.value, Math.max(0, orderAmount.value - couponDiscount.value - pointsDiscount.value))
  if (v > cap) v = cap
  godaToUse.value = Number(v.toFixed(2))
  godaInput.value = godaToUse.value ? String(godaToUse.value) : ''
  console.log('[咯哒券输入] raw=', raw, 'godaToUse=', godaToUse.value, 'cap=', cap)
}

// 线下支付：微信 + 商家余额
const paymentMethods = computed(() => [
  {
    id: 1,
    name: '微信支付',
    desc: '使用微信支付',
    iconClass: 'icon-weixin'
  },
  {
    id: 3,
    name: '商家余额',
    desc: merchantBalance.value <= 0
      ? '余额不足'
      : (merchantBalance.value >= actualPayAmount.value
          ? `可用 ¥${formatAmount(merchantBalance.value)}`
          : `可用 ¥${formatAmount(merchantBalance.value)}，不足部分微信补`),
    iconClass: 'icon-qianbao'
  }
])

/**
 * 格式化金额
 */
const formatAmount = (amount) => {
  return Number(amount || 0).toFixed(2)
}

/** 个数展示（积分分值 / 券张数）：整数不带小数，有小数保留 2 位 */
const formatCount = (v) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return '0'
  return String(Number(n.toFixed(2)))
}

/**
 * 获取订单状态文本（支持后端数字状态：0/1=待支付，2=已支付等）
 */
const getStatusText = (status) => {
  const statusMap = {
    'pending': '待支付',
    'paid': '已支付',
    'pending_ship': '待发货',
    'shipping': '配送中',
    'pending_recv': '待收货',
    'completed': '已完成',
    'cancelled': '已取消',
    'refunding': '退款中',
    'refunded': '已退款',
    0: '待支付',
    1: '待支付',
    2: '已支付',
    3: '待发货',
    4: '已退款',
    5: '待收货',
    6: '已完成',
    7: '已取消',
    8: '退款中',
    9: '已退款'
  }
  return statusMap[status] ?? statusMap[String(status)] ?? '未知状态'
}

/** 是否为可支付状态（待支付） */
const isPendingStatus = (status) => {
  if (status === 'pending' || status === 0 || status === 1) return true
  if (status != null && String(status) === 'pending') return true
  return false
}

/**
 * 加载可用优惠券
 */
async function loadCoupons() {
  const token = uni.getStorageSync('token')
  if (!token) return
  const userInfo = uni.getStorageSync('userInfo') || {}
  const userId = userInfo.user_id ?? userInfo.id ?? userInfo.userId ?? userInfo.uid
  if (!userId) return
  
  loadingCoupons.value = true
  
  try {
    // ========== 分页循环加载开始 ==========
    let page = 1
    const pageSize = 200
    const maxPages = 500
    let allCoupons = []
    let hasMore = true
    
    while (hasMore && page <= maxPages) {
      const res = await getMyCoupons({ 
        user_id: userId, 
        status: 'unused',       // 线下只加载未使用的
        page: page, 
        page_size: pageSize 
      })
      
      const list = res.data?.coupons ?? res.coupons ?? res.data?.rows ?? res.data?.list ?? res.rows ?? res.list ?? []
      
      if (!Array.isArray(list) || list.length === 0) {
        hasMore = false
        break
      }
      
      allCoupons = allCoupons.concat(list)
      
      // 如果返回数量小于pageSize，说明没有更多数据了
      if (list.length < pageSize) {
        hasMore = false
      } else {
        page++
      }
    }
    
    console.log(`[线下支付] 共加载 ${allCoupons.length} 张优惠券（${page} 页）`)
    // ========== 分页循环加载结束 ==========
    
    couponList.value = Array.isArray(allCoupons) ? allCoupons : []
    
  } catch (e) {
    console.warn('[线下支付] 加载优惠券失败', e)
    couponList.value = []
  } finally {
    loadingCoupons.value = false
  }
}
// 监听可用张数：仅首次自动全选，之后只在超额时下调
let couponAutoSelected = false
watch(availableCount, (newCount) => {
  // 只在首次加载且用户还没选过时，自动全选
  if (!couponAutoSelected && selectedCouponCount.value === 0 && newCount > 0) {
    selectedCouponCount.value = newCount
    couponAutoSelected = true
    return
  }
  // 之后只在超过上限时下调（比如积分抵扣把可用额度压小了）
  if (selectedCouponCount.value > newCount) {
    selectedCouponCount.value = newCount
  }
}, { immediate: true })

// 券/积分/咯哒券变化会改变应付金额：余额使用量随之夹紧，避免超过应付
watch(actualPayAmount, () => {
  if (selectedMethod.value === 3) applyBalanceFen(balanceFen.value)
})
/**
 * 选择支付方式
 */
const selectMethod = (methodId) => {
  if (methodId === 3) {
    if (Number(merchantBalance.value || 0) <= 0) {
      uni.showToast({ title: '商家余额不足', icon: 'none' })
      return
    }
    selectedMethod.value = 3
    // 默认尽量用余额（余额够 = 原有「余额支付」体验；不够 = 自动混合）
    applyBalanceFen(balanceFen.value > 0 ? balanceFen.value : balanceMaxFen.value)
    return
  }
  selectedMethod.value = methodId
  balanceFen.value = 0
  balanceInput.value = ''
}

/**
 * 加载订单信息
 */
const loadOrder = async () => {
  if (!orderNo.value) {
    errorMessage.value = '订单号不能为空'
    loading.value = false
    return
  }
  // 仅在 URL 显式传 noPoints=1 时禁用积分；OFF 前缀不再强制禁用（后端已支持线下积分）
  if (disablePoints.value) pointsToUse.value = 0
  try {
    loading.value = true
    errorMessage.value = ''
    rawOrderResponse.value = null

    const no = orderNo.value
    console.log('[线下支付] 开始加载订单，订单号:', no, '（来源 pay:// 时仅用线下订单详情接口）')
    // pay://OFF... 的订单号只用 GET /api/offline/dingdan/xiangqing/{order_no}，与普通订单详情不是同一接口
    const isOfflineOrderNo = /^OFF/i.test(no)
    const isOtherOfflineLike = /^P\d+/i.test(no) || no.length >= 10
    let res = null
	
    if (isOfflineOrderNo) {
      // OFF 开头：仅调线下订单详情接口，不 fallback 到普通订单详情
      try {
        res = await getOfflineOrderDetail(no)
        rawOrderResponse.value = res
      } catch (e) {
        rawOrderResponse.value = {
          _from: 'getOfflineOrderDetail',
          _api: '/api/offline/dingdan/xiangqing/{order_no}',
          error: true,
          statusCode: e.statusCode ?? e.code,
          message: e.message || e.errorMsg || e.msg,
          detail: e.detail || (e.message ? undefined : e)
        }
        console.warn('[线下支付] 线下订单详情接口失败（如 401 需登录）:', e)
        throw e
      }
    } else if (isOtherOfflineLike) {
      try {
        res = await getOfflineOrderDetail(no)
        rawOrderResponse.value = res
      } catch (e) {
        rawOrderResponse.value = rawOrderResponse.value || {
          _from: 'getOfflineOrderDetail',
          error: true,
          statusCode: e.statusCode ?? e.code,
          message: e.message || e.errorMsg || e.msg,
          detail: e.detail || (e.message ? undefined : e)
        }
        res = null
      }
    }
    if (res == null && !isOfflineOrderNo) {
      try {
        res = await getOrderDetail(no)
        rawOrderResponse.value = rawOrderResponse.value || res
      } catch (e) {
        if (!rawOrderResponse.value) {
          rawOrderResponse.value = {
            _from: 'getOrderDetail',
            error: true,
            statusCode: e.statusCode ?? e.code,
            message: e.message || e.errorMsg || e.msg,
            detail: e.detail || (e.message ? undefined : e)
          }
        }
        throw e
      }
    }
    if (res == null) {
      throw new Error(isOfflineOrderNo ? '未获取到线下订单数据，请确认已登录' : '未获取到订单数据')
    }

    // 处理不同的响应格式
    let order = null
    if (res.data) {
      order = res.data
    } else if (res.order_info || res['order info']) {
      order = res.order_info || res['order info']
      if (res.items) order.items = res.items
    } else if (typeof res === 'object' && (res.id || res.order_no || res.orderNo)) {
      order = res
    } else {
      throw new Error('订单数据格式错误')
    }
    if (order && !order.order_no && no) order.order_no = no

    // 线下订单接口返回的 amount 单位为「分」，需转为「元」再展示和支付
    const isOfflineAmountFen = /^OFF/i.test(order?.order_no || no) || /^P\d+/i.test(order?.order_no || no)
    if (isOfflineAmountFen && order) {
      if (order.amount != null && typeof order.amount === 'number') order.amount = order.amount / 100
      if (order.total_amount != null && typeof order.total_amount === 'number') order.total_amount = order.total_amount / 100
    }

    orderData.value = order
    // 会员积分 / 咯哒券余额（user_assets）
    const ua = order?.user_assets || res?.user_assets || {}
    memberPoints.value = Number(ua.member_points || 0)
    godaBalance.value = Number(ua.goda_coupon_balance || 0)
    merchantBalance.value = Number(ua.merchant_balance || 0)
    // 白酒合同：订单详情若已带 contract_sign_id，重复进入不再签约
    isWineOrder.value = !!order?.is_wine_order
    // 白酒专区单：只接受 现金（微信）/ 商家余额 / 优惠券，禁用积分与咯哒券
    if (isWineOrder.value) {
      disablePoints.value = true
      pointsToUse.value = 0
      pointsInput.value = ''
    }
    wineContractNo.value = order?.contract_no || ''
    winePriceFen.value = Math.round(Number(order?.amount ?? order?.total_amount ?? 0) * 100) || 300000
    contractSignId.value = order?.contract_sign_id || null
    // 已选过提货/藏酒：直接展示结果，不再让用户选
    if (order?.post_pay_choice && order.post_pay_choice !== 'pending') {
      postPayChosen.value = true
      postPayResultText.value = order.post_pay_choice === 'pickup'
        ? '已选择提货，合同编码已作废'
        : '已保持藏酒状态，可在「藏酒排队」查看'
    }
    // 咯哒券：白酒专区单不可用（口径 B —— 券只能买普通商品区的商品）
    // 注意：后端 goda_coupon_allowed 当前为 is_wine_order，与口径相反，暂不可信，
    // 前端以 is_wine_order 为准；后端待办见《禹泽后端待办与注意事项》。
    if (isWineOrder.value) {
      godaToUse.value = 0
      godaInput.value = ''
    }
    console.log('[线下支付] 订单加载成功:', order)
    loading.value = false
    nextTick(() => {
      console.log('[线下支付] 已置 loading=false，orderData 已设置，应显示订单内容')
    })
    loadCoupons()

    // 检查订单状态（支持数字 0/1 表示待支付）
    if (!isPendingStatus(order.status)) {
      uni.showModal({
        title: '提示',
        content: `订单状态为：${getStatusText(order.status)}，无法支付`,
        showCancel: false,
        success: () => {
          goBack()
        }
      })
    }
  } catch (error) {
    console.error('[线下支付] 加载订单失败:', error)
    if (!rawOrderResponse.value) {
      rawOrderResponse.value = {
        error: true,
        statusCode: error.statusCode ?? error.code,
        message: error.message || error.errorMsg || error.msg,
        detail: error.detail || (error.message ? undefined : error)
      }
    }
    errorMessage.value = error.message || '加载订单信息失败，请重试'
    uni.showToast({
      title: errorMessage.value,
      icon: 'none',
      duration: 3000
    })
  } finally {
    loading.value = false
  }
}

/**
 * 处理支付
 */
const onContractConfirm = async (done) => {
  try {
    const res = await signWineContract(wineContractNo.value)
    const d = (res && res.data) || res || {}
    contractSignId.value = d.contract_sign_id || null
    if (!contractSignId.value) throw new Error('签署结果缺少 contract_sign_id')
    showContractDialog.value = false
    uni.showToast({ title: '合同签署成功', icon: 'success' })
    // 继续原支付流程
    setTimeout(() => handlePayment(), 600)
  } catch (e) {
    uni.showToast({ title: e?.message || '签署失败', icon: 'none' })
  } finally {
    done && done()
  }
}

/** 白酒支付后二选一：提货 / 藏酒 */
const choosePostPay = async (choice) => {
  if (postPayChosen.value) return
  const cno = wineContractNo.value
  if (!cno) {
    uni.showToast({ title: '缺少合同编码', icon: 'none' })
    return
  }

  uni.showLoading({ title: '处理中...' })
  try {
    const res = await chooseWinePostPayAction(cno, choice)
    const d = (res && res.data) || res || {}
    postPayChosen.value = true

    if (choice === 'pickup') {
      postPayResultText.value = `合同编码 ${cno} 已作废\n请凭码到店提货`
    } else {
      postPayResultText.value = `已保持藏酒状态\n可在「我的 → 藏酒排队」查看`
    }
    uni.hideLoading()
  } catch (e) {
    uni.hideLoading()
    uni.showToast({ title: e?.message || '操作失败，请重试', icon: 'none' })
  }
}

const handlePayment = async () => {
  if (paying.value) return
  
  if (!orderData.value) {
    uni.showToast({ title: '订单信息不存在', icon: 'none' })
    return
  }

  const amount = actualPayAmount.value

  // 检查登录状态
  const token = uni.getStorageSync('token')
  if (!token) {
    uni.showModal({
      title: '提示',
      content: '请先登录后再进行支付',
      success: (res) => {
        if (res.confirm) {
          uni.reLaunch({ url: '/pages/index/index' })
        }
      }
    })
    return
  }

  // 白酒订单必须先签署电子合同
  if (isWineOrder.value && !contractSignId.value) {
    if (!wineContractNo.value) {
      uni.showToast({ title: '订单缺少合同编码，请重新扫码', icon: 'none' })
      return
    }
    showContractDialog.value = true
    return
  }

  try {
    paying.value = true
    uni.showLoading({ title: '正在支付...' })

    const orderNumber = orderData.value.order_no || orderData.value.orderNo || orderNo.value
    const couponIds = selectedCouponIds.value.length ? selectedCouponIds.value : null
	const pts = !disablePoints.value && pointsToUse.value > 0 ? String(pointsToUse.value) : null
	const godaCoupons = !isWineOrder.value && godaToUse.value > 0 ? String(godaToUse.value) : null

    const payFenTotal = Math.max(0, Math.round(Number(amount) * 100))
    const balanceFenToUse = selectedMethod.value === 3 ? clampBalanceFen(balanceFen.value) : 0
    const useMixed = selectedMethod.value === 3 && payFenTotal > 0 && balanceFenToUse > 0 && balanceFenToUse < payFenTotal
    const usePureBalance = selectedMethod.value === 3 && (payFenTotal <= 0 || balanceFenToUse >= payFenTotal)
    const useWechatFallback = selectedMethod.value === 3 && payFenTotal > 0 && balanceFenToUse <= 0

    if (selectedMethod.value === 1 || useMixed || useWechatFallback) {
      // 微信支付（统一下单）
      const { refreshUserInfo, getUserInfo } = await import('@/api/user.js')
      const parseMaybeJson = (v) => {
        if (!v) return null
        if (typeof v === 'object') return v
        try { return JSON.parse(v) } catch (e) { return null }
      }

      const resolveOpenid = async () => {
        let wechatInfoRaw = uni.getStorageSync('wechatInfo')
        let wechatInfo = parseMaybeJson(wechatInfoRaw) || wechatInfoRaw
        let userInfo = uni.getStorageSync('userInfo') || {}
        const list = [
          wechatInfo && (wechatInfo.openid || wechatInfo.wechat_openid || wechatInfo.wx_openid || wechatInfo.mp_openid),
          uni.getStorageSync('openid'),
          userInfo && (userInfo.openid || userInfo.wechat_openid || userInfo.wx_openid || userInfo.mp_openid || (userInfo.wechat_info && userInfo.wechat_info.openid))
        ]
        for (const v of list) if (v) return v

        try {
          console.log('[线下支付] OpenID 未在本地找到，尝试刷新用户信息')
          const refreshed = await refreshUserInfo()
          const refreshedWechat = parseMaybeJson(refreshed?.wechat_info || refreshed?.wechatInfo || uni.getStorageSync('wechatInfo')) || refreshed?.wechat_info || refreshed?.wechatInfo
          const refreshedUser = uni.getStorageSync('userInfo') || refreshed
          const afterList = [
            refreshedWechat && (refreshedWechat.openid || refreshedWechat.wechat_openid),
            refreshedUser && (refreshedUser.openid || refreshedUser.wechat_openid || refreshedUser.wx_openid || refreshedUser.mp_openid),
            uni.getStorageSync('openid')
          ]
          for (const v of afterList) if (v) return v
        } catch (err) {
          console.warn('[线下支付] 刷新用户信息失败:', err)
        }

        try {
          const userInfoStored = uni.getStorageSync('userInfo') || {}
          const mobile = userInfoStored.mobile || userInfoStored.phone
          if (mobile) {
            const resp = await getUserInfo(mobile)
            const data = resp && (resp.data || resp)
            const cand = data && (data.openid || data.wechat_openid || (data.wechat_info && data.wechat_info.openid))
            if (cand) {
              try { uni.setStorageSync('openid', cand) } catch (e) {}
              return cand
            }
          }
        } catch (err) {
          console.warn('[线下支付] getUserInfo 获取 openid 失败:', err)
        }
        return null
      }

      const openid = await resolveOpenid()
      if (!openid) {
        uni.showModal({
          title: '提示',
          content: '微信支付需要微信登录信息，请重新使用微信登录后再试',
          showCancel: false,
          success: (res) => {
            if (res.confirm) uni.reLaunch({ url: '/pages/index/index' })
          }
        })
        return
      }

      const userInfo = uni.getStorageSync('userInfo') || {}
      const userId = userInfo.user_id ?? userInfo.id ?? userInfo.userId ?? userInfo.uid ?? null
      const yuan = Number(amount) || 0
      let totalFeeFen = Math.round(yuan * 100)
      // 有应付金额但四舍五入为 0 分时，至少 1 分，避免后端不下发 total_fee 导致「调用支付JSAPI缺少参数：total_fee」
      if (yuan > 0 && totalFeeFen < 1) totalFeeFen = 1

      const res = await offlinePayUnified(
        orderNumber, couponIds, openid, userId, totalFeeFen, pts, godaCoupons,
        useMixed ? 'mixed' : 'wechat',
        contractSignId.value,
        useMixed ? balanceFenToUse : null
      )


      const payParamsRaw = pickWechatPayParamsFromUnifiedResponse(res)

      console.log('[线下支付] 统一下单响应:', JSON.stringify(res, null, 2))
      console.log('[线下支付] 解析出的 payParams:', JSON.stringify(payParamsRaw, null, 2))

      const needWx = res?.data?.need_wechat_pay !== false
      if (!needWx || (payParamsRaw && payParamsRaw.paySign === 'ZERO_ORDER_SIGN')) {
        // 零元单或已由服务端结算，跳过 requestPayment
        console.log('[线下支付] 无需微信支付，直接成功')
        paymentSuccess.value = true
        paymentResultMsg.value = ''
        showPaymentResult.value = true
        try {
          await bindToMerchantIfOffline()
          await handleReferralCode()
        } catch (e) {
          console.warn('[线下支付] 支付回调处理异常', e)
        }
      } else {
        const payArgs = buildWxMiniProgramPaymentArgs(payParamsRaw)
        if (!payArgs || !payArgs.timeStamp || !payArgs.nonceStr || !payArgs.package || !payArgs.paySign) {
          console.error('[线下支付] 支付参数不完整(规范化后):', payArgs, 'raw:', payParamsRaw)
          throw new Error('支付参数错误，请重试')
        }

        await new Promise((resolve, reject) => {
          requestWxMiniProgramPayment(payArgs)
            .then(async (payRes) => {
              console.log('[线下支付] 微信支付成功:', payRes)
              try {
                console.log('[线下支付] 开始支付成功回调：绑定与推荐处理')
                await bindToMerchantIfOffline()
                await handleReferralCode()
                console.log('[线下支付] 支付成功回调结束：绑定与推荐处理')
              } catch (e) {
                console.warn('[线下支付] 支付回调处理异常', e)
              }
              paymentSuccess.value = true
              paymentResultMsg.value = ''
              showPaymentResult.value = true
              resolve(payRes)
            })
            .catch((err) => {
              const p = parseWechatPaymentFail(err)
              if (p.userCancelled) {
                console.log('[线下支付] 用户取消支付:', p.rawMsg)
              } else {
                console.error('[线下支付] 微信支付失败:', err)
              }
              const friendlyMsg = p.userCancelled
                ? (useMixed ? '已取消支付，余额部分将稍后退回' : '用户已取消支付')
                : p.userHint
              const e = new Error(friendlyMsg)
              e._userCancelledPayment = p.userCancelled
              e._mixedPay = useMixed
              e._legacyTotalFeeMsg = p.legacyTotalFeeMsg
              if (useMixed) {
                setTimeout(() => { refreshMerchantBalance() }, 2000)
              }
              reject(e)
            })
        })
      }
    } else if (usePureBalance) {
      // 余额支付：后端直接扣款结算，不需要调起微信
      const userInfo = uni.getStorageSync('userInfo') || {}
      const userId = userInfo.user_id ?? userInfo.id ?? userInfo.userId ?? userInfo.uid ?? null
      const yuan = Number(amount) || 0
      let totalFeeFen = Math.round(yuan * 100)
      if (yuan > 0 && totalFeeFen < 1) totalFeeFen = 1
      const res = await offlinePayUnified(
        orderNumber, couponIds, null, userId, totalFeeFen, pts, godaCoupons, 'balance', contractSignId.value, null
      )
      // 后端返回 need_wechat_pay: false 代表已结算完成
      if (res?.data?.need_wechat_pay === false || res?.data?.paid_immediately === true) {
        console.log('[线下支付] 余额支付成功')
        try {
          await bindToMerchantIfOffline()
          await handleReferralCode()
        } catch (e) {
          console.warn('[线下支付] 支付回调处理异常', e)
        }
        paymentSuccess.value = true
        paymentResultMsg.value = ''
        showPaymentResult.value = true
      } else {
        throw new Error('余额支付未完成，请稍后重试')
      }
    } else if (selectedMethod.value === 2) {
      uni.showToast({ title: '支付宝支付暂未开通', icon: 'none' })
    }
  } catch (error) {
    const msg = error?.message || ''
    if (error?._userCancelledPayment || parseWechatPaymentFail(error).userCancelled) {
      console.log('[线下支付] 已取消支付，不展示失败页:', msg)
      uni.showToast({ title: error?._mixedPay ? '已取消支付，余额部分将稍后退回' : '已取消支付', icon: 'none' })
    } else {
      console.error('[线下支付] 支付失败:', error)
      paymentSuccess.value = false
      paymentResultMsg.value = msg || '支付失败，请重试'
      showPaymentResult.value = true
    }
  } finally {
    paying.value = false
    uni.hideLoading()
    // 绑定成功的提示必须等 hideLoading 之后再弹，否则会被一起收掉
    if (bindSuccessPending.value) {
      bindSuccessPending.value = false
      uni.showToast({
        title: '推荐人绑定成功',
        icon: 'success',
        duration: 2000
      })
    }
  }
}

/**
 * 微信支付（与正常购物支付页一致：多来源获取 openid + 刷新用户信息回退）
 */




/**
 * 线下支付成功：把当前用户绑到商家下面（推荐人=商家）
 */
const bindToMerchantIfOffline = async () => {
  try {
    // 直接使用静态导入的 bindReferrer，不再动态导入
    const order = orderData.value
    const merchantId = order?.merchant_id ?? order?.merchantId
    if (merchantId == null || merchantId === '') {
      console.log('[线下支付绑定] 跳过：订单缺少 merchant_id', { merchantId })
      return
    }
    const userInfo = uni.getStorageSync('userInfo') || {}
    if (userInfo.referrer_id || userInfo.referrerId) {
      console.log('[线下支付绑定] 跳过：用户已绑定推荐人', {
        referrerId: userInfo.referrer_id || userInfo.referrerId
      })
      return
    }
    const mobile = userInfo.mobile || userInfo.phone
    const userId = userInfo.user_id ?? userInfo.id ?? userInfo.userId ?? userInfo.uid
    const referrerUserId = Number(merchantId) || String(merchantId).trim()
    if (!referrerUserId) {
      console.log('[线下支付绑定] 跳过：referrerUserId 无效', { merchantId, referrerUserId })
      return
    }
    const resolveMobileFromApi = (res) => {
      if (!res) return ''
      const data = res.data != null ? res.data : res
      if (data && typeof data === 'object') {
        const m = data.mobile ?? data.phone ?? data.data?.mobile ?? data.data?.phone
        return m ? String(m).trim() : ''
      }
      return typeof data === 'string' ? data.trim() : ''
    }
    // 普通用户页面不再调用管理员接口 /user/mobile；买方手机号只取本地登录信息
    const buyerMobile = mobile ? String(mobile).trim() : ''
    if (!buyerMobile) {
      console.warn('[线下支付绑定] 跳过：本地缺少买方手机号', { userId })
      return
    }
    // 推荐人直接用 referrer_id 绑定，避免查询他人手机号
    if (String(referrerUserId) === String(userId)) {
      console.warn('[线下支付绑定] 跳过：推荐人与买方相同', { referrerUserId })
      return
    }
    const payload = { mobile: buyerMobile, referrer_id: referrerUserId }
    console.log('[线下支付绑定] 调用 bindReferrer', payload)
    // silent: 400（已有推荐人/不能绑下级）、404（用户不存在）属预期业务态，不弹全局 toast
    await bindReferrer(payload, { silent: true })
    console.log('[线下支付绑定] ✅ 绑定成功', payload)
    bindSuccessPending.value = true
  } catch (e) {
    // 400/404 静默：属预期业务态（多数是用户已有推荐人），不提示、不影响支付
    const statusCode = Number(e?.statusCode || e?.code || 0)
    if (statusCode === 400 || statusCode === 404) {
      console.log(`[线下支付绑定] ${statusCode} 属预期业务态，静默处理`, e?.message || '')
    } else {
      console.error('[线下支付绑定] ❌ 绑定流程异常（不影响支付）', e)
    }
  }
}

const handleReferralCode = async () => {
  try {
    // 直接使用静态导入的 bindReferrer 和 clearPendingReferrer
    const pending = getPendingReferrer()
    if (!pending || !pending.referralCode) {
      console.log('[线下支付] 没有待绑定的推荐码')
      return
    }

    const userInfo = uni.getStorageSync('userInfo') || {}
    const mobile = userInfo.mobile || userInfo.phone
    
    if (!mobile) {
      console.warn('[线下支付] 无法获取用户 mobile，跳过绑定推荐人')
      return
    }

    if (userInfo.referrer_id || userInfo.referrerId) {
      console.log('[线下支付] 用户已有推荐人，跳过绑定')
      clearPendingReferrer()
      return
    }

    console.log('[线下支付] 尝试绑定推荐人:', { mobile, referrer_code: pending.referralCode })

    // silent: 400/404 属预期业务态，不弹全局 toast
    await bindReferrer({
      mobile: mobile,
      referrer_code: pending.referralCode
    }, { silent: true })

    console.log('[线下支付] 绑定推荐人成功')
    clearPendingReferrer()
    bindSuccessPending.value = true
  } catch (error) {
    // 400/404 静默：属预期业务态，不提示、不影响支付
    const statusCode = Number(error?.statusCode || error?.code || 0)
    if (statusCode === 400 || statusCode === 404) {
      console.log(`[线下支付] 绑定推荐人 ${statusCode} 属预期业务态，静默处理`, error?.message || '')
      clearPendingReferrer()
    } else {
      console.error('[线下支付] 绑定推荐人失败:', error)
    }
  }
}

/**
 * 返回
 */
const goBack = () => {
  uni.navigateBack({
    fail: () => {
      uni.switchTab({ url: '/pages/home/home' })
    }
  })
}

/** 复制订单号 */
const copyOrderNo = () => {
  const no = orderData.value?.order_no || orderData.value?.orderNo || orderNo.value
  if (!no) return
  uni.setClipboardData({ data: no, success: () => uni.showToast({ title: '已复制', icon: 'success' }) })
}

/** 关闭支付结果弹窗 */
const hidePaymentResult = () => {
  showPaymentResult.value = false
}

/** 返回首页 */
const goHome = () => {
  showPaymentResult.value = false
  uni.switchTab({ url: '/pages/home/home' })
}

/** 从扫码结果或参数字符串中解析订单号（支持 pay://订单号、纯订单号） */
function parseOrderNoFromOptions(options) {
  if (!options || typeof options !== 'object') return ''
  let orderNo = (options.orderNo || options.order_no || options.o || '').trim()
  if (orderNo) return orderNo
  const q = (options.q || options.scene || '').trim()
  if (q) {
    try {
      const decoded = decodeURIComponent(q)
      if (decoded.startsWith('pay://')) return decoded.slice(6).trim()
      if (/^(OFF|P)\w+/.test(decoded)) return decoded
    } catch (e) {}
    if (q.startsWith('pay://')) return q.slice(6).trim()
    if (/^(OFF|P)\w+/.test(q)) return q
  }
  for (const v of Object.values(options)) {
    const s = String(v || '').trim()
    if (s && (/^OFF/i.test(s) || /^P\d+/.test(s))) return s
  }
  return ''
}

/** 微信小程序等环境下 onLoad 的 options 可能为空，从当前页实例再取一次 */
function getPageOptions() {
  try {
    if (typeof getCurrentPages !== 'function') return {}
    const pages = getCurrentPages()
    const cur = pages[pages.length - 1]
    if (!cur) return {}
    const opts = cur.options || (cur.$page && cur.$page.options) || {}
    return opts
  } catch (e) {
    return {}
  }
}

onLoad((options) => {
  const token = uni.getStorageSync('token')
  if (!token) {
    console.warn('[线下支付] 未登录，阻止进入支付页')
    uni.showModal({
      title: '请先登录',
      content: '登录后才能继续支付',
      confirmText: '去登录',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          uni.reLaunch({ url: '/pages/index/index' })
        } else {
          goBack()
        }
      }
    })
    loading.value = false
    return
  }
  const opts = options && Object.keys(options || {}).length > 0 ? options : getPageOptions()
  console.log('[线下支付] 页面加载参数 onLoad:', options, 'getPageOptions:', opts)
  
  let orderNoFromParams = parseOrderNoFromOptions(opts || {})
  
  if (!orderNoFromParams) {
    const pending = getPendingReferrer()
    if (pending && pending.orderNo) {
      orderNoFromParams = pending.orderNo
      console.log('[线下支付] 从本地存储获取订单号:', orderNoFromParams)
    }
  }
  
  if (!orderNoFromParams) {
    errorMessage.value = '未识别到订单号，请重新扫码或通过链接进入'
    loading.value = false
    rawOrderResponse.value = null
    return
  }
  
  orderNo.value = orderNoFromParams.trim()
  // 仅在 URL 显式传 noPoints=1 时禁用积分
  if (opts.noPoints === '1') {
      disablePoints.value = true
  }
  if (disablePoints.value) pointsToUse.value = 0
  console.log('[线下支付] 解析到订单号:', orderNo.value)
  loadOrder()
})

onShow(() => {
  const token = uni.getStorageSync('token')
  if (!token) return
  // 混合支付是「余额预扣、微信后付」，取消后退回有延迟：只刷新余额，不整页重载
  if (orderNo.value && selectedMethod.value === 3) {
    refreshMerchantBalance()
    return
  }
  if (orderNo.value) return
  const opts = getPageOptions()
  const parsed = parseOrderNoFromOptions(opts)
  if (parsed) {
    orderNo.value = parsed
    console.log('[线下支付] onShow 兜底解析到订单号:', orderNo.value)
    loadOrder()
  }
})

onMounted(() => {
  console.log('[线下支付] 页面已挂载')
})
</script>

<style scoped>
/* 与积分确认订单页一致的整体布局 */
.confirm-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 120rpx;
}

.order-body {
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* 加载中 */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx 0;
}

.loading-text {
  margin-top: 30rpx;
  font-size: 28rpx;
  color: #999;
}

.order-error-tip {
  padding: 20rpx 24rpx;
  background: #fff3cd;
  color: #856404;
  font-size: 26rpx;
  border-radius: 12rpx;
  margin: 20rpx;
}

/* 到店支付/门店/订单号（参照地址栏） */
.address-section {
  background: white;
  padding: 30rpx;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.address-info {
  flex: 1;
}

.address-header {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 12rpx;
}

.receiver-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.receiver-phone {
  font-size: 28rpx;
  color: #666;
}

.address-detail {
  font-size: 26rpx;
  color: #666;
  line-height: 1.5;
}

.address-arrow {
  font-size: 24rpx;
  color: #1989fa;
  padding: 8rpx 16rpx;
}

/* 商品清单 */
.products-section {
  background: white;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
}

.product-item {
  display: flex;
  gap: 20rpx;
  padding: 20rpx;
  background: #f8f9fa;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  align-items: center;
}

.product-item:last-child {
  margin-bottom: 0;
}

.product-image {
  width: 120rpx;
  height: 120rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
  background: #f0f0f0;
}

.product-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}

.product-name {
  font-size: 28rpx;
  color: #333;
  font-weight: 600;
  line-height: 1.4;
  margin-bottom: 8rpx;
}

.product-spec {
  font-size: 24rpx;
  color: #999;
  margin-bottom: 8rpx;
}

.product-price-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-price {
  font-size: 28rpx;
  color: #ff4757;
  font-weight: bold;
}

.product-quantity {
  font-size: 24rpx;
  color: #999;
}

.product-total {
  font-size: 32rpx;
  color: #ff4757;
  font-weight: bold;
  flex-shrink: 0;
}

/* 优惠券区域 */
.coupon-section {
  background: #fff8e1;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

/* 积分抵扣区域 */
.points-section {
  background: #e8f5e9;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.points-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-top: 16rpx;
}

.points-row .input-label {
  font-size: 28rpx;
  color: #333;
  flex-shrink: 0;
}

.points-input {
  flex: 1;
  height: 64rpx;
  padding: 0 20rpx;
  font-size: 28rpx;
  background: #fff;
  border-radius: 8rpx;
  border: 1rpx solid #c8e6c9;
}

.use-max-btn {
  font-size: 26rpx;
  color: #2e7d32;
  padding: 12rpx 24rpx;
  background: #fff;
  border: 1rpx solid #2e7d32;
  border-radius: 20rpx;
  height: auto;
  line-height: 1.4;
}

.points-tips {
  margin-top: 16rpx;
  padding: 0 4rpx;
}

.points-tips .tip-item {
  display: block;
  font-size: 24rpx;
  color: #666;
  line-height: 1.6;
}

.available-points {
  font-size: 24rpx;
  color: #ff9800;
}

.selected-coupon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx;
  background: #fff3e0;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}

.selected-coupon-content {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.selected-coupon-name {
  font-size: 28rpx;
  color: #333;
}

.selected-coupon-value {
  font-size: 28rpx;
  color: #ff9800;
  font-weight: 600;
}

.cancel-coupon-btn {
  font-size: 26rpx;
  color: #ff9800;
  padding: 8rpx 20rpx;
  background: transparent;
  border: 1rpx solid #ff9800;
  border-radius: 20rpx;
  height: auto;
  line-height: 1.5;
}

.coupon-list-wrap {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.coupon-item {
  display: flex;
  align-items: center;
  padding: 20rpx;
  background: #fff;
  border-radius: 12rpx;
  border: 1rpx solid #ffe0b2;
}

.coupon-left {
  display: flex;
  flex-direction: column;
  margin-right: 20rpx;
}

.coupon-value {
  font-size: 32rpx;
  font-weight: 600;
  color: #ff9800;
}

.coupon-condition {
  font-size: 22rpx;
  color: #999;
  margin-top: 4rpx;
}

.coupon-right {
  flex: 1;
}

.coupon-name {
  font-size: 26rpx;
  color: #666;
}

.no-coupons,
.coupon-loading {
  padding: 24rpx;
  text-align: center;
  font-size: 28rpx;
  color: #999;
}

.no-coupons-text {
  font-size: 26rpx;
  color: #999;
}

/* 支付方式（配送方式样式） */
.delivery-way-section {
  background: white;
  padding: 30rpx;
  margin-bottom: 20rpx;
  border-radius: 16rpx;
}

.delivery-way-options {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-top: 20rpx;
}

.delivery-way-option {
  display: flex;
  align-items: center;
  padding: 24rpx;
  background: #f8f9fa;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
  transition: all 0.3s;
}

.delivery-way-option.active {
  background: #f0f4ff;
  border-color: #3d6bff;
}

.delivery-way-option.disabled {
  opacity: 0.45;
}

.delivery-way-icon {
  font-size: 40rpx;
  margin-right: 20rpx;
}

.delivery-way-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.delivery-way-name {
  font-size: 30rpx;
  font-weight: 500;
  color: #333;
}

.delivery-way-desc {
  font-size: 24rpx;
  color: #999;
}

.delivery-way-radio {
  font-size: 32rpx;
  color: #3d6bff;
  margin-left: 20rpx;
}

/* 价格明细 */
.price-detail {
  background: white;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
}

.detail-label {
  font-size: 26rpx;
  color: #666;
}

.detail-value {
  font-size: 26rpx;
  color: #333;
}

.detail-row.discount .detail-value {
  color: #4caf50;
}

.detail-row.total {
  border-top: 1rpx solid #f0f0f0;
  padding-top: 16rpx;
  margin-top: 8rpx;
}

.detail-row.total .detail-value {
  font-size: 36rpx;
  font-weight: bold;
  color: #ff4757;
}

.earn-points-row {
  display: flex;
  justify-content: space-between;
  padding: 16rpx;
  background: #fff3e0;
  margin: 20rpx -30rpx -30rpx;
  border-radius: 0 0 16rpx 16rpx;
}

.earn-label {
  font-size: 26rpx;
  color: #666;
}

.earn-value {
  font-size: 28rpx;
  font-weight: bold;
  color: #ff9800;
}

/* 底部提交栏 */
.submit-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: white;
  padding: 20rpx 30rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 -4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.total-info {
  display: flex;
  align-items: baseline;
  gap: 8rpx;
  flex: 1;
}

.total-label {
  font-size: 26rpx;
  color: #666;
}

.total-price {
  font-size: 36rpx;
  font-weight: bold;
  color: #ff4757;
}

.submit-btn {
  padding: 24rpx 60rpx;
  background: linear-gradient(135deg, #ff6b6b, #ff8787);
  color: white;
  font-size: 28rpx;
  border-radius: 40rpx;
  border: none;
  height: auto;
  line-height: 1;
  margin-left: 20rpx;
  flex-shrink: 0;
}

.submit-btn:disabled {
  background: #ccc;
  opacity: 0.7;
}

/* 订单详情接口原始返回 */
.raw-response-card {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  border: 1rpx solid #eee;
  margin: 20rpx;
}

.raw-response-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 28rpx;
  background: #f8f9fa;
}

.raw-response-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
}

.raw-response-toggle {
  font-size: 26rpx;
  color: #666;
}

.raw-response-body {
  max-height: 400rpx;
  padding: 20rpx 28rpx;
}

.raw-response-text {
  font-size: 24rpx;
  color: #555;
  word-break: break-all;
  white-space: pre-wrap;
  line-height: 1.5;
}

/* 支付结果弹窗 */
.payment-result {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.result-content {
  width: 600rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 48rpx;
  text-align: center;
}

.result-icon { font-size: 100rpx; margin-bottom: 24rpx; }
.result-icon.success { color: #07c160; }
.result-icon.failed { color: #ee0a24; }
.result-title { font-size: 34rpx; font-weight: 600; color: #333; display: block; margin-bottom: 16rpx; }
.result-desc { font-size: 28rpx; color: #666; display: block; margin-bottom: 40rpx; }
.result-actions { display: flex; flex-direction: row; gap: 20rpx; }
.result-btn { flex: 1; padding: 24rpx; border-radius: 12rpx; font-size: 30rpx; }
.result-btn.primary { background: #07c160; color: #fff; border: none; }
.result-btn.secondary { background: #f5f5f5; color: #333; border: none; }

/* 错误提示（无订单时） */
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx 40rpx;
  min-height: 400rpx;
}

.error-icon {
  font-size: 80rpx;
  margin-bottom: 30rpx;
}

.error-text {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 20rpx;
  text-align: center;
}

.error-hint {
  font-size: 26rpx;
  color: #999;
  margin-bottom: 40rpx;
  text-align: center;
}

.retry-btn,
.back-btn {
  width: 200rpx;
  padding: 20rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
  margin: 10rpx;
}

.retry-btn {
  background: #3d6bff;
  color: white;
  border: none;
}

.back-btn {
  background: white;
  color: #666;
  border: 1rpx solid #ddd;
}
.coupon-slider-row {
  margin-top: 20rpx;
  padding: 20rpx 0;
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.slider-label {
  font-size: 26rpx;
  color: #666;
  width: 180rpx;
}
.coupon-slider {
  flex: 1;
}
.balance-split {
  padding: 8rpx 0 4rpx;
}
.split-text {
  font-size: 22rpx;
  color: #999;
}
.auto-coupon-info {
  background: #fff3e0;
  padding: 20rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}
.info-text {
  font-size: 28rpx;
  color: #ff9800;
  font-weight: 600;
  display: block;
}
.info-desc {
  font-size: 26rpx;
  color: #666;
  margin-top: 8rpx;
}
.info-tip {
  font-size: 24rpx;
  color: #999;
  margin-top: 8rpx;
}

/* 白酒支付后二选一 */
.wine-choice {
  width: 100%;
  margin-top: 32rpx;
  padding: 0 24rpx;
}
.wine-choice-title {
  display: block;
  text-align: center;
  font-size: 26rpx;
  color: #999;
  margin-bottom: 20rpx;
}
.wine-choice-card {
  background: #fff;
  border: 2rpx solid #d4a24c;
  border-radius: 16rpx;
  padding: 28rpx;
  margin-bottom: 16rpx;
}
.choice-name {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #d4a24c;
  margin-bottom: 8rpx;
}
.choice-desc {
  display: block;
  font-size: 24rpx;
  color: #999;
}

.wine-choice-sub {
  display: block;
  text-align: center;
  font-size: 24rpx;
  color: #999;
  margin-bottom: 24rpx;
}

.wine-choice-card.primary {
  border-color: #d4a24c;
}
.wine-choice-card.primary .choice-name {
  color: #d4a24c;
}

.wine-choice-card.danger {
  border-color: #e8a0a0;
}
.wine-choice-card.danger .choice-name {
  color: #e74c3c;
}

.wine-choice-tip {
  display: block;
  text-align: center;
  font-size: 22rpx;
  color: #bbb;
  margin-top: 16rpx;
}

.wine-choice-done {
  margin-top: 32rpx;
  padding: 24rpx 32rpx;
  background: #fff8e6;
  border-radius: 12rpx;
}
.done-text {
  font-size: 26rpx;
  color: #8a6d1f;
  line-height: 1.7;
  white-space: pre-line;
}
</style>
