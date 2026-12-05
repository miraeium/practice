import 'server-only';
import type { Answers, AxisScores } from '../scoring';
import { isSupabaseEnabled } from './env';
import { supabaseAdmin } from './supabase';

/** 결과 저장소 — 운영은 Supabase, 로컬 개발·테스트는 메모리 */
export interface StoredResult {
  id: string;
  publicId: string;
  answers: Answers;
  typeCode: string;
  axisScores: AxisScores;
  questionVersion: string;
  utmSource: string | null;
  /** 이메일 제출(리드 연결) 뒤에만 리포트 전문 공개 (PRD F-22) */
  reportUnlocked: boolean;
  createdAt: string;
}

export interface NewResult {
  publicId: string;
  answers: Answers;
  typeCode: string;
  axisScores: AxisScores;
  questionVersion: string;
  utmSource: string | null;
}

export interface LeadInput {
  publicId: string;
  name: string;
  email: string | null;
  phone: string | null;
  consentMarketing: boolean;
  consentConsult: boolean;
  consentSmsNotice: boolean;
  consentSmsMarketing: boolean;
  consentVersion: string;
  utmSource: string | null;
}

export interface LinkedLead {
  leadId: string;
  responseId: string;
  typeCode: string;
}

export interface EmailLog {
  leadId: string | null;
  responseId: string | null;
  kind: 'report' | 'marketing';
  attempt: number;
  status: 'sent' | 'failed' | 'skipped';
  providerMessageId: string | null;
  error: string | null;
}

/** 입력한 이메일과 번호가 서로 다른 기존 신청에 이미 쓰인 경우 */
export class ContactConflictError extends Error {
  constructor() {
    super('CONTACT_CONFLICT');
    this.name = 'ContactConflictError';
  }
}

/** Google 시트 동기화용 신청자 행 (D-26) — 연락·동의 관리에 필요한 칸만 */
export interface LeadExportRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  typeCode: string;
  consentMarketing: boolean;
  consentConsult: boolean;
  consentSmsNotice: boolean;
  consentSmsMarketing: boolean;
  emailUnsubscribedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResultStore {
  createResult(result: NewResult): Promise<void>;
  getResult(publicId: string): Promise<StoredResult | null>;
  /** 리드 upsert + 결과 연결. 결과가 없으면 null */
  upsertLeadAndLink(input: LeadInput): Promise<LinkedLead | null>;
  logEmail(log: EmailLog): Promise<void>;
  unsubscribe(leadId: string, channel?: 'email' | 'sms'): Promise<boolean>;
  /** 현재 남아 있는 신청자 전체(철회·삭제된 사람은 빠진다), 최신순 */
  listLeads(): Promise<LeadExportRow[]>;
}

// ───────────────────────────────────────────── 메모리 (로컬·테스트)
interface MemLead {
  id: string;
  name: string;
  typeCode: string;
  createdAt: string;
  updatedAt: string;
  email: string | null;
  phone: string | null;
  consentMarketing: boolean;
  consentConsult: boolean;
  consentSmsNotice: boolean;
  consentSmsMarketing: boolean;
  unsubscribedAt: string | null;
}
const g = globalThis as unknown as {
  __mcResults?: Map<string, StoredResult>;
  __mcLeads?: Map<string, MemLead>;
  __mcEmailLogs?: EmailLog[];
};
const results = () => (g.__mcResults ??= new Map());
const leads = () => (g.__mcLeads ??= new Map());
export const memoryEmailLogs = () => (g.__mcEmailLogs ??= []);

export const memoryStore: ResultStore = {
  async createResult(r) {
    results().set(r.publicId, { ...r, id: crypto.randomUUID(), reportUnlocked: false, createdAt: new Date().toISOString() });
  },
  async getResult(publicId) {
    return results().get(publicId) ?? null;
  },
  async upsertLeadAndLink(input) {
    const r = results().get(input.publicId);
    if (!r) return null;
    const email = input.email?.toLowerCase() ?? null;
    const all = [...leads().values()];
    const byEmail = email ? all.find((l) => l.email === email) : undefined;
    const byPhone = input.phone ? all.find((l) => l.phone === input.phone) : undefined;
    if (byEmail && byPhone && byEmail.id !== byPhone.id) throw new ContactConflictError();
    const lead: MemLead = byEmail ??
      byPhone ?? {
        id: crypto.randomUUID(),
        name: input.name,
        typeCode: r.typeCode,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        email: null,
        phone: null,
        consentMarketing: false,
        consentConsult: false,
        consentSmsNotice: false,
        consentSmsMarketing: false,
        unsubscribedAt: null,
      };
    lead.name = input.name;
    lead.typeCode = r.typeCode;
    lead.updatedAt = new Date().toISOString();
    if (email) {
      lead.email = email;
      lead.consentMarketing = input.consentMarketing;
      if (input.consentMarketing) lead.unsubscribedAt = null;
    }
    if (input.phone) {
      lead.phone = input.phone;
      lead.consentConsult = input.consentConsult;
      lead.consentSmsNotice = input.consentSmsNotice;
      lead.consentSmsMarketing = input.consentSmsMarketing;
    }
    leads().set(lead.id, lead);
    r.reportUnlocked = true;
    return { leadId: lead.id, responseId: r.id, typeCode: r.typeCode };
  },
  async logEmail(log) {
    memoryEmailLogs().push(log);
  },
  async unsubscribe(leadId, channel = 'email') {
    const l = leads().get(leadId);
    if (!l) return false;
    if (channel === 'email') {
      l.consentMarketing = false;
      l.unsubscribedAt ??= new Date().toISOString();
    } else {
      l.consentSmsMarketing = false;
      if (!l.consentConsult && !l.consentSmsNotice) l.phone = null;
      if (!l.email && !l.phone) leads().delete(leadId);
    }
    return true;
  },
  async listLeads() {
    return [...leads().values()]
      .map((l) => ({
        id: l.id,
        name: l.name,
        email: l.email,
        phone: l.phone,
        typeCode: l.typeCode,
        consentMarketing: l.consentMarketing,
        consentConsult: l.consentConsult,
        consentSmsNotice: l.consentSmsNotice,
        consentSmsMarketing: l.consentSmsMarketing,
        emailUnsubscribedAt: l.unsubscribedAt,
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
};

// ───────────────────────────────────────────── Supabase
interface ResponseRow {
  id: string;
  public_id: string;
  answers: Answers;
  type_code: string;
  axis_scores: AxisScores;
  question_version: string;
  utm_source: string | null;
  lead_id: string | null;
  created_at: string;
}

interface LeadRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  type_code: string;
  consent_marketing: boolean;
  consent_consult: boolean;
  consent_sms_notice: boolean;
  consent_sms_marketing: boolean;
  unsubscribed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const supabaseStore: ResultStore = {
  async createResult(r) {
    const { error } = await supabaseAdmin().from('responses').insert({
      public_id: r.publicId,
      answers: r.answers,
      type_code: r.typeCode,
      axis_scores: r.axisScores,
      question_version: r.questionVersion,
      utm_source: r.utmSource,
    });
    if (error) throw new Error(`결과 저장 실패: ${error.message}`);
  },
  async getResult(publicId) {
    const { data, error } = await supabaseAdmin()
      .from('responses')
      .select('id, public_id, answers, type_code, axis_scores, question_version, utm_source, lead_id, created_at')
      .eq('public_id', publicId)
      .maybeSingle<ResponseRow>();
    if (error) throw new Error(`결과 조회 실패: ${error.message}`);
    if (!data) return null;
    return {
      id: data.id,
      publicId: data.public_id,
      answers: data.answers,
      typeCode: data.type_code,
      axisScores: data.axis_scores,
      questionVersion: data.question_version,
      utmSource: data.utm_source,
      reportUnlocked: data.lead_id !== null,
      createdAt: data.created_at,
    };
  },
  async upsertLeadAndLink(input) {
    const { data, error } = await supabaseAdmin()
      .rpc('upsert_lead_and_link', {
        p_public_id: input.publicId,
        p_name: input.name,
        p_email: input.email,
        p_phone: input.phone,
        p_consent_marketing: input.consentMarketing,
        p_consent_consult: input.consentConsult,
        p_consent_sms_notice: input.consentSmsNotice,
        p_consent_sms_marketing: input.consentSmsMarketing,
        p_consent_version: input.consentVersion,
        p_utm_source: input.utmSource,
      })
      .maybeSingle<{ lead_id: string; response_id: string; type_code: string }>();
    if (error) {
      if (error.code === 'P0002') return null;
      if (error.code === '23505') throw new ContactConflictError();
      throw new Error(`리드 저장 실패: ${error.message}`);
    }
    if (!data) return null;
    return { leadId: data.lead_id, responseId: data.response_id, typeCode: data.type_code };
  },
  async logEmail(log) {
    const { error } = await supabaseAdmin().from('email_logs').insert({
      lead_id: log.leadId,
      response_id: log.responseId,
      kind: log.kind,
      attempt: log.attempt,
      status: log.status,
      provider_message_id: log.providerMessageId,
      error: log.error?.slice(0, 1000) ?? null,
    });
    if (error) console.error('email_logs 기록 실패', error.message);
  },
  async unsubscribe(leadId, channel = 'email') {
    const { data, error } = await supabaseAdmin().rpc('unsubscribe_lead', { p_lead_id: leadId, p_channel: channel });
    if (error) throw new Error(`수신거부 처리 실패: ${error.message}`);
    return data === true;
  },
  async listLeads() {
    const cols =
      'id, name, email, phone, type_code, consent_marketing, consent_consult, consent_sms_notice, consent_sms_marketing, unsubscribed_at, created_at, updated_at';
    const out: LeadExportRow[] = [];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabaseAdmin()
        .from('leads')
        .select(cols)
        .order('created_at', { ascending: false })
        .range(from, from + PAGE - 1)
        .returns<LeadRow[]>();
      if (error) throw new Error(`신청자 조회 실패: ${error.message}`);
      for (const r of data ?? []) {
        out.push({
          id: r.id,
          name: r.name,
          email: r.email,
          phone: r.phone,
          typeCode: r.type_code,
          consentMarketing: r.consent_marketing,
          consentConsult: r.consent_consult,
          consentSmsNotice: r.consent_sms_notice,
          consentSmsMarketing: r.consent_sms_marketing,
          emailUnsubscribedAt: r.unsubscribed_at,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        });
      }
      if (!data || data.length < PAGE) break;
    }
    return out;
  },
};

export function getStore(): ResultStore {
  if (isSupabaseEnabled()) return supabaseStore;
  if (process.env.NODE_ENV === 'production' && process.env.MONEYCODE_STORE !== 'memory') {
    throw new Error('운영 환경에는 Supabase 설정이 필요합니다');
  }
  return memoryStore;
}
