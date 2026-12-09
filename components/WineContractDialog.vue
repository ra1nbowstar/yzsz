<template>
  <view class="contract-mask" v-if="visible" @tap.stop>
    <view class="contract-dialog">
      <view class="dialog-title">白酒购销合同</view>

      <scroll-view class="contract-body" scroll-y>
        <view class="contract-info">
          <view class="info-line">
            <text class="info-key">合同编码</text>
            <text class="info-val">{{ contractNo }}</text>
          </view>
          <view class="info-line">
            <text class="info-key">标的</text>
            <text class="info-val">100 斤坛装白酒</text>
          </view>
          <view class="info-line">
            <text class="info-key">金额</text>
            <text class="info-val">¥{{ priceYuan }}</text>
          </view>
        </view>

        <view class="contract-text">
          <text class="text-title">一、标的物</text>
          <text class="text-p">甲方（卖方）将其合法持有的、合同编码为 {{ contractNo }} 的 100 斤坛装白酒转让给乙方（买方）。</text>

          <text class="text-title">二、价款与支付</text>
          <text class="text-p">本合同标的物总价款为人民币 {{ priceYuan }} 元整，乙方通过平台收款码完成支付。</text>

          <text class="text-title">三、权属转移</text>
          <text class="text-p">乙方支付成功后，标的物所有权及对应合同编码自动转移至乙方名下。</text>

          <text class="text-title">四、提货与藏酒</text>
          <text class="text-p">乙方支付后可以选择立即提货（合同编码作废）或藏酒（进入藏酒明细表，可排队转售）。</text>

          <text class="text-title">五、风险提示</text>
          <text class="text-p">白酒交易存在市场风险，平台仅提供撮合服务，不对价格波动承担责任。</text>
        </view>
      </scroll-view>

      <view class="agree-row" @tap="agreed = !agreed">
        <view class="checkbox" :class="{ checked: agreed }">
          <text v-if="agreed" class="check-icon">✓</text>
        </view>
        <text class="agree-text">我已阅读并同意以上合同条款</text>
      </view>

      <view class="dialog-actions">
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
  priceFen: { type: Number, default: 300000 }
})
const emit = defineEmits(['confirm', 'cancel'])

const agreed = ref(false)
const signing = ref(false)

const priceYuan = computed(() => (Number(props.priceFen || 0) / 100).toFixed(2))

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
.contract-info {
  background: #fff8e6;
  border-radius: 12rpx;
  padding: 20rpx;
  margin-bottom: 24rpx;
}
.info-line {
  display: flex;
  justify-content: space-between;
  padding: 8rpx 0;
}
.info-key { font-size: 26rpx; color: #8a6d1f; }
.info-val { font-size: 26rpx; color: #333; font-weight: 500; }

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