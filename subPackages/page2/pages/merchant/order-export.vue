<template>
  <view class="export-page">
    <view class="page-title">按时间范围导出订单</view>
    <view class="form-card">
      <view class="form-item">
        <text class="form-label">开始时间</text>
        <picker mode="date" :value="startDate" @change="onStartDateChange">
          <view class="form-picker">{{ startDate }}</view>
        </picker>
        <picker mode="time" :value="startTime" @change="onStartTimeChange">
          <view class="form-picker time">{{ startTime }}</view>
        </picker>
      </view>
      <view class="form-item">
        <text class="form-label">结束时间</text>
        <picker mode="date" :value="endDate" @change="onEndDateChange">
          <view class="form-picker">{{ endDate }}</view>
        </picker>
        <picker mode="time" :value="endTime" @change="onEndTimeChange">
          <view class="form-picker time">{{ endTime }}</view>
        </picker>
      </view>
      <view class="form-item">
        <text class="form-label">订单状态</text>
        <picker mode="selector" :range="statusOptions" range-key="label" :value="statusIndex" @change="onStatusChange">
          <view class="form-picker">{{ statusOptions[statusIndex].label }}</view>
        </picker>
      </view>
    </view>
    <view class="tip-text">不选状态则导出该时间范围内所有状态的订单</view>
    <view class="tip-text">时间范围最多 {{ MAX_RANGE_DAYS }} 天；单次最多导出 {{ EXPORT_LIMIT }} 条，超出时只包含最新的 {{ EXPORT_LIMIT }} 条</view>
    <button class="export-btn" @tap="doExport" :loading="exporting">导出订单</button>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { exportOrdersByTime } from '@/api/order.js'

const startDate = ref('')
const startTime = ref('00:00')
const endDate = ref('')
const endTime = ref('23:59')
// 默认选中「待发货」
const statusIndex = ref(2)
const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'completed', label: '已完成' },
  { value: 'pending_ship', label: '待发货' },
  { value: 'pending_recv', label: '待收货' },
  { value: 'pending_pay', label: '待付款' },
  { value: 'cancelled', label: '已取消' },
  { value: 'refunding', label: '退款中' },
  { value: 'refunded', label: '已退款' }
]
const exporting = ref(false)

// 后端 POST /order/export/by-time 约束：时间跨度 > 31 天返回 422
const MAX_RANGE_DAYS = 31
// 后端 SQL 固定 LIMIT 500，超出会静默截断，前端只能提示无法感知
const EXPORT_LIMIT = 500
// 导出文件写在 USER_DATA_PATH，保留最近 24 小时，避免长期堆积占满小程序本地存储
const EXPORT_FILE_PREFIX = 'orders_export_'
const EXPORT_FILE_KEEP_MS = 24 * 60 * 60 * 1000
// 清理历史文件的最长等待，兜底防止 fs 回调异常导致导出永久挂起
const CLEANUP_TIMEOUT_MS = 3000

const formatDate = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// 结束时间补 :59，避免 picker 只能到分钟导致漏掉最后一分钟内的订单
const formatDateTimeForApi = (dateStr, timeStr, isEnd = false) => {
  return `${dateStr} ${timeStr}:${isEnd ? '59' : '00'}`
}

const parseDateTime = (dateStr, timeStr, seconds) => {
  const [y, m, d] = String(dateStr).split('-').map(Number)
  const [hh, mm] = String(timeStr).split(':').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, seconds)
}

// 清理超过保留期的历史导出文件；任何失败都静默，不阻塞本次导出
const cleanupOldExports = (fs, dirPath) => {
  return new Promise((resolve) => {
    let settled = false
    let timer = null
    const finish = () => {
      if (settled) return
      settled = true
      if (timer) { clearTimeout(timer); timer = null }
      resolve()
    }
    // 兜底：微信 fs 回调理论上必触发，但异常时不能让导出流程永久挂起（按钮会一直 loading 且防重点会锁死页面）
    timer = setTimeout(finish, CLEANUP_TIMEOUT_MS)
    try {
      fs.readdir({
        dirPath,
        success: (res) => {
          const files = ((res && res.files) || []).filter(
            (name) => typeof name === 'string' && name.startsWith(EXPORT_FILE_PREFIX) && name.endsWith('.xlsx')
          )
          if (!files.length) { finish(); return }
          let pending = files.length
          const tick = () => { pending -= 1; if (pending <= 0) finish() }
          const now = Date.now()
          files.forEach((name) => {
            const filePath = `${dirPath}/${name}`
            fs.stat({
              path: filePath,
              success: (stat) => {
                let mtime = stat && (stat.lastModifiedTime || stat.mtime || 0)
                if (mtime && mtime < 1e12) mtime *= 1000 // 微信返回秒级时间戳
                if (mtime && now - mtime > EXPORT_FILE_KEEP_MS) {
                  fs.unlink({ filePath, success: tick, fail: tick })
                } else {
                  tick()
                }
              },
              fail: tick
            })
          })
        },
        fail: finish
      })
    } catch (e) {
      finish()
    }
  })
}

const initDates = () => {
  const today = new Date()
  startDate.value = formatDate(today)
  endDate.value = formatDate(today)
}

const onStartDateChange = (e) => { startDate.value = e.detail.value }
const onStartTimeChange = (e) => { startTime.value = e.detail.value }
const onEndDateChange = (e) => { endDate.value = e.detail.value }
const onEndTimeChange = (e) => { endTime.value = e.detail.value }
const onStatusChange = (e) => { statusIndex.value = Number(e.detail.value) }

const doExport = async () => {
  // 防重复点击：按钮 loading 只改样式，连点仍会重复发请求并重复写文件
  if (exporting.value) return

  const start_time = formatDateTimeForApi(startDate.value, startTime.value, false)
  const end_time = formatDateTimeForApi(endDate.value, endTime.value, true)
  if (start_time > end_time) {
    uni.showToast({ title: '开始时间不能晚于结束时间', icon: 'none' })
    return
  }

  // 与后端 422 口径对齐：跨度超过 31 天直接拦在前端，避免白跑一次请求
  const startAt = parseDateTime(startDate.value, startTime.value, 0)
  const endAt = parseDateTime(endDate.value, endTime.value, 59)
  const rangeDays = Math.floor((endAt.getTime() - startAt.getTime()) / (24 * 60 * 60 * 1000))
  if (rangeDays > MAX_RANGE_DAYS) {
    uni.showToast({ title: `时间范围不能超过${MAX_RANGE_DAYS}天`, icon: 'none' })
    return
  }

  const status = statusOptions[statusIndex.value].value || undefined
  exporting.value = true
  try {
    const exportRes = await exportOrdersByTime({ start_time, end_time, status })
    if (!exportRes || !exportRes.data) {
      uni.showToast({ title: '未获取到文件', icon: 'none' })
      return
    }
    const fs = uni.getFileSystemManager && uni.getFileSystemManager()
    const userDataPath = (typeof wx !== 'undefined' && wx.env && wx.env.USER_DATA_PATH) ? wx.env.USER_DATA_PATH : ''
    if (!fs || !userDataPath) {
      uni.showToast({ title: '当前环境暂不支持打开文件', icon: 'none' })
      return
    }
    // 先清掉过期历史文件，再写本次文件
    await cleanupOldExports(fs, userDataPath)
    const filePath = `${userDataPath}/${EXPORT_FILE_PREFIX}${Date.now()}.xlsx`
    await new Promise((resolve, reject) => {
      fs.writeFile({ filePath, data: exportRes.data, success: resolve, fail: reject })
    })
    uni.openDocument({
      filePath,
      fileType: 'xlsx',
      showMenu: true,
      success: () => {
        uni.showToast({ title: '已打开，可转发或保存到手机', icon: 'none' })
      },
      fail: (err) => {
        console.error('[下载订单] openDocument 失败:', err)
        uni.showToast({ title: '打开失败', icon: 'none' })
      }
    })
  } catch (err) {
    console.error('[下载订单] 导出失败:', err)
    uni.showModal({
      title: '导出失败',
      content: (err && (err.message || err.detail)) || '网络异常，请稍后重试',
      showCancel: false,
      confirmText: '知道了'
    })
  } finally {
    exporting.value = false
  }
}

onMounted(() => {
  initDates()
})
</script>

<style scoped>
.export-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 30rpx;
}
.page-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 30rpx;
}
.form-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
}
.form-item {
  margin-bottom: 28rpx;
}
.form-item:last-child {
  margin-bottom: 0;
}
.form-label {
  display: block;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 12rpx;
}
.form-picker {
  min-height: 80rpx;
  padding: 20rpx;
  background: #f8f8f8;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
}
.form-picker.time {
  margin-top: 12rpx;
}
.tip-text {
  font-size: 24rpx;
  color: #999;
  margin-bottom: 40rpx;
}
.export-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  background: #1989fa;
  color: #fff;
  font-size: 32rpx;
  border-radius: 16rpx;
  border: none;
}
.export-btn[loading] {
  opacity: 0.8;
}
</style>
