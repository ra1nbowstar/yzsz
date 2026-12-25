// Unknown outcomes retain one immutable operation identity across reloads.
const inFlight = new Map()
const validationRejectRoutes = {
  'order-create': '/order/create',
  'coupon-issue': '/api/coupons/issue',
  'coupon-batch': '/api/coupons/distribute-batch',
  'coupon-exchange': '/api/coupons/exchange',
  'egg-exchange': '/api/v1/rights/egg-exchanges',
  'egg-to-goda': '/api/v1/rights/egg-to-goda-coupons',
  'rain-to-coupon': '/api/coupons/convert-own'
}
const attemptStorageKey = (operation) => {
  const user = uni.getStorageSync('userInfo') || {}
  const actor = user.user_id ?? user.id ?? user.userId ?? uni.getStorageSync('userId') ?? ''
  return `commerce-attempt:${actor}:${operation}`
}
const clone = value => JSON.parse(JSON.stringify(value))
export const getCommerceAttempt = (operation) => {
  const stored = uni.getStorageSync(attemptStorageKey(operation))
  return stored ? clone(stored) : null
}
// 仅在用户明确确认「放弃上一次未确认请求」后调用，用于解除改输入后被 ATTEMPT_UNRESOLVED 永久卡住的状态。
export const discardCommerceAttempt = (operation) => {
  uni.removeStorageSync(attemptStorageKey(operation))
}
export const postCommerceAttempt = async (request, operation, url, body, explicitKey, confirmsSuccess) => {
  const storageKey = attemptStorageKey(operation)
  let record = getCommerceAttempt(operation)
  if (record && (record.url !== url || JSON.stringify(record.body) !== JSON.stringify(body) || (explicitKey && explicitKey !== record.key))) {
    throw Object.assign(new Error('上次操作结果尚未确认，请先按原请求重试'), { code: 'ATTEMPT_UNRESOLVED' })
  }
  if (inFlight.has(storageKey)) return inFlight.get(storageKey)
  if (!record) {
    record = { key: explicitKey || `${operation}-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`, url, body: clone(body) }
    uni.setStorageSync(storageKey, clone(record))
  }
  const outgoingBody = clone(record.body)
  // 订单创建同时写入 body。请求头被小程序或代理丢掉时，服务端仍能从 idempotency_key 识别同一次购买。
  if (operation === 'order-create' && outgoingBody && typeof outgoingBody === 'object' && !Array.isArray(outgoingBody)) {
    delete outgoingBody.idempotencyKey
    outgoingBody.idempotency_key = record.key
  }
  const attempt = request.post(record.url, outgoingBody, { header: { 'Idempotency-Key': record.key } }).then(result => {
    if (confirmsSuccess && !confirmsSuccess(result)) {
      throw Object.assign(new Error('操作结果尚未确认，请使用原请求重试'), { code: 'ATTEMPT_UNCONFIRMED' })
    }
    const acceptedCode = result?.code == null || [0, 200, 'OK'].includes(result.code)
    if (result?.success !== false && result?.ok !== false && acceptedCode) uni.removeStorageSync(storageKey)
    return result
  }).catch(error => {
    // These mutations reject validation before commit or roll back their transaction.
    const validationRejected = error?.statusCode === 422 && validationRejectRoutes[operation] === record.url.split('?')[0]
    // 409 在这两个接口上都是不可重放的状态冲突（咯哒值变了 / 底池并发冲突），
    // 必须清键让用户带新状态重试，否则重放旧请求会永远失败。
    const clearableConflict = (operation === 'egg-exchange' || operation === 'egg-to-goda')
      && error?.statusCode === 409
    // 雨点转券的校验失败是 400（FinanceException），不是 422
    const rainRejected = operation === 'rain-to-coupon' && error?.statusCode === 400
    // 400/401/403 都是「服务端明确拒绝、未落库」：业务校验失败（FinanceException）、
    // 未登录/无权限。必须清键，否则一次失败就把该操作永久锁死。
    // 注意排除网络错误（statusCode 0 / undefined）和 5xx——那些结果未知，要保留键等重试。
    const clientRejected = [400, 401, 403].includes(Number(error?.statusCode))
    if (validationRejected || clearableConflict || rainRejected || clientRejected) {
      uni.removeStorageSync(storageKey)
    }
    throw error
  }).finally(() => inFlight.delete(storageKey))
  inFlight.set(storageKey, attempt)
  return attempt
}
