<template>
  <view class="contract-mask" v-if="visible" @tap.stop="preview && $emit('cancel')">
    <view class="contract-dialog">
      <view class="dialog-title">禹泽坛装白酒电子购销合同</view>

      <scroll-view class="contract-body" scroll-y>
        <view class="contract-text">
          <text class="text-p">合同编号：{{ contractNo || '__________' }}（小程序自动生成唯一编号）</text>

          <text class="text-title">出卖人（甲方，六星店长）</text>
          <text class="text-p">姓名：{{ sellerName || '__________' }}　　小程序ID：{{ sellerId || '__________' }}</text>

          <text class="text-title">买受人（乙方）</text>
          <text class="text-p">姓名：{{ buyerName || '__________' }}　　小程序ID：{{ buyerId || '__________' }}</text>

          <text class="text-p">鉴于：甲方在禹泽数字科技小程序白酒专卖专区挂牌出售100斤坛装白酒，乙方自愿购买，双方达成如下协议：</text>

          <text class="text-p">1. 标的物：100斤坛装白酒，酒价款{{ priceText }}元（不含酒坛器皿、物流包装费），合同编号为本酒坛唯一权属标识。</text>

          <text class="text-p">2. 价款支付：乙方选择 □现金支付 / □余额支付 / □优惠券抵扣。支付完成，小程序内本合同编号权属转移至乙方名下。</text>

          <text class="text-p">3. 实物交付：权属过户完成后，甲乙双方自行约定提货、仓储、物流事宜，平台仅负责线上权属登记，不负责实物交付。</text>

          <text class="text-p">4. 酒品质量：甲方承诺酒品来源合法，品质符合约定。</text>

          <text class="text-p">5. 权属约定：本合同编号仅代表小程序内酒品权属登记，实物所有权以实物交接为准。</text>

          <text class="text-p">6. 禁止约定：本合同不代表金融资产交易，不得炒作本酒坛编号。</text>

          <text class="text-p">7. 争议解决：协商不成，提交甲方所在地人民法院。</text>

          <view class="sign-block">
            <text class="text-p">甲方签字：{{ sellerName || '__________' }}（电子确认）</text>
            <text class="text-p">乙方签字：{{ buyerName || '__________' }}（电子确认）</text>
            <text class="text-p">签订日期：{{ signDate }}</text>
          </view>

          <text class="text-note">备注：小程序内存储电子版本，线下可按需打印。</text>
        </view>
      </scroll-view>

      <view v-if="!preview" class="agree-row" @tap="agreed = !agreed">
        <view class="checkbox" :class="{ checked: agreed }">
          <text v-if="agreed" class="check-icon">✓</text>
        </view>
        <text class="agree-text">我已阅读并同意以上合同条款</text>
      </view>

      <!-- 预览模式：只读，仅提供关闭 -->
      <view v-if="preview" class="dialog-actions">
        <view class="btn confirm" @tap="$emit('cancel')">我已阅读，关闭</view>
      </view>

      <view v-else class="dialog-actions">
        <view class="btn cancel" @tap="$emit('cancel')">取消</view>
        <view
          class="btn confirm"
          :class="{ disabled: !agreed || signing }"
          @tap="onConfirm"
        >
          {{ signing ? '签署中...' : '确认签署' }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  visible: Boolean,
  contractNo: String,
  priceFen: { type: Number, default: 300000 },
  // 预览模式：只读展示合同正文，不显示勾选与「确认签署」
  preview: { type: Boolean, default: false },
  // 合同双方（不传则显示下划线占位）
  sellerName: { type: String, default: '' },
  sellerId: { type: [String, Number], default: '' },
  buyerName: { type: String, default: '' },
  buyerId: { type: [String, Number], default: '' }
})
const emit = defineEmits(['confirm', 'cancel'])

const agreed = ref(false)
const signing = ref(false)

/** 酒价款：300000 分 → "3000"（去掉无意义的小数零） */
const priceText = computed(() => {
  const yuan = Number(props.priceFen || 0) / 100
  return Number.isInteger(yuan) ? String(yuan) : yuan.toFixed(2)
})

/** 签订日期：YYYY年MM月DD日 */
const signDate = computed(() => {
  const d = new Date()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}年${mm}月${dd}日`
})

const onConfirm = () => {
  if (!agreed.value || signing.value) return
  signing.value = true
  emit('confirm', () => { signing.value = false })
}
</script>

<style scoped>
.contract-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.55);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.contract-dialog {
  width: 640rpx;
  max-height: 82vh;
  background: #fff;
  border-radius: 20rpx;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.dialog-title {
  padding: 32rpx;
  text-align: center;
  font-size: 32rpx;
  font-weight: bold;
  border-bottom: 1rpx solid #eee;
}
.contract-body {
  flex: 1;
  padding: 24rpx 32rpx;
  max-height: 52vh;
}

.text-title {
  display: block;
  font-size: 26rpx;
  font-weight: bold;
  color: #333;
  margin: 20rpx 0 8rpx;
}
.text-p {
  display: block;
  font-size: 24rpx;
  color: #666;
  line-height: 1.7;
  margin-bottom: 12rpx;
}
.sign-block {
  margin-top: 24rpx;
  padding-top: 16rpx;
  border-top: 1rpx dashed #e5e5e5;
}
.text-note {
  display: block;
  margin-top: 16rpx;
  font-size: 22rpx;
  color: #999;
  line-height: 1.6;
}

.agree-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx 32rpx;
  border-top: 1rpx solid #eee;
}
.checkbox {
  width: 36rpx;
  height: 36rpx;
  border: 2rpx solid #ccc;
  border-radius: 6rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.checkbox.checked {
  background: #d4a24c;
  border-color: #d4a24c;
}
.check-icon { color: #fff; font-size: 24rpx; }
.agree-text { font-size: 24rpx; color: #666; }

.dialog-actions {
  display: flex;
  border-top: 1rpx solid #eee;
}
.btn {
  flex: 1;
  padding: 28rpx;
  text-align: center;
  font-size: 28rpx;
}
.btn.cancel { color: #999; border-right: 1rpx solid #eee; }
.btn.confirm { color: #d4a24c; font-weight: bold; }
.btn.confirm.disabled { color: #ccc; }
</style>
