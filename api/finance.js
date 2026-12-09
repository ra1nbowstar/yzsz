/**
 * 财务接口
 */
import request from '@/utils/request.js'

/**
 * 本人各账户余额
 * @returns {Promise} { success, data: { merchant_balance, promotion_balance, withdrawable_balance, withdraw_service_fee_rate } }
 */
export const getFinanceBalance = () => request.get('/api/finance/balance')