<template>
  <view class="cert-container">
    <!-- step 0：选择商家类型 -->
    <view v-if="step === 0" class="role-select-page">
      <view class="role-card" @tap="chooseRole('natural_person')">
        <text class="role-title">自然人</text>
        <text class="role-desc">身份证 + 银行卡 + 微信钱包</text>
        <text class="role-tip">不限星级，个人即可开通</text>
      </view>

      <view class="role-card" @tap="chooseRole('enterprise_merchant')">
        <text class="role-title">企业商家</text>
        <text class="role-desc">营业执照 + 法人身份证 + 对公账户</text>
        <text class="role-tip">需门头照和货品展示图</text>
      </view>
    </view>

    <form v-if="step === 1" class="cert-form">
      <!-- 个人认证 -->
      <view v-if="!isEnterprise" class="form-section personal">
        <view class="form-card">
          <view class="form-item">
            <text class="form-label">姓名</text>
            <input class="form-input" v-model="form.name" placeholder="请输入真实姓名" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">身份证号</text>
            <input class="form-input" v-model="form.id" placeholder="请输入18位身份证号" placeholder-class="placeholder" type="idcard" />
          </view>
          <view class="form-item">
            <text class="form-label">身份证有效期起</text>
            <picker mode="multiSelector" :range="periodBeginRange" :value="periodBeginValue" @change="onPeriodBeginChange">
              <view class="form-input picker-input" :class="{ placeholder: !form.id_card_period_begin }">{{ form.id_card_period_begin || '请选择年月日' }}</view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">身份证有效期止</text>
            <picker mode="multiSelector" :range="periodEndRange" :value="periodEndValue" @change="onPeriodEndChange">
              <view class="form-input picker-input" :class="{ placeholder: !form.id_card_period_end }">{{ form.id_card_period_end || '请选择年月日' }}</view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">联系手机（超级管理员）</text>
            <input
              class="form-input"
              v-model="form.mobile_phone"
              placeholder="11位手机号"
              placeholder-class="placeholder"
              type="number"
              maxlength="11"
              @input="onMobilePhoneInput"
            />
          </view>
          <view class="form-item">
            <text class="form-label">联系邮箱（超级管理员）</text>
            <input class="form-input" v-model="form.contact_email" placeholder="用于接收开户邮件" placeholder-class="placeholder" type="text" />
          </view>
          <view class="form-item">
            <text class="form-label">商户简称</text>
            <input class="form-input" v-model="form.merchant_shortname" placeholder="1-64字，支付页展示用" placeholder-class="placeholder" />
          </view>
        </view>
        <view class="upload-card id-card-upload">
          <text class="upload-title">身份证照片</text>
          <text class="upload-hint">上传身份证人像面、国徽面各一张，支持预览、删除</text>
          <view class="upload-requirement"><text class="upload-requirement-text">照片需<text class="upload-requirement-red">清晰、完整</text>，且在有效期内</text></view>
          <view class="upload-row id-card-row">
            <view class="upload-col">
              <text class="upload-col-label">人像面</text>
              <view class="upload-list">
                <view v-for="(img, idx) in form.idFrontList" :key="'f' + idx" class="upload-box has-img">
                  <image class="upload-img" :src="img" mode="aspectFit" @tap="previewImage(form.idFrontList, idx)" />
                  <view class="upload-remove" @tap.stop="removeImage(form.idFrontList, idx)">
                    <text class="iconfont icon-shanchu"></text>
                  </view>
                </view>
                <view v-if="!form.idFrontList.length" class="upload-box add" @tap="uploadImg('idFrontList')">
                  <text class="iconfont icon-xiangji upload-icon"></text>
                  <text class="upload-add-text">上传</text>
                </view>
                <view v-else class="upload-box add replace" @tap="uploadImg('idFrontList')">
                  <text class="upload-add-text">替换</text>
                </view>
              </view>
            </view>
            <view class="upload-col">
              <text class="upload-col-label">国徽面</text>
              <view class="upload-list">
                <view v-for="(img, idx) in form.idBackList" :key="'b' + idx" class="upload-box has-img">
                  <image class="upload-img" :src="img" mode="aspectFit" @tap="previewImage(form.idBackList, idx)" />
                  <view class="upload-remove" @tap.stop="removeImage(form.idBackList, idx)">
                    <text class="iconfont icon-shanchu"></text>
                  </view>
                </view>
                <view v-if="!form.idBackList.length" class="upload-box add" @tap="uploadImg('idBackList')">
                  <text class="iconfont icon-xiangji upload-icon"></text>
                  <text class="upload-add-text">上传</text>
                </view>
                <view v-else class="upload-box add replace" @tap="uploadImg('idBackList')">
                  <text class="upload-add-text">替换</text>
                </view>
              </view>
            </view>
          </view>
        </view>
        <view class="form-card">
          <view class="section-label">本人银行卡</view>
          <view class="form-item">
            <text class="form-label">开户银行</text>
            <picker mode="selector" :range="BANK_SHORT_NAMES" :value="bankShortIndex" @change="onBankShortChange">
              <view class="form-input picker-input" :class="{ placeholder: !form.bank_name }">{{ form.bank_name || '请选择开户银行（微信官方简称）' }}</view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">开户支行全称</text>
            <input class="form-input" v-model="form.bank_branch" placeholder="含支行全称，如：中国农业银行股份有限公司XX支行" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">银行卡号</text>
            <input class="form-input" v-model="form.bank_account" placeholder="请输入本人银行卡号（纯数字）" placeholder-class="placeholder" type="number" />
          </view>
          <view class="form-item">
            <text class="form-label">开户地区码</text>
            <input class="form-input" v-model="form.bank_address_code" placeholder="6位省市地区码，如：421003" placeholder-class="placeholder" type="number" maxlength="6" />
          </view>
        </view>
        <view class="upload-card">
          <text class="upload-title">银行卡照片 <text class="required">*</text></text>
          <text class="upload-hint">上传本人储蓄卡正面照片</text>
          <view class="upload-row">
            <view class="upload-box has-img" v-if="form.bankCard">
              <image class="upload-img" :src="form.bankCard" mode="aspectFit" @tap="previewImage([form.bankCard])" />
              <view class="upload-remove" @tap.stop="form.bankCard = ''">
                <text class="iconfont icon-shanchu"></text>
              </view>
            </view>
            <view class="upload-box" v-else @tap="pickImage('bank_card')">
              <text class="upload-plus">+</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 企业认证 -->
      <view v-else class="form-section enterprise">
        <view class="form-card">
          <view class="section-label">企业信息</view>
          <view class="form-item">
            <text class="form-label">企业名称</text>
            <input class="form-input" v-model="form.company_name" placeholder="请输入企业全称" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">统一社会信用代码</text>
            <input class="form-input" v-model="form.credit_code" placeholder="18位统一社会信用代码" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">注册地址</text>
            <input class="form-input" v-model="form.register_address" placeholder="请输入注册地址" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">经营类目</text>
            <input class="form-input" v-model="form.business_category" placeholder="如：零售、餐饮等" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">商户简称</text>
            <input class="form-input" v-model="form.merchant_shortname" placeholder="1-64字，支付页展示用" placeholder-class="placeholder" />
          </view>
        </view>
        <view class="upload-card">
          <text class="upload-title">证照材料</text>
          <text class="upload-hint">上传营业执照、法人身份证人像面/国徽面各一张（法人身份证必填）</text>
          <view class="upload-requirement"><text class="upload-requirement-text">证照需<text class="upload-requirement-red">清晰、完整</text></text></view>
          <view class="upload-grid">
            <view class="upload-col">
              <text class="upload-col-label">营业执照</text>
              <view class="upload-list">
                <view v-for="(img, idx) in form.licenseList" :key="'l' + idx" class="upload-box has-img">
                  <image class="upload-img" :src="img" mode="aspectFit" @tap="previewImage(form.licenseList, idx)" />
                  <view class="upload-remove" @tap.stop="removeImage(form.licenseList, idx)">
                    <text class="iconfont icon-shanchu"></text>
                  </view>
                </view>
                <view v-if="!form.licenseList.length" class="upload-box add" @tap="uploadImg('licenseList')">
                  <text class="iconfont icon-xiangji upload-icon"></text>
                  <text class="upload-add-text">上传</text>
                </view>
                <view v-else class="upload-box add replace" @tap="uploadImg('licenseList')">
                  <text class="upload-add-text">替换</text>
                </view>
              </view>
            </view>
            <view class="upload-col">
              <text class="upload-col-label">法人人像面</text>
              <view class="upload-list">
                <view v-for="(img, idx) in form.legalFrontList" :key="'lf' + idx" class="upload-box has-img">
                  <image class="upload-img" :src="img" mode="aspectFit" @tap="previewImage(form.legalFrontList, idx)" />
                  <view class="upload-remove" @tap.stop="removeImage(form.legalFrontList, idx)">
                    <text class="iconfont icon-shanchu"></text>
                  </view>
                </view>
                <view v-if="!form.legalFrontList.length" class="upload-box add" @tap="uploadImg('legalFrontList')">
                  <text class="iconfont icon-xiangji upload-icon"></text>
                  <text class="upload-add-text">上传</text>
                </view>
                <view v-else class="upload-box add replace" @tap="uploadImg('legalFrontList')">
                  <text class="upload-add-text">替换</text>
                </view>
              </view>
            </view>
            <view class="upload-col">
              <text class="upload-col-label">法人国徽面</text>
              <view class="upload-list">
                <view v-for="(img, idx) in form.legalBackList" :key="'lb' + idx" class="upload-box has-img">
                  <image class="upload-img" :src="img" mode="aspectFit" @tap="previewImage(form.legalBackList, idx)" />
                  <view class="upload-remove" @tap.stop="removeImage(form.legalBackList, idx)">
                    <text class="iconfont icon-shanchu"></text>
                  </view>
                </view>
                <view v-if="!form.legalBackList.length" class="upload-box add" @tap="uploadImg('legalBackList')">
                  <text class="iconfont icon-xiangji upload-icon"></text>
                  <text class="upload-add-text">上传</text>
                </view>
                <view v-else class="upload-box add replace" @tap="uploadImg('legalBackList')">
                  <text class="upload-add-text">替换</text>
                </view>
              </view>
            </view>
          </view>
        </view>
        <view class="form-card">
          <view class="section-label">店铺材料</view>
          <!-- 门头照 -->
          <view class="upload-card">
            <text class="upload-title">门头照 <text class="required">*</text></text>
            <text class="upload-hint">拍店铺门头，能看清店名</text>
            <view class="upload-row">
              <view class="upload-box has-img" v-if="form.storeEntrance">
                <image class="upload-img" :src="form.storeEntrance" mode="aspectFit" @tap="previewImage([form.storeEntrance])" />
                <view class="upload-remove" @tap.stop="form.storeEntrance = ''">
                  <text class="iconfont icon-shanchu"></text>
                </view>
              </view>
              <view class="upload-box" v-else @tap="pickImage('store_entrance')">
                <text class="upload-plus">+</text>
              </view>
            </view>
          </view>

          <!-- 货品展示图 -->
          <view class="upload-card">
            <text class="upload-title">货品展示图 <text class="required">*</text></text>
            <text class="upload-hint">店内货架或商品陈列，二选一即可</text>
            <view class="upload-row">
              <view class="upload-box has-img" v-if="form.goodsDisplay">
                <image class="upload-img" :src="form.goodsDisplay" mode="aspectFit" @tap="previewImage([form.goodsDisplay])" />
                <view class="upload-remove" @tap.stop="form.goodsDisplay = ''">
                  <text class="iconfont icon-shanchu"></text>
                </view>
              </view>
              <view class="upload-box" v-else @tap="pickImage('goods_display')">
                <text class="upload-plus">+</text>
              </view>
            </view>
          </view>
        </view>
        <view class="form-card">
          <view class="section-label">对公账户</view>
          <view class="form-item">
            <text class="form-label">开户银行 *</text>
            <picker mode="selector" :range="BANK_SHORT_NAMES" :value="bankShortIndex" @change="onBankShortChange">
              <view class="form-input picker-input" :class="{ placeholder: !form.bank_name }">{{ form.bank_name || '请选择开户银行（微信官方简称）' }}</view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">开户支行全称 *</text>
            <input class="form-input" v-model="form.bank_branch" placeholder="含支行全称，如：中国农业银行股份有限公司XX支行" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">对公账户 *</text>
            <input class="form-input" v-model="form.bank_account" placeholder="请输入银行账号（纯数字）" placeholder-class="placeholder" type="number" />
          </view>
          <view class="form-item">
            <text class="form-label">开户地区码 *</text>
            <input class="form-input" v-model="form.bank_address_code" placeholder="6位省市地区码，如：421003" placeholder-class="placeholder" type="number" maxlength="6" />
          </view>
        </view>
        <view class="form-card agent-card">
          <view class="section-label">法定代表人信息</view>
          <view class="form-item">
            <text class="form-label">法人姓名</text>
            <input class="form-input" v-model="form.legal_name" placeholder="营业执照上的法定代表人姓名" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">法人身份证号</text>
            <input class="form-input" v-model="form.legal_id" placeholder="18位身份证号" placeholder-class="placeholder" type="idcard" />
          </view>
          <view class="form-item">
            <text class="form-label">法人证件住址 *</text>
            <input class="form-input" v-model="form.id_card_address" placeholder="身份证上的住址（与证件一致）" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">法人身份证有效期起</text>
            <picker mode="multiSelector" :range="periodBeginRange" :value="periodBeginValue" @change="onPeriodBeginChange">
              <view class="form-input picker-input" :class="{ placeholder: !form.id_card_period_begin }">{{ form.id_card_period_begin || '请选择年月日' }}</view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">法人身份证有效期止</text>
            <picker mode="multiSelector" :range="periodEndRange" :value="periodEndValue" @change="onPeriodEndChange">
              <view class="form-input picker-input" :class="{ placeholder: !form.id_card_period_end }">{{ form.id_card_period_end || '请选择年月日' }}</view>
            </picker>
          </view>
          <view class="section-label">经办人 <text class="optional">（可选）</text></view>
          <view class="form-item">
            <text class="form-label">经办人姓名</text>
            <input class="form-input" v-model="form.agent_name" placeholder="请输入经办人姓名" placeholder-class="placeholder" />
          </view>
          <view class="form-item">
            <text class="form-label">经办人证件号</text>
            <input class="form-input" v-model="form.agent_id" placeholder="请输入证件号码" placeholder-class="placeholder" type="idcard" />
          </view>
          <view class="form-item">
            <text class="form-label">联系手机（超级管理员）</text>
            <input
              class="form-input"
              v-model="form.mobile_phone"
              placeholder="11位手机号"
              placeholder-class="placeholder"
              type="number"
              maxlength="11"
              @input="onMobilePhoneInput"
            />
          </view>
          <view class="form-item">
            <text class="form-label">联系邮箱（超级管理员）</text>
            <input class="form-input" v-model="form.contact_email" placeholder="用于接收开户邮件" placeholder-class="placeholder" type="text" />
          </view>
          <view class="upload-single">
            <text class="form-label">授权书</text>
            <view class="upload-box add single" @tap="uploadImg('agentAuth')">
              <image v-if="form.agentAuth" class="upload-img" :src="form.agentAuth" mode="aspectFit" />
              <view v-else class="upload-placeholder">
                <text class="iconfont icon-xiangji upload-icon"></text>
                <text class="upload-add-text">上传授权书</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 操作按钮 -->
      <view class="action-btns">
        <view 
          class="btn btn-draft" 
          :class="{ disabled: savingDraft }" 
          @tap="!savingDraft && saveDraft()"
        >
          {{ savingDraft ? '保存中...' : '保存草稿' }}
        </view>
        <view 
          class="btn btn-submit" 
          :class="{ disabled: submitting }" 
          @tap="!submitting && submitCert()"
        >
          {{ submitting ? '审核中...' : '提交审核' }}
        </view>
      </view>
    </form>

    <view v-if="step === 2" class="status-box">
      <text class="status">{{ statusText }}</text>
      <text v-if="statusMeta && statusMeta.updated_at" class="time">提交时间：{{ statusMeta.updated_at }}</text>
      <text v-if="rejectReason" class="reason">驳回原因：{{ rejectReason }}</text>
      <view v-if="statusMeta && statusMeta.suggestions" class="suggest">建议：{{ statusMeta.suggestions }}</view>

      <view class="applyment-detail" v-if="currentApplyment">
        <view class="detail-row"><text class="label">业务编号：</text><text>{{ currentApplyment.business_code ||
          currentApplyment.id }}</text></view>
        <view class="detail-row"><text class="label">进件ID：</text><text>{{ currentApplyment.applyment_id || '-' }}</text>
        </view>
        <view class="detail-row"><text class="label">子商户号：</text><text>{{ currentApplyment.sub_mchid || '-' }}</text>
        </view>
        <view class="detail-row"><text class="label">主体类型：</text><text>{{ currentApplyment.subject_type }}</text></view>
        <view class="detail-row"><text class="label">提交时间：</text><text>{{ currentApplyment.submitted_at ||
          currentApplyment.created_at || '-' }}</text></view>
        <view class="detail-row"><text class="label">最新状态：</text><text>{{ currentApplyment.applyment_state_msg ||
          currentApplyment.applyment_state }}</text></view>
      </view>

      <view class="media-section">
        <text class="media-title">已上传材料</text>
        <view class="media-list">
          <view v-for="m in mediaList" :key="m.id" class="media-item">
            <image class="media-thumb" :src="m.url" mode="aspectFill" @tap="previewMediaItem(m)" />
            <view class="media-info">
              <text class="media-name">{{ m.filename || m.name || m.id }}</text>
              <text class="media-type">{{ m.media_type }}</text>
            </view>
            <button class="btn-small" @tap="previewMediaItem(m)">预览</button>
          </view>
          <text v-if="mediaList.length === 0" class="media-empty">暂无材料</text>
        </view>
        <view class="media-actions">
          <button class="edit" @tap="refreshApplyment">刷新进件状态</button>
        </view>
      </view>

      <view class="status-actions">
        <button v-if="status === 'rejected' || status === 'auto_rejected'" class="edit"
          @tap="editAfterSubmit">修改并重新提交</button>
        <button v-if="status === 'under_review' || status === 'checking'" class="edit" @tap="refreshApplyment">查看进度 /
          刷新</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { faceVerify, verifyPersonal, verifyEnterprise } from '@/api/merchant.js'
import { createDraft, updateDraft, listApplyments, submitApplyment, uploadMedia, listMedia, getApplymentById } from '@/api/wechat_applyment.js'
import config from '@/utils/config.js'

// 表单字段 -> 后端 media_type 映射（后端要求 id_card_front / id_card_back 等）
const isEnterprise = computed(() => type.value === 'enterprise')

// 身份证有效期：多列选择器 [类型, 年, 月, 日]，类型含「长期」，支持完整年月日
const PERIOD_TYPE = ['选择日期', '长期']
const PERIOD_YEARS = Array.from({ length: 51 }, (_, i) => String(1990 + i))
const PERIOD_MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
const PERIOD_DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'))

const periodBeginRange = [PERIOD_TYPE, PERIOD_YEARS, PERIOD_MONTHS, PERIOD_DAYS]
const periodEndRange = [PERIOD_TYPE, PERIOD_YEARS, PERIOD_MONTHS, PERIOD_DAYS]

function _parsePeriodToValue(v) {
  if (!v || v === '长期') return [1, 15, 0, 0]
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return [0, 15, 0, 0]
  const yIdx = PERIOD_YEARS.indexOf(m[1])
  const moIdx = PERIOD_MONTHS.indexOf(m[2])
  const dIdx = Math.min(parseInt(m[3], 10), 31) - 1
  return [0, yIdx >= 0 ? yIdx : 15, moIdx >= 0 ? moIdx : 0, Math.max(0, dIdx)]
}

function _valueToPeriod(val) {
  if (!val || val[0] === 1) return '长期'
  const y = PERIOD_YEARS[val[1]] || '2000'
  const m = PERIOD_MONTHS[val[2]] || '01'
  const d = PERIOD_DAYS[val[3]] || '01'
  const maxDay = new Date(parseInt(y), parseInt(m), 0).getDate()
  const day = Math.min(parseInt(d), maxDay)
  return `${y}-${m}-${String(day).padStart(2, '0')}`
}

function _today() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const periodBeginValue = computed(() => _parsePeriodToValue(form.id_card_period_begin))
const periodEndValue = computed(() => _parsePeriodToValue(form.id_card_period_end))

const bankShortIndex = computed(() => {
  const direct = BANK_SHORT_NAMES.indexOf(_trimText(form.bank_name))
  if (direct >= 0) return direct
  const idx = BANK_SHORT_NAMES.indexOf(normalizeWechatBankName(form.bank_name))
  return idx >= 0 ? idx : 0
})

const FIELD_TO_MEDIA_TYPE = {
  idFrontList: 'id_card_front',
  idBackList: 'id_card_back',
  idFront: 'id_card_front',
  idBack: 'id_card_back',
  licenseList: 'business_license',
  license: 'business_license',
  legalFrontList: 'id_card_front',
  legalBackList: 'id_card_back',
  legalFront: 'id_card_front',
  legalBack: 'id_card_back',
  agentAuth: 'authorization_letter',
  storeEntrance: 'store_entrance',
  goodsDisplay: 'goods_display',
  bankCard: 'bank_card'
}

// 微信特约商户进件支持的官方开户银行简称（注意：不是「中国农业银行」这类全称）
const BANK_SHORT_NAMES = [
  '工商银行', '农业银行', '建设银行', '中国银行', '交通银行', '招商银行',
  '浦发银行', '兴业银行', '民生银行', '中信银行', '光大银行', '广发银行',
  '平安银行', '北京银行', '华夏银行', '邮政储蓄银行', '宁波银行', '其他银行'
]

const BANK_ALIAS_TO_SHORT = {
  '中国工商银行': '工商银行', '工商银行': '工商银行',
  '中国农业银行': '农业银行', '农业银行': '农业银行',
  '中国建设银行': '建设银行', '建设银行': '建设银行',
  '中国银行': '中国银行', '交通银行': '交通银行', '招商银行': '招商银行',
  '上海浦东发展银行': '浦发银行', '浦发银行': '浦发银行',
  '兴业银行': '兴业银行',
  '中国民生银行': '民生银行', '民生银行': '民生银行',
  '中信银行': '中信银行',
  '中国光大银行': '光大银行', '光大银行': '光大银行',
  '广发银行': '广发银行', '平安银行': '平安银行', '北京银行': '北京银行',
  '华夏银行': '华夏银行',
  '中国邮政储蓄银行': '邮政储蓄银行', '邮政储蓄银行': '邮政储蓄银行',
  '宁波银行': '宁波银行', '其他银行': '其他银行'
}

const normalizeWechatBankName = (raw) => {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  return BANK_ALIAS_TO_SHORT[s] || (BANK_SHORT_NAMES.includes(s) ? s : '其他银行')
}

const step = ref(0)
const type = ref('personal')
const onboardingRole = ref('')
const status = ref('pending')
const rejectReason = ref('')
const facePassed = ref(false)
const submitting = ref(false)
const savingDraft = ref(false)

const form = reactive({
  // 个人
  name: '',
  id: '',
  id_card_period_begin: '',
  id_card_period_end: '',
  idFront: '',
  idBack: '',
  // 企业
  company_name: '',
  credit_code: '',
  register_address: '',
  business_category: '',
  license: '',
  legalFront: '',
  legalBack: '',
  storeEntrance: '',
  goodsDisplay: '',
  // lists for multi-image support
  idFrontList: [],
  idBackList: [],
  licenseList: [],
  legalFrontList: [],
  legalBackList: [],
  bank_name: '',
  bank_branch: '',
  bank_account: '',
  bank_address_code: '',
  bankCard: '',
  // 经办人
  agent_name: '',
  agent_id: '',
  legal_name: '',
  legal_id: '',
  id_card_address: '',
  agentAuth: '',
  mobile_phone: '',
  contact_email: '',
  merchant_shortname: ''
})

const currentApplyment = ref(null)
const mediaList = ref([])

function _isMaskedValue(v) {
  return typeof v === 'string' && v.includes('*')
}

function _extractRejectReason(rec) {
  if (!rec) return ''
  const msg = rec.applyment_state_msg || rec.reject_reason
  if (msg) return String(msg)
  const detail = rec.audit_detail
  let arr = detail
  if (typeof arr === 'string') {
    try { arr = JSON.parse(arr) } catch (e) { return arr }
  }
  if (Array.isArray(arr)) {
    const reasons = arr
      .map(it => (it && (it.reject_reason || it.reason || it.state_msg)) || '')
      .filter(Boolean)
    if (reasons.length) return Array.from(new Set(reasons)).join('；')
  }
  return ''
}

function _mapDraftToForm(rec) {
  if (!rec) return
  try {
    const s = rec.subject_info || {}
    const b = rec.bank_account_info || {}
    const lic = s.business_license_info || {}
    // map common fields if present（兼容旧扁平字段与微信 business_license_info 结构；脱敏字段不覆盖本地表单）
    if (s.name && !_isMaskedValue(s.name)) form.name = s.name
    if (s.id_number && !_isMaskedValue(s.id_number)) form.id = s.id_number
    const companyName = s.company_name || lic.merchant_name || ''
    if (companyName) form.company_name = companyName
    if (s.merchant_shortname) form.merchant_shortname = s.merchant_shortname
    const idCard = s.identity_info?.id_card_info || s.identity_info || {}
    if (idCard.id_card_name && !_isMaskedValue(idCard.id_card_name)) {
      if (type.value === 'enterprise') form.legal_name = idCard.id_card_name
      else form.name = idCard.id_card_name
    }
    if (idCard.id_card_number && !_isMaskedValue(idCard.id_card_number)) {
      if (type.value === 'enterprise') form.legal_id = idCard.id_card_number
      else form.id = idCard.id_card_number
    }
    if (idCard.id_card_address) form.id_card_address = idCard.id_card_address
    if (idCard.card_period_begin) form.id_card_period_begin = (idCard.card_period_begin === '9999-12-31' || idCard.card_period_begin === '长期') ? '长期' : idCard.card_period_begin
    if (idCard.card_period_end) form.id_card_period_end = (idCard.card_period_end === '9999-12-31' || idCard.card_period_end === '长期') ? '长期' : idCard.card_period_end
    const creditCode = s.credit_code || lic.license_number || ''
    if (creditCode) form.credit_code = creditCode
    const registerAddress = s.register_address || lic.company_address || ''
    if (registerAddress) form.register_address = registerAddress
    if (s.business_category) form.business_category = s.business_category
    if (!form.legal_name && lic.legal_person) form.legal_name = lic.legal_person
    if (b.account_number || b.number) form.bank_account = b.account_number || b.number
    if (b.account_bank) form.bank_name = b.account_bank
    else if (b.bank_name) form.bank_name = b.bank_name
    if (b.bank_name) form.bank_branch = b.bank_name
    if (b.bank_address_code) form.bank_address_code = b.bank_address_code
  } catch (e) { console.warn('map draft failed', e) }
}

function selectType(t) {
  console.log('api代码为调用，选择实名认证类型：', t)
  type.value = t
  step.value = 1
  status.value = 'pending'
  rejectReason.value = ''
}

function onPeriodBeginChange(e) {
  const val = (e.detail?.value || []).map(Number)
  const v = _valueToPeriod(val)
  form.id_card_period_begin = v
  if (v === '长期') form.id_card_period_end = '长期'
}

function onBankShortChange(e) {
  const idx = Number(e.detail?.value ?? 0)
  form.bank_name = BANK_SHORT_NAMES[idx] || ''
}

function onPeriodEndChange(e) {
  const val = (e.detail?.value || []).map(Number)
  const v = _valueToPeriod(val)
  form.id_card_period_end = v
}

function onMobilePhoneInput(e) {
  const raw = e?.detail?.value ?? ''
  const digits = String(raw).replace(/\D/g, '').slice(0, 11)
  form.mobile_phone = digits
}

// Storage keys per type
const STORAGE_KEYS = {
  personal: 'cert_form_personal',
  enterprise: 'cert_form_enterprise'
}

function loadFormFromStorage(t) {
  try {
    const key = STORAGE_KEYS[t || type.value]
    const raw = uni.getStorageSync(key)
    if (raw && typeof raw === 'object') {
      Object.assign(form, raw)
      // 所有照片仅需一张，多图时只保留第一张
      const listFields = ['idFrontList', 'idBackList', 'licenseList', 'legalFrontList', 'legalBackList']
      listFields.forEach(f => {
        if (Array.isArray(form[f]) && form[f].length > 1) {
          form[f] = [form[f][0]]
        }
      })
      console.log('加载本地保存的实名认证表单:', key)
    }
  } catch (e) {
    console.warn('加载本地表单失败', e)
  }
}

function saveFormToStorage(t) {
  try {
    const key = STORAGE_KEYS[t || type.value]
    // 深拷贝只保存当前类型相关字段
    const payload = {}
    if ((t || type.value) === 'personal') {
      payload.name = form.name
      payload.id = form.id
      payload.idFront = form.idFront
      payload.idBack = form.idBack
      payload.idFrontList = form.idFrontList || []
      payload.idBackList = form.idBackList || []
      payload.id_card_period_begin = form.id_card_period_begin
      payload.id_card_period_end = form.id_card_period_end
      payload.mobile_phone = form.mobile_phone
      payload.contact_email = form.contact_email
      payload.merchant_shortname = form.merchant_shortname
      payload.bank_name = form.bank_name
      payload.bank_branch = form.bank_branch
      payload.bank_account = form.bank_account
      payload.bank_address_code = form.bank_address_code
      payload.bankCard = form.bankCard
    } else {
      payload.company_name = form.company_name
      payload.credit_code = form.credit_code
      payload.register_address = form.register_address
      payload.business_category = form.business_category
      payload.license = form.license
      payload.legalFront = form.legalFront
      payload.legalBack = form.legalBack
      payload.licenseList = form.licenseList || []
      payload.legalFrontList = form.legalFrontList || []
      payload.legalBackList = form.legalBackList || []
      payload.bank_name = form.bank_name
      payload.bank_branch = form.bank_branch
      payload.bank_account = form.bank_account
      payload.bank_address_code = form.bank_address_code
      payload.storeEntrance = form.storeEntrance
      payload.goodsDisplay = form.goodsDisplay
      payload.agent_name = form.agent_name
      payload.agent_id = form.agent_id
      payload.legal_name = form.legal_name
      payload.legal_id = form.legal_id
      payload.id_card_address = form.id_card_address
      payload.id_card_period_begin = form.id_card_period_begin
      payload.id_card_period_end = form.id_card_period_end
      payload.agentAuth = form.agentAuth
      payload.mobile_phone = form.mobile_phone
      payload.contact_email = form.contact_email
      payload.merchant_shortname = form.merchant_shortname
    }
    uni.setStorageSync(key, payload)
    console.log('已保存实名认证表单到本地:', key)
  } catch (e) {
    console.warn('保存本地表单失败', e)
  }
}

onMounted(() => {
  // 优先从路由查询参数获取类型，其次使用本地存储的上次选择类型（默认 personal）
  try {
    let chosen = null
    if (typeof getCurrentPages === 'function') {
      const pages = getCurrentPages() || []
      const cur = pages[pages.length - 1] || {}
      // 小程序端 currentPage.options.type 存在于 options
      if (cur && cur.options && cur.options.type) chosen = cur.options.type
      // H5 / 其他平台可能挂载在 $page.options
      if (!chosen && cur && cur.$page && cur.$page.options && cur.$page.options.type) chosen = cur.$page.options.type
    }
    const storedRole = uni.getStorageSync('cert_onboarding_role')
    const lastType = uni.getStorageSync('cert_last_type')
    if (!chosen && storedRole) {
      onboardingRole.value = storedRole
      chosen = storedRole === 'natural_person' ? 'personal' : 'enterprise'
    }
    if (!chosen && lastType) {
      // 兼容旧数据：有上次类型但没有角色记录时反推角色
      chosen = lastType
      onboardingRole.value = lastType === 'enterprise' ? 'enterprise_merchant' : 'natural_person'
    }
    if (chosen) {
      type.value = chosen
      if (chosen === 'enterprise') onboardingRole.value = 'enterprise_merchant'
      else if (chosen === 'personal') onboardingRole.value = 'natural_person'
      // 直接进入表单步骤
      step.value = 1
    } else {
      // 首次进入：先选「自然人 / 企业商家」
      step.value = 0
    }
    // 加载本地表单数据（以确定 type 为准）
    loadFormFromStorage(type.value)
    // 若身份证有效期未填写，默认起止日期为今天，方便用户直接提交
    if (!form.id_card_period_begin) form.id_card_period_begin = _today()
    if (!form.id_card_period_end) form.id_card_period_end = _today()
  } catch (e) {
    console.warn('初始化认证类型失败', e)
    const lastType = uni.getStorageSync('cert_last_type')
    if (lastType) type.value = lastType
    loadFormFromStorage(type.value)
    if (!form.id_card_period_begin) form.id_card_period_begin = _today()
    if (!form.id_card_period_end) form.id_card_period_end = _today()
  }

  // try to load existing draft / latest submitted application for current user
  (async () => {
    try {
      const drafts = await listApplyments({ is_draft: 1 })
      if (drafts && drafts.length > 0) {
        currentApplyment.value = drafts[0]
        _mapDraftToForm(currentApplyment.value)
        // set UI to draft editing (只有在未通过上面路由/存储初始化时需要)
        if (!step.value) step.value = 1
      } else {
        const submitted = await listApplyments({ is_draft: 0 })
        const latest = (submitted || [])
          .filter(item => item && item.applyment_state && item.applyment_state !== 'APPLYMENT_STATE_EDITTING')
          .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))[0]
        if (latest) {
          currentApplyment.value = latest
          if (latest.onboarding_role && !onboardingRole.value) onboardingRole.value = latest.onboarding_role
          _mapDraftToForm(latest)
          if (latest.applyment_state === 'APPLYMENT_STATE_REJECTED') {
            status.value = 'rejected'
            rejectReason.value = _extractRejectReason(latest)
          } else if (latest.applyment_state === 'APPLYMENT_STATE_FINISHED') {
            status.value = 'approved'
          } else {
            status.value = 'under_review'
          }
          step.value = 2
          await loadApplymentMedia()
        }
      }
    } catch (e) { console.warn('load drafts failed', e) }
  })()

  // subscribe to applyment updates
  if (uni && uni.$on) {
    uni.$on('wechat:applyment:updated', (rec) => {
      try {
        if (!rec) return
        if (currentApplyment.value && String(rec.id) === String(currentApplyment.value.id)) {
          currentApplyment.value = Object.assign({}, currentApplyment.value, rec)
          // reflect status
          if (rec.applyment_state === 'APPLYMENT_STATE_FINISHED') {
            status.value = 'approved'
            submitting.value = false
            saveStatusMeta('approved')
          } else if (rec.applyment_state === 'APPLYMENT_STATE_REJECTED') {
            status.value = 'rejected'
            submitting.value = false
            rejectReason.value = _extractRejectReason(rec) || rec.applyment_state_msg || '被驳回'
            saveStatusMeta('rejected', rejectReason.value)
          } else if (rec.applyment_state === 'APPLYMENT_STATE_AUDITING' || rec.applyment_state === 'APPLYMENT_STATE_AUDITING') {
            status.value = 'under_review'
          }
        }
      } catch (e) { console.warn(e) }
    })
  }
})

onBeforeUnmount(() => {
  if (uni && uni.$off) uni.$off('wechat:applyment:updated')
})

async function uploadImg(field) {
  console.log('api代码为调用，打开图片选择：', field)
  try {
    const res = await new Promise((resolve, reject) => {
      uni.chooseImage({ count: 1, success: r => resolve(r), fail: err => reject(err) })
    })
    const tempPath = res.tempFilePaths && res.tempFilePaths[0]
    if (!tempPath) {
      uni.showToast({ title: '未选择图片', icon: 'none' })
      return
    }
    // 文件类型与大小校验
    const ok = await validateImage(tempPath)
    if (!ok.passed) {
      uni.showToast({ title: ok.reason || '图片不满足要求', icon: 'none' })
      return
    }
    if (!currentApplyment.value) {
      currentApplyment.value = await createDraft({ subject_type: isEnterprise.value ? 'SUBJECT_TYPE_ENTERPRISE' : 'SUBJECT_TYPE_INDIVIDUAL', subject_info: {}, contact_info: {}, bank_account_info: {}, onboarding_role: onboardingRole.value || undefined })
    }
    const applymentId = currentApplyment.value.id ?? currentApplyment.value.applyment_id
    const mediaType = FIELD_TO_MEDIA_TYPE[field] || field
    await uploadMedia({ file: tempPath, media_type: mediaType, applyment_id: applymentId })
    // Only publish the selected image after authoritative upload acknowledgement.
    form[field] = field.endsWith('List') ? [tempPath] : tempPath
    saveFormToStorage()
  } catch (err) {
    uni.showModal({ title: '材料上传未确认', content: '所选图片未保存，请重新选择并上传；不能视为实名材料已提交。', showCancel: false })
  }
}

// 选择商家类型（step 0）
function chooseRole(role) {
  onboardingRole.value = role
  type.value = role === 'natural_person' ? 'personal' : 'enterprise'
  step.value = 1
  uni.setStorageSync('cert_last_type', type.value)
  uni.setStorageSync('cert_onboarding_role', role)
  try { saveFormToStorage() } catch (e) {}
}

// 门头照 / 货品展示图 / 银行卡照片上传（复用 uploadImg 的 media_type 映射）
function pickImage(mediaType) {
  const fieldMap = {
    store_entrance: 'storeEntrance',
    goods_display: 'goodsDisplay',
    bank_card: 'bankCard'
  }
  return uploadImg(fieldMap[mediaType] || 'goodsDisplay')
}

// 预览图片数组
function previewImage(list, idx) {  try {
    const urls = list.slice()
    uni.previewImage({ current: urls[idx], urls })
  } catch (e) {
    console.warn('预览失败', e)
  }
}

function removeImage(list, idx) {
  try {
    list.splice(idx, 1)
    saveFormToStorage()
  } catch (e) {
    console.warn('删除图片失败', e)
  }
}

// 校验图片格式/大小/清晰度(简易检测)
async function validateImage(filePath) {
  // 检查扩展名
  const lower = (filePath || '').toLowerCase()
  if (!/\.(jpg|jpeg|png)$/.test(lower)) return { passed: false, reason: '仅支持 JPG/PNG 格式' }
  // 检查文件大小 <= 10MB
  try {
    if (uni.getFileSystemManager && typeof uni.getFileSystemManager === 'function') {
      const fs = uni.getFileSystemManager()
      const info = await new Promise((resolve, reject) => fs.getFileInfo({ filePath, success: resolve, fail: reject }))
      const sizeMB = (info.size || 0) / 1024 / 1024
      if (sizeMB > 10) return { passed: false, reason: '文件不能超过10MB' }
      if (sizeMB < 0.01) return { passed: false, reason: '图片太小，可能不清晰' }
    }
  } catch (e) {
    console.warn('无法获取文件信息，跳过大小检测', e)
  }
  return { passed: true }
}

async function startFace() {
  facePassed.value = false
  status.value = 'pending'
  step.value = 1
  try {
    await faceVerify()
  } catch (err) {
    uni.showModal({ title: '活体认证暂不可用', content: err.message, showCancel: false })
  }
}

function _trimText(v) {
  return String(v ?? '').trim()
}

// 统一银行账户结构：account_bank 传微信官方银行简称，bank_name 传开户支行全称，bank_address_code 必填6位
function buildBankAccountInfo() {
  const isEnt = isEnterprise.value
  const bankName = normalizeWechatBankName(form.bank_name)
  const bankBranch = _trimText(form.bank_branch) || _trimText(form.bank_name)
  const regionCode = _trimText(form.bank_address_code) || '100000'
  return {
    account_type: isEnt ? 'BANK_ACCOUNT_TYPE_CORPORATE' : 'BANK_ACCOUNT_TYPE_PERSONAL',
    account_name: isEnt ? _trimText(form.company_name) : _trimText(form.name),
    account_number: _trimText(form.bank_account).replace(/[\s-]/g, ''),
    account_bank: bankName,
    bank_name: bankBranch,
    bank_address_code: regionCode
  }
}

// 基础主体结构：企业同时带微信要求的 business_license_info，旧的扁平字段保留兼容
function buildBaseSubjectInfo() {
  if (isEnterprise.value) {
    const companyName = _trimText(form.company_name)
    const creditCode = _trimText(form.credit_code)
    const address = _trimText(form.register_address)
    return {
      company_name: companyName,
      credit_code: creditCode,
      register_address: address,
      business_category: _trimText(form.business_category),
      merchant_shortname: _trimText(form.merchant_shortname),
      business_license_info: {
        license_number: creditCode,
        merchant_name: companyName,
        legal_person: _trimText(form.legal_name),
        company_address: address
      }
    }
  }
  return {
    name: _trimText(form.name),
    id_number: _trimText(form.id),
    merchant_shortname: _trimText(form.merchant_shortname)
  }
}

// 超级管理员/联系人：企业未填经办人时默认法定代表人本人（LEGAL），避免把企业名当联系人姓名
function buildContactInfo() {
  const isEnt = isEnterprise.value
  const agentName = _trimText(form.agent_name)
  const usingAgent = isEnt && !!agentName
  const contactName = isEnt
    ? (usingAgent ? agentName : _trimText(form.legal_name))
    : _trimText(form.name)
  const contactIdNumber = isEnt
    ? (usingAgent ? _trimText(form.agent_id) : _trimText(form.legal_id))
    : _trimText(form.id)
  return {
    contact_type: usingAgent ? 'SUPER' : 'LEGAL',
    contact_name: contactName,
    contact_id_number: contactIdNumber,
    mobile_phone: _trimText(form.mobile_phone),
    contact_email: _trimText(form.contact_email)
  }
}

async function submitCert() {
  // 切换到进件流程：将表单映射到草稿并提交为进件
  rejectReason.value = ''
  submitting.value = true
  status.value = 'checking'
  try {
    // 简单字段校验
    if (!isEnterprise.value) {
      if (!form.name || !form.id) { uni.showToast({ title: '请填写姓名和身份证号', icon: 'none' }); submitting.value = false; return }
      if (!(form.id_card_period_begin || '').trim() || !(form.id_card_period_end || '').trim()) {
        uni.showToast({ title: '请填写身份证有效期起止日期', icon: 'none' })
        submitting.value = false
        return
      }
      // 个人进件需上传身份证人像面、国徽面
      const hasIdFront = (form.idFrontList && form.idFrontList.length) || form.idFront
      const hasIdBack = (form.idBackList && form.idBackList.length) || form.idBack
      if (!hasIdFront || !hasIdBack) {
        uni.showToast({ title: '请上传身份证人像面、国徽面照片', icon: 'none' })
        submitting.value = false
        return
      }
      if (!_trimText(form.bank_name) || !_trimText(form.bank_account)) {
        uni.showToast({ title: '请填写开户银行和本人银行卡号', icon: 'none' })
        submitting.value = false
        return
      }
      if (!_trimText(form.bank_branch)) {
        uni.showToast({ title: '请填写开户支行全称', icon: 'none' })
        submitting.value = false
        return
      }
      if (!/^\d{6}$/.test(_trimText(form.bank_address_code))) {
        uni.showToast({ title: '请填写6位开户地区码（如 421003）', icon: 'none' })
        submitting.value = false
        return
      }
      if (!form.bankCard) {
        uni.showToast({ title: '请上传本人银行卡照片', icon: 'none' })
        submitting.value = false
        return
      }
    } else {
      if (!form.company_name || !form.credit_code) { uni.showToast({ title: '请填写企业名称与统一社会信用代码', icon: 'none' }); submitting.value = false; return }
      if (!(form.legal_name || '').trim() || !(form.legal_id || '').trim()) {
        uni.showToast({ title: '请填写法人姓名和法人身份证号', icon: 'none' })
        submitting.value = false
        return
      }
      if (!(form.id_card_address || '').trim()) {
        uni.showToast({ title: '请填写法人证件住址（与身份证一致）', icon: 'none' })
        submitting.value = false
        return
      }
      if (!(form.id_card_period_begin || '').trim() || !(form.id_card_period_end || '').trim()) {
        uni.showToast({ title: '请填写法人身份证有效期起止日期', icon: 'none' })
        submitting.value = false
        return
      }
      const hasLegalFront = (form.legalFrontList && form.legalFrontList.length) || form.legalFront
      const hasLegalBack = (form.legalBackList && form.legalBackList.length) || form.legalBack
      if (!hasLegalFront || !hasLegalBack) {
        uni.showToast({ title: '请上传法人身份证人像面、国徽面照片', icon: 'none' })
        submitting.value = false
        return
      }
      const hasLicense = (form.licenseList && form.licenseList.length) || form.license
      if (!hasLicense) {
        uni.showToast({ title: '请上传营业执照照片', icon: 'none' })
        submitting.value = false
        return
      }
      if (!_trimText(form.bank_name) || !_trimText(form.bank_account)) {
        uni.showToast({ title: '请填写开户银行和对公账户', icon: 'none' })
        submitting.value = false
        return
      }
      if (!_trimText(form.bank_branch)) {
        uni.showToast({ title: '请填写开户支行全称', icon: 'none' })
        submitting.value = false
        return
      }
      if (!/^\d{6}$/.test(_trimText(form.bank_address_code))) {
        uni.showToast({ title: '请填写6位开户地区码（如 421003）', icon: 'none' })
        submitting.value = false
        return
      }
      // 企业必传：门头照 + 货品展示图（indoor_pic / goods_display 二选一）
      if (!form.storeEntrance) {
        uni.showToast({ title: '请上传门头照', icon: 'none' })
        submitting.value = false
        return
      }
      if (!form.goodsDisplay) {
        uni.showToast({ title: '请上传货品展示图', icon: 'none' })
        submitting.value = false
        return
      }
    }

    // build payload，identity_info / business_license_info.license_copy 由上传后收集的 media_id 填充
    const subject_info = buildBaseSubjectInfo()
    const bank_account_info = buildBankAccountInfo()

    // 超级管理员姓名必填，提前校验（企业默认法定代表人本人，填了经办人则用经办人）
    const contactInfoForSubmit = buildContactInfo()
    const contactName = contactInfoForSubmit.contact_name
    if (!contactName) {
      uni.showToast({ title: isEnterprise.value ? '请填写法定代表人姓名（或经办人姓名）' : '请填写本人姓名', icon: 'none' })
      submitting.value = false
      return
    }
    if (!contactInfoForSubmit.contact_id_number) {
      uni.showToast({ title: isEnterprise.value ? '请填写法定代表人身份证号（或经办人证件号）' : '请填写身份证号', icon: 'none' })
      submitting.value = false
      return
    }
    const mobile = (form.mobile_phone || '').trim()
    if (!/^\d{11}$/.test(mobile)) {
      uni.showToast({ title: '请填写11位联系手机', icon: 'none' })
      submitting.value = false
      return
    }
    if (!(form.contact_email || '').trim()) {
      uni.showToast({ title: '请填写联系邮箱', icon: 'none' })
      submitting.value = false
      return
    }
    if (!(form.merchant_shortname || '').trim()) {
      uni.showToast({ title: '请填写商户简称', icon: 'none' })
      submitting.value = false
      return
    }
    const _contact = {
      contact_type: contactInfoForSubmit.contact_type,
      contact_name: contactInfoForSubmit.contact_name,
      contact_id_number: contactInfoForSubmit.contact_id_number,
      mobile_phone: contactInfoForSubmit.mobile_phone,
      contact_email: contactInfoForSubmit.contact_email
    }
    const isRejectedRecord = !!(currentApplyment.value && currentApplyment.value.applyment_state === 'APPLYMENT_STATE_REJECTED')
    if (!currentApplyment.value) {
      currentApplyment.value = await createDraft({ subject_type: isEnterprise.value ? 'SUBJECT_TYPE_ENTERPRISE' : 'SUBJECT_TYPE_INDIVIDUAL', subject_info, contact_info: _contact, bank_account_info, onboarding_role: onboardingRole.value || undefined })
    } else if (isRejectedRecord) {
      // 被驳回记录：直接沿用原 applyment_id 重新上传材料并提交，不新建草稿/申请单
    } else if (Number(currentApplyment.value.is_draft) === 1) {
      await updateDraft(currentApplyment.value.id, { subject_type: isEnterprise.value ? 'SUBJECT_TYPE_ENTERPRISE' : 'SUBJECT_TYPE_INDIVIDUAL', subject_info, contact_info: _contact, bank_account_info, onboarding_role: onboardingRole.value || undefined })
    } else {
      currentApplyment.value = await createDraft({ subject_type: isEnterprise.value ? 'SUBJECT_TYPE_ENTERPRISE' : 'SUBJECT_TYPE_INDIVIDUAL', subject_info, contact_info: _contact, bank_account_info, onboarding_role: onboardingRole.value || undefined })
    }

    // 提交前上传所有材料到进件媒体库，并收集 identity_info 所需的 media_id
    const applymentId = currentApplyment.value.applyment_id ?? currentApplyment.value.id
    const mediaIdMap = { id_card_front: '', id_card_back: '', business_license: '', bank_card: '' }
    if (applymentId) {
      const fields = ['idFrontList', 'idBackList', 'licenseList', 'legalFrontList', 'legalBackList']
      const singleFields = ['idFront', 'idBack', 'license', 'legalFront', 'legalBack', 'agentAuth', 'storeEntrance', 'goodsDisplay', 'bankCard']
      const uploadOne = async (fp, mediaType) => {
        const path = typeof fp === 'string' ? fp : (fp?.path || fp?.url)
        if (!path) return null
        const res = await uploadMedia({ file: path, media_type: mediaType, applyment_id: applymentId })
        const mid = res?.media_id || res?.data?.media_id || (typeof res === 'string' ? res : null)
        if (mid) {
          mediaIdMap[mediaType] = mid
        }
        return mid
      }
      try {
        for (const f of fields) {
          const arr = Array.isArray(form[f]) ? form[f] : []
          const mediaType = FIELD_TO_MEDIA_TYPE[f] || f
          for (const fp of arr) {
            await uploadOne(fp, mediaType)
          }
        }
        for (const f of singleFields) {
          const fp = form[f]
          if (!fp) continue
          const mediaType = FIELD_TO_MEDIA_TYPE[f] || f
          await uploadOne(fp, mediaType)
        }
      } catch (e) {
        console.error('材料上传失败', e)
        const is401 = /401|Unauthorized/i.test(String(e?.message || e))
        throw new Error(is401 ? '材料上传失败：服务器微信支付凭证未配置或已过期，请联系管理员' : '身份证人像面、国徽面等材料上传失败，请检查网络后重试')
      }
      // 若上传接口未返回 media_id，尝试从媒体列表按类型获取
      const needMediaFallback = !mediaIdMap.id_card_front || !mediaIdMap.id_card_back
        || (isEnterprise.value && !mediaIdMap.business_license)
        || (!isEnterprise.value && !mediaIdMap.bank_card)
      if (needMediaFallback && applymentId) {
        try {
          const list = await listMedia({ applyment_id: applymentId })
          const findMediaId = (type) => {
            const hit = list.find(m => m.media_type === type || m.type === type)
            return hit?.media_id || ''
          }
          if (!mediaIdMap.id_card_front) mediaIdMap.id_card_front = findMediaId('id_card_front')
          if (!mediaIdMap.id_card_back) mediaIdMap.id_card_back = findMediaId('id_card_back')
          if (isEnterprise.value && !mediaIdMap.business_license) mediaIdMap.business_license = findMediaId('business_license')
          if (!isEnterprise.value && !mediaIdMap.bank_card) mediaIdMap.bank_card = findMediaId('bank_card')
        } catch (e) { console.warn('从媒体列表获取 media_id 失败', e) }
      }
    }

    // 构建 identity_info（经营者/法定代表人身份证件，微信必填）
    const idCardName = (isEnterprise.value ? (form.legal_name || '').trim() : (form.name || '').trim()).replace(/\s+/g, ' ')
    const idCardNumber = (isEnterprise.value ? (form.legal_id || '').trim() : (form.id || '').trim()).toUpperCase()
    const idCardCopy = mediaIdMap.id_card_front
    const idCardNational = mediaIdMap.id_card_back

    if (!idCardName || idCardName.length < 2) {
      uni.showToast({ title: isEnterprise.value ? '请填写法人姓名（2-100字符）' : '请填写姓名（2-100字符）', icon: 'none' })
      submitting.value = false
      return
    }
    if (!idCardNumber) {
      uni.showToast({ title: '请填写身份证号', icon: 'none' })
      submitting.value = false
      return
    }

    let periodBegin = (form.id_card_period_begin || '').trim() || '2000-01-01'
    let periodEnd = (form.id_card_period_end || '').trim() || '9999-12-31'
    if (periodBegin === '长期' || periodBegin === '永久') periodBegin = '2000-01-01'
    if (periodEnd === '长期' || periodEnd === '永久') periodEnd = '9999-12-31'

    const identity_info = {
      id_holder_type: 'LEGAL',
      id_doc_type: 'IDENTIFICATION_TYPE_IDCARD',
      id_card_info: {
        id_card_name: idCardName,
        id_card_number: idCardNumber,
        id_card_address: (form.id_card_address || '').trim(),
        id_card_copy: idCardCopy,
        id_card_national: idCardNational,
        card_period_begin: periodBegin,
        card_period_end: periodEnd
      }
    }
    if (subject_info) subject_info.identity_info = identity_info
    if (isEnterprise.value) {
      subject_info.business_license_info = {
        ...(subject_info.business_license_info || {}),
        license_copy: mediaIdMap.business_license || ''
      }
    }

    if (!idCardCopy || !idCardNational) {
      console.warn('[submitApplyment] identity_info 缺少 media_id，后端需从上传材料中填充 id_card_copy/id_card_national')
    }

    // submit（后端需完整结构，contact_name、identity_info 必填）
    const contact_info = _contact
    const business_info = (form.merchant_shortname || '').trim()
      ? { merchant_shortname: (form.merchant_shortname || '').trim() }
      : null
    const res = await submitApplyment({
      id: currentApplyment.value.id,
      applyment_id: currentApplyment.value.applyment_id ?? currentApplyment.value.id,
      subject_type: isEnterprise.value ? 'SUBJECT_TYPE_ENTERPRISE' : 'SUBJECT_TYPE_INDIVIDUAL',
      subject_info,
      contact_info,
      bank_account_info,
      business_info,
      onboarding_role: onboardingRole.value || undefined,
      business_category_locked: false
    })
    currentApplyment.value = res
    submitting.value = false
    const state = res?.applyment_state || res?.status
    if (state === 'APPLYMENT_STATE_FINISHED') {
      status.value = 'approved'
      saveStatusMeta('approved')
      uni.showToast({ title: '进件已通过', icon: 'success' })
    } else if (state === 'APPLYMENT_STATE_REJECTED') {
      status.value = 'rejected'
      rejectReason.value = res?.applyment_state_msg || res?.reject_reason || '被驳回'
      saveStatusMeta('rejected', rejectReason.value)
      uni.showToast({ title: rejectReason.value || '进件被驳回', icon: 'none' })
    } else {
      status.value = 'under_review'
      saveStatusMeta('submitted')
      uni.showToast({ title: '提交成功', icon: 'success' })
    }
    // load media list for display
    await loadApplymentMedia()
    // switch to status view
    step.value = 2
  } catch (err) {
    console.error('提交进件失败', err)
    submitting.value = false
    status.value = 'pending'
    let msg = err?.message || err?.errorMsg || '提交失败'
    if (typeof msg === 'string' && /401|Unauthorized|凭证未配置|凭证.*过期/.test(msg)) {
      msg = '材料上传失败：服务器微信支付凭证未配置或已过期，请联系管理员'
    } else if (typeof msg === 'string' && /缺少必要的材料|id_card/.test(msg)) {
      msg = '请先上传身份证人像面、国徽面照片'
    } else if (typeof msg === 'string' && /identity_info|经营者|法定代表人|身份证件/.test(msg)) {
      msg = '身份证件信息不完整，请确保已上传人像面、国徽面并填写正确姓名和身份证号'
    } else if (typeof msg === 'string' && /settlement_info|结算规则/.test(msg)) {
      msg = '结算规则配置缺失，请联系平台管理员配置 settle_rule_id'
    }
    const d0 = Array.isArray(err?.detail) ? err.detail[0] : null
    const field = d0?.loc?.slice(-1)?.[0]
    if (field) msg = `缺少必填项: ${field}`
    else if (d0?.msg) msg = d0.msg
    uni.showToast({ title: typeof msg === 'string' ? msg : '提交失败', icon: 'none' })
  }
}

async function saveDraft() {
  // Only acknowledge completion after the server confirms every selected material.
  savingDraft.value = true
  try {
    const subject_info = buildBaseSubjectInfo()
    subject_info.identity_info = {
      id_holder_type: 'LEGAL',
      id_doc_type: 'IDENTIFICATION_TYPE_IDCARD',
      id_card_info: {
        id_card_name: (isEnterprise.value ? (form.legal_name || '') : (form.name || '')).trim(),
        id_card_number: (isEnterprise.value ? (form.legal_id || '') : (form.id || '')).trim().toUpperCase(),
        id_card_address: (form.id_card_address || '').trim()
      }
    }
    const bank_account_info = buildBankAccountInfo()

    const contact_info = buildContactInfo()

    const payload = {
      subject_type: isEnterprise.value ? 'SUBJECT_TYPE_ENTERPRISE' : 'SUBJECT_TYPE_INDIVIDUAL',
      subject_info,
      contact_info,
      bank_account_info,
      business_category_locked: false
    }

    let rec
    if (currentApplyment.value && currentApplyment.value.applyment_state === 'APPLYMENT_STATE_REJECTED') {
      // 驳回记录不新建草稿，直接沿用原申请单 ID 上传修正材料
      rec = currentApplyment.value
    } else if (currentApplyment.value && Number(currentApplyment.value.is_draft) === 1) {
      rec = await updateDraft(currentApplyment.value.id || currentApplyment.value.applyment_id, payload)
    } else {
      rec = await createDraft(payload)
    }
    currentApplyment.value = rec
    const applymentId = rec.id || rec.applyment_id
    if (!applymentId) throw new Error('未获取服务端草稿编号')
    const fields = ['idFrontList', 'idBackList', 'licenseList', 'legalFrontList', 'legalBackList']
    const singleFields = ['idFront', 'idBack', 'license', 'legalFront', 'legalBack', 'agentAuth', 'storeEntrance', 'goodsDisplay', 'bankCard']
    for (const field of fields) {
      for (const file of (Array.isArray(form[field]) ? form[field] : [])) {
        await uploadMedia({ file, media_type: FIELD_TO_MEDIA_TYPE[field] || field, applyment_id: applymentId })
      }
    }
    for (const field of singleFields) {
      if (form[field]) {
        await uploadMedia({ file: form[field], media_type: FIELD_TO_MEDIA_TYPE[field] || field, applyment_id: applymentId })
      }
    }
    saveFormToStorage()
    uni.showToast({ title: '草稿及所选材料已保存', icon: 'success' })
  } catch {
    uni.showModal({ title: '草稿或材料保存未完成', content: '材料上传未确认，请保留当前资料并重试；不能视为材料已保存或实名已核验。', showCancel: false })
  } finally {
    savingDraft.value = false
  }
}

async function loadApplymentMedia() {
  try {
    if (!currentApplyment.value) return mediaList.value = []
    const list = await listMedia({ applyment_id: currentApplyment.value.id })
    mediaList.value = list || []
  } catch (e) { console.warn('load media failed', e); mediaList.value = [] }
}

async function refreshApplyment() {
  try {
    if (!currentApplyment.value) return
    const fresh = await getApplymentById(currentApplyment.value.id)
    if (fresh) currentApplyment.value = fresh
    // 根据后端真实状态更新（不再依赖模拟事件）
    if (fresh) {
      if (fresh.applyment_state === 'APPLYMENT_STATE_FINISHED') {
        status.value = 'approved'
        submitting.value = false
        saveStatusMeta('approved')
      } else if (fresh.applyment_state === 'APPLYMENT_STATE_REJECTED') {
        status.value = 'rejected'
        submitting.value = false
        rejectReason.value = _extractRejectReason(fresh) || fresh.applyment_state_msg || fresh.reject_reason || '被驳回'
        saveStatusMeta('rejected', rejectReason.value)
      } else if (fresh.applyment_state === 'APPLYMENT_STATE_AUDITING') {
        status.value = 'under_review'
      }
    }
    await loadApplymentMedia()
  } catch (e) { console.warn('refresh failed', e) }
}

function previewMediaItem(item) {
  try {
    const url = item && (item.url || item.file_url)
    if (url) uni.previewImage({ urls: [url], current: url })
  } catch (e) { console.warn(e) }
}

const statusText = computed(() => {
  if (status.value === 'pending') return '待提交'
  if (status.value === 'checking') return '自动校验中'
  if (status.value === 'under_review') return '人工复核中'
  if (status.value === 'submitted' || status.value === 'approved') return '已通过'
  if (status.value === 'rejected') return '已驳回'
  if (status.value === 'auto_rejected') return '自动驳回'
  return ''
})

// 允许从状态页返回编辑（保留数据）
function editAfterSubmit() {
  step.value = 1
}

// 保存审核状态到本地，用于展示
function saveStatusMeta(newStatus, reason, suggestions) {
  const meta = {
    status: newStatus,
    reason: reason || '',
    suggestions: suggestions || '',
    updated_at: new Date().toLocaleString()
  }
  uni.setStorageSync('cert_status_meta', meta)
  statusMetaRef.value = meta
}

const statusMetaRef = ref(uni.getStorageSync('cert_status_meta') || null)
const statusMeta = statusMetaRef
</script>


<style scoped>
@import "@/static/999/iconfont.css";

.cert-container {
  padding: 24rpx 0 40rpx;
  box-sizing: border-box;
}

.cert-form {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.form-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06);
}

.section-label {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 24rpx;
  padding-bottom: 16rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.section-label .optional {
  font-weight: 400;
  color: #999;
  font-size: 26rpx;
}

.form-item {
  margin-bottom: 28rpx;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-label {
  display: block;
  font-size: 26rpx;
  color: #666;
  margin-bottom: 12rpx;
}

.form-input {
  width: 100%;
  height: 88rpx;
  padding: 0 24rpx;
  background: #f8f9fa;
  border-radius: 16rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
  border: 2rpx solid transparent;
  transition: all 0.2s;
  text-align: center;
}

.form-input:focus {
  background: #fff;
  border-color: #3d6bff;
}

.placeholder {
  color: #bbb;
}

.picker-input.placeholder {
  color: #bbb;
}

/* 上传区域：统一 box-sizing，左右留白一致 */
.upload-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06);
  box-sizing: border-box;
}

.upload-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 8rpx;
}

.upload-hint {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-bottom: 12rpx;
}

.upload-requirement {
  text-align: center;
  margin-bottom: 24rpx;
}
.upload-requirement-text {
  font-size: 22rpx;
  color: #999;
}
.upload-requirement-red {
  color: #e64545;
  font-weight: 500;
}

/* 身份证两列：用 grid 等分，避免右偏 */
.upload-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32rpx;
  width: 100%;
  box-sizing: border-box;
}

/* 身份证照片：一个图片占一行，展示区域做大 */
.id-card-upload .id-card-row {
  display: flex;
  flex-direction: column;
  gap: 32rpx;
  grid-template-columns: unset;
}
.id-card-upload .id-card-row .upload-col {
  width: 100%;
}
.id-card-upload .id-card-row .upload-list {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 20rpx;
}
.id-card-upload .id-card-row .upload-box {
  width: 100%;
  height: 360rpx;
  min-height: 360rpx;
}
.id-card-upload .id-card-row .upload-box.add:not(.replace) {
  width: 100%;
  height: 360rpx;
  min-height: 360rpx;
}
.id-card-upload .id-card-row .upload-box.add.replace {
  width: 100%;
  height: 72rpx;
  min-height: 72rpx;
}
.id-card-upload .id-card-row .upload-col-label {
  font-size: 28rpx;
  margin-bottom: 16rpx;
}

/* 证照三列：用 grid 等分，左右留白一致 */
.upload-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 24rpx;
  width: 100%;
  box-sizing: border-box;
}

.upload-col {
  min-width: 0;
  box-sizing: border-box;
}

.upload-col-label {
  display: block;
  font-size: 26rpx;
  color: #666;
  margin-bottom: 12rpx;
}

.upload-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.upload-box {
  width: 160rpx;
  height: 160rpx;
  background: linear-gradient(135deg, #f8f9fa 0%, #f0f2f5 100%);
  border: 2rpx dashed #d0d5dd;
  border-radius: 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.upload-box.add {
  color: #3d6bff;
  border-color: #b8c8ff;
}

.upload-box.add:active {
  background: #e8eeff;
}

.upload-box.has-img {
  position: relative;
  padding: 0;
  overflow: hidden;
  border-style: solid;
  border-color: #e8e8e8;
}

.upload-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 14rpx;
}

.upload-remove {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  width: 44rpx;
  height: 44rpx;
  background: rgba(0,0,0,0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.upload-remove .iconfont {
  font-size: 24rpx;
  color: #fff;
}

.upload-icon {
  font-size: 48rpx !important;
  margin-bottom: 8rpx;
}

.upload-add-text {
  font-size: 22rpx;
  color: #3d6bff;
}

.upload-box.add.replace {
  width: 120rpx;
  height: 56rpx;
  padding: 0 16rpx;
}

.upload-box.add.replace .upload-add-text {
  font-size: 24rpx;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.upload-box.single {
  width: 100%;
  height: 200rpx;
}

.upload-single {
  margin-top: 20rpx;
}

.upload-single .form-label {
  margin-bottom: 12rpx;
}

.agent-card {
  margin-top: 0;
}

/* 操作按钮 - 与商品详情页底部按钮风格一致 */
.action-btns {
  display: flex;
  gap: 24rpx;
  margin-top: 48rpx;
  padding: 0 8rpx;
}

.action-btns .btn {
  flex: 1;
  height: 88rpx;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  font-weight: 600;
}

.btn-draft {
  background: #ff9800;
  color: #fff;
}

.btn-draft:active:not(.disabled) {
  background: #e68900;
}

.btn-submit {
  background: #ff4757;
  color: #fff;
}

.btn-submit:active:not(.disabled) {
  background: #e63e4d;
}

.btn-draft.disabled,
.btn-submit.disabled {
  opacity: 0.5;
}

/* 状态页 */
.status-box {
  padding: 40rpx;
  background: #fff;
  border-radius: 20rpx;
  margin-top: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06);
}

.status-actions {
  margin-top: 24rpx;
}

.status-actions .edit {
  background: #f5f6f8;
  border-radius: 48rpx;
  padding: 24rpx 32rpx;
  font-size: 28rpx;
  color: #3d6bff;
}

/* 角色选择 */
.role-select-page {
  padding: 40rpx 32rpx;
  display: flex;
  flex-direction: column;
  gap: 28rpx;
}

.role-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 40rpx 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.role-title {
  font-size: 34rpx;
  font-weight: bold;
  color: #333;
}

.role-desc {
  font-size: 26rpx;
  color: #666;
}

.role-tip {
  font-size: 24rpx;
  color: #999;
}

/* 店铺材料上传 */
.upload-card {
  margin-bottom: 24rpx;
}

.upload-title {
  font-size: 28rpx;
  color: #333;
  display: block;
}

.upload-hint {
  font-size: 22rpx;
  color: #999;
  display: block;
  margin-top: 6rpx;
}

.upload-row {
  display: flex;
  gap: 20rpx;
  margin-top: 16rpx;
}

.upload-card .upload-img {
  width: 100%;
  height: 100%;
}

.upload-plus {
  font-size: 56rpx;
  color: #bbb;
}
</style>
