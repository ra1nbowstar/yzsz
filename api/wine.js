/**
 * 藏酒（白酒坛）相关接口
 *
 * 约定（与后端 redspiderAI/DS 的 api/v1/wine.py 对齐）：
 * - 金额一律整数分（wine_price_fen 固定 300000），前端不传价。
 * - 数量字段为十进制字符串（如 "3000.0000"）。
 * - 需要幂等键的写接口必须带 Idempotency-Key 请求头，格式 8-96 位字母数字/冒号/下划线/连字符。
 * - 挂牌链路（/wine/listings、/wine/orders）与线下收款码链路（/offline/*）并行，
 *   前端当前买酒走收款码链路；挂牌链路接口已备好，按需接入。
 */
import request from '@/utils/request.js'

/** 生成幂等键（8-96 位，仅字母数字与 -_） */
const genIdempotencyKey = (prefix = 'wine') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

// ==================== 酒坛 ====================

/**
 * 藏酒排队列表（二次售卖排队序列，FIFO）
 * @param {Object} params { keyword, contract_no, phone, nickname, page, page_size }
 */
export const getWineQueue = (params = {}) => request.get('/api/v1/wine/queue', params)

/**
 * 按商品查在售酒坛（商品详情页用，支持免登录）
 * @param {Number} productId
 * @param {Object} [params] 可覆盖 status / page / page_size
 *   status 传 listed 只要在售；不传则返回该商品下全部酒坛
 */
export const getWineJarsByProduct = (productId, params = {}) =>
  request.get('/api/v1/wine/jars', {
    product_id: productId,
    status: 'listed',
    page: 1,
    page_size: 50,
    ...params
  })

/**
 * 我的酒坛（登录后返回本人名下酒坛）
 * 与 getWineJarsByProduct 同路径，区别是不传 product_id。
 * @param {Object} [params] { status, keyword, contract_no, page, page_size }
 *   返回项含 post_pay_choice / queue_position / listing_id / counts_toward_limit
 */
export const getMyWineJars = (params = {}) => request.get('/api/v1/wine/jars', params)

/**
 * 查单坛详情（扫码落地页用，支持免登录）
 * @param {String} contractNo
 */
export const getWineJarDetail = (contractNo) =>
  request.get(`/api/v1/wine/jars/${encodeURIComponent(contractNo)}`)

/**
 * 酒坛权属记录（溯源）
 * @param {String} contractNo
 * @param {Object} [params] { page, page_size }
 */
export const getWineJarEvents = (contractNo, params = {}) =>
  request.get(`/api/v1/wine/jars/${encodeURIComponent(contractNo)}/events`, params)

/**
 * 生成酒坛专属小程序码（scene=c=<contract_no>）
 * 仅当前持有人（须有收款资格）或平台管理员可调。
 * @param {String} contractNo
 */
export const generateJarQrcode = (contractNo) =>
  request.post(`/api/v1/wine/jars/${encodeURIComponent(contractNo)}/qrcode`, {})

// ==================== 合同与支付后二选一 ====================

/**
 * 签署白酒电子合同（勾选确认）
 * @param {String} contractNo
 * @param {String} [idempotencyKey] 不传则自动生成
 */
export const signWineContract = (contractNo, idempotencyKey) =>
  request.post('/api/v1/wine/contracts/sign',
    { contract_no: contractNo, sign_type: 'checkbox', agreed_terms: true },
    { header: { 'Idempotency-Key': idempotencyKey || genIdempotencyKey('wcs') } }
  )

/**
 * 白酒支付后二选一：pickup=提货（编码作废） / cellar=藏酒
 * 对已 cellared 的酒坛可重复调用（幂等）。
 * @param {String} contractNo
 * @param {'pickup'|'cellar'} choice
 * @param {Object} [buyerInfo] { buyer_name, buyer_phone } 不传默认取当前账号
 */
export const chooseWinePostPayAction = (contractNo, choice, buyerInfo = {}) =>
  request.post(`/api/v1/wine/jars/${encodeURIComponent(contractNo)}/choice`, {
    choice,
    ...(buyerInfo.buyer_name ? { buyer_name: buyerInfo.buyer_name } : {}),
    ...(buyerInfo.buyer_phone ? { buyer_phone: buyerInfo.buyer_phone } : {})
  })

// ==================== 藏酒明细 ====================

/**
 * 藏酒明细表
 * @param {Object} [params]
 * @param {'buyer'|'seller'|'all'} [params.role] 角色筛选
 * @param {'mine'|'queue'} [params.scope] mine=本人相关（管理员为全量），queue=公开排队池
 * @param {String} [params.status] cellared / queued / sold / picked_up_voided
 * @param {String} [params.keyword] 综合检索：合同编号 / 手机号 / 昵称
 * @param {String} [params.contract_no]
 * @param {String} [params.phone]
 * @param {String} [params.nickname]
 * @param {Number} [params.page]
 * @param {Number} [params.page_size] 上限 50
 */
export const getWineCellarRecords = (params = {}) =>
  request.get('/api/v1/wine/cellar-records', { scope: 'mine', ...params })

// ==================== 挂售（挂牌链路） ====================

/**
 * 在售酒坛列表（含一手上架与二次售卖排队挂牌）
 * @param {Object} [params] { seller_id, keyword, contract_no, phone, nickname, page, page_size }
 */
export const getWineListings = (params = {}) => request.get('/api/v1/wine/listings', params)

/**
 * 在售酒坛详情
 * @param {Number|String} listingId
 */
export const getWineListingDetail = (listingId) =>
  request.get(`/api/v1/wine/listings/${encodeURIComponent(listingId)}`)

/**
 * 挂售本人名下酒坛
 * 价格固定 300000 分，不接受客户端传价。
 * 一手初始酒坛需六星店长或商家；二次转售酒坛不限等级；已在售时幂等返回。
 * @param {String} contractNo
 */
export const createWineListing = (contractNo) =>
  request.post('/api/v1/wine/listings', { contract_no: contractNo })

/**
 * 下架酒坛（仅挂牌人可下架仍在售的酒坛）
 * @param {Number|String} listingId
 */
export const withdrawWineListing = (listingId) =>
  request.post(`/api/v1/wine/listings/${encodeURIComponent(listingId)}/withdraw`, {})

// ==================== 咯哒券兑酒 ====================

/**
 * 咯哒券兑酒报价（不扣券、不锁库存）
 * @param {Object} payload { listing_id, jars }  jars 固定 1
 */
export const quoteWineRedemption = (payload) =>
  request.post('/api/v1/wine/redemption-quotes', payload)

/**
 * 咯哒券兑换酒坛（扣券并转移权属）
 * 必须带 Idempotency-Key。
 * @param {Object} payload { listing_id, quote_id, jars }
 * @param {String} [idempotencyKey]
 */
export const redeemWineWithGoda = (payload, idempotencyKey) =>
  request.post('/api/v1/wine/redemptions', payload, {
    header: { 'Idempotency-Key': idempotencyKey || genIdempotencyKey('wr') }
  })

// ==================== 现金下单与退款（挂牌链路） ====================

/**
 * 白酒现金下单（锁坛 + 微信预下单，支付成功前不转权属）
 * 必须带 Idempotency-Key。
 * @param {Number|String} listingId
 * @param {String} [idempotencyKey]
 */
export const createWineCashOrder = (listingId, idempotencyKey) =>
  request.post('/api/v1/wine/orders', { listing_id: listingId }, {
    header: { 'Idempotency-Key': idempotencyKey || genIdempotencyKey('wo') }
  })

/**
 * 白酒现金订单详情（买家与挂牌店长可查；支付参数只返回给未过期的买家）
 * @param {String} orderNo WN 开头
 */
export const getWineCashOrder = (orderNo) =>
  request.get(`/api/v1/wine/orders/${encodeURIComponent(orderNo)}`)

/**
 * 白酒现金整单退款（只退仍由买家持有、未挂售、未交付的整坛，不支持部分金额）
 * @param {String} orderNo
 * @param {String} [reason] 最多 200 字
 */
export const refundWineCashOrder = (orderNo, reason = '') =>
  request.post(`/api/v1/wine/orders/${encodeURIComponent(orderNo)}/refunds`, { reason })

// ==================== 店长 ====================

/**
 * 店长资格与升星进度
 * 返回 member_level / is_six_star / can_list_wine / held_undelivered_jars /
 * jar_limit(6) / jars_remaining / upgrade_amount_fen / next_star_gap_fen / wine_star /
 * qr_available / bank_transfer_enabled(固定 false)
 */
export const getWineDirector = () => request.get('/api/v1/wine/director')

/**
 * 店长收款码（scene=d<seller_id>，买家用它筛选该店长的在售酒坛；不是付款凭证）
 */
export const getWineDirectorQrcode = () => request.get('/api/v1/wine/director/qrcode')

/**
 * 店长应付款台账（只返回本人）
 * 注意 bank_paid 固定 false，未打银行卡时不要展示成「已到账」。
 * @param {Object} [params] { page, page_size }
 */
export const getWinePayouts = (params = {}) => request.get('/api/v1/wine/payouts', params)
