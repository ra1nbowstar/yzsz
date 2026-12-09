import request from '@/utils/request.js'
import config from '@/utils/config.js'

// 未启用的旧占位导出（components/Withdraw.vue、components/WxSubMerchant.vue 仍引用，保留避免构建报错）
export const WITHDRAW_UNAVAILABLE = '提现暂不可用：需接入本人账户余额、资金预留及银行打款服务'
const unavailable = async () => { throw Object.assign(new Error(WITHDRAW_UNAVAILABLE), { code: 'WITHDRAW_UNAVAILABLE' }) }
export const verifyPayPassword = unavailable
export const createWithdrawRequest = unavailable
export const getWithdrawById = unavailable
export const listWithdrawals = unavailable
export const retryWithdraw = unavailable

const makeKey = () => `wd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

/** 上传发票，返回 invoice_file_id */
export const uploadWithdrawalInvoice = (filePath) => {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `${config.baseURL}/api/withdrawals/invoices/upload`,
      filePath,
      name: 'file',
      header: { Authorization: `Bearer ${uni.getStorageSync('token')}` },
      success: (res) => {
        try {
          const d = JSON.parse(res.data)
          if (d.success) resolve(d.data)
          else reject(new Error(d.detail || '上传失败'))
        } catch (e) {
          reject(e)
        }
      },
      fail: reject
    })
  })
}

/**
 * 提交本人提现申请（固定商家提现）
 * @param {Object} body { amount, idempotencyKey, invoice_no, invoice_amount, invoice_file_id, payee_* }
 */
export const applyWithdrawal = (body) => {
  const { idempotencyKey, ...payload } = body || {}
  return request.post('/api/withdrawals/apply', {
    withdrawal_type: 'merchant',
    ...payload
  }, { header: { 'Idempotency-Key': idempotencyKey || makeKey() } })
}

/** 本人提现记录 */
export const listMyWithdrawals = (params) =>
  request.get('/api/withdrawals/me', { ...params })

export default {
  WITHDRAW_UNAVAILABLE,
  verifyPayPassword,
  createWithdrawRequest,
  getWithdrawById,
  listWithdrawals,
  retryWithdraw,
  uploadWithdrawalInvoice,
  applyWithdrawal,
  listMyWithdrawals
}
