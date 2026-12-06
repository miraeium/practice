/**
 * 머니ID 신청자 → Google 시트 자동 동기화 (D-26)
 *
 * 동작
 *  - 머니ID 서버의 읽기 전용 주소(/api/export/leads)에서 신청자 명단을 받아 '신청자' 시트를 통째로 다시 씁니다.
 *  - 철회·삭제된 사람은 다음 동기화 때 시트에서도 사라집니다(DB와 같은 상태 유지).
 *  - 오른쪽 '연락상태'·'메모' 칸은 운영자가 직접 적는 칸으로, ID 기준으로 보존됩니다.
 *    (그 사람이 동의를 철회해 명단에서 빠지면 메모도 함께 지워집니다.)
 *  - 서버 응답이 실패하면 시트를 지우지 않고 그대로 둡니다.
 *
 * 보안
 *  - 토큰은 코드에 적지 않고 '스크립트 속성'에만 저장합니다(메뉴 > 머니ID > 토큰 설정).
 *  - Supabase 비밀키는 이 스크립트에 넣지 않습니다.
 *  - 이 스프레드시트는 개인정보가 담기므로 다른 사람과 공유하지 마세요.
 */

const CONFIG = {
  DEFAULT_URL: 'https://moneyid.miraeium.com/api/export/leads',
  LEGACY_URL: 'https://moneycode.miraeium.com/api/export/leads', // D-29 전환 기간 대비
  SHEET: '신청자',
  INTERVAL_MINUTES: 15, // 1, 5, 10, 15, 30 중 하나
  TZ: 'Asia/Seoul',
};

// 서버가 채우는 칸(이 순서대로 씀) + 운영자 칸(보존)
const DATA_HEADERS = [
  '신청일시',
  '이름',
  '휴대폰 번호',
  '이메일',
  '진단 유형',
  '1:1 재무상담 연락 동의',
  '서비스 알림 문자 동의',
  '광고 문자 수신 동의',
  '이메일 광고 수신 동의',
  '최근 수정일시',
  '관리번호(ID)',
];
const MANUAL_HEADERS = ['연락상태', '메모'];
const ID_COL = DATA_HEADERS.indexOf('관리번호(ID)'); // 0부터

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('머니ID')
    .addItem('지금 동기화', 'syncLeads')
    .addSeparator()
    .addItem(`자동 동기화 켜기 (${CONFIG.INTERVAL_MINUTES}분마다)`, 'enableAutoSync')
    .addItem('자동 동기화 끄기', 'disableAutoSync')
    .addSeparator()
    .addItem('토큰 설정', 'setToken')
    .addItem('주소 설정(기본값이면 건너뛰기)', 'setUrl')
    .addToUi();
}

function setToken() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('머니ID 토큰 설정', 'Vercel에 넣은 SHEETS_EXPORT_TOKEN 값을 그대로 붙여넣으세요.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const token = r.getResponseText().trim();
  if (token.length < 32) return ui.alert('토큰은 32자 이상이어야 해요. 다시 확인해 주세요.');
  PropertiesService.getScriptProperties().setProperty('MONEYID_EXPORT_TOKEN', token);
  PropertiesService.getScriptProperties().deleteProperty('MONEYCODE_EXPORT_TOKEN');
  ui.alert('저장했어요. 메뉴 > 머니ID > 지금 동기화 를 눌러 확인해 보세요.');
}

function setUrl() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('내보내기 주소', `비워 두면 기본값을 씁니다:\n${CONFIG.DEFAULT_URL}`, ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const url = r.getResponseText().trim();
  const props = PropertiesService.getScriptProperties();
  props.deleteProperty('MONEYCODE_EXPORT_URL'); // 옛 이름 정리(D-29)
  if (url) props.setProperty('MONEYID_EXPORT_URL', url);
  else props.deleteProperty('MONEYID_EXPORT_URL');
  ui.alert('저장했어요.');
}

function enableAutoSync() {
  disableAutoSync(true);
  ScriptApp.newTrigger('syncLeads').timeBased().everyMinutes(CONFIG.INTERVAL_MINUTES).create();
  syncLeads();
  SpreadsheetApp.getUi().alert(`${CONFIG.INTERVAL_MINUTES}분마다 자동으로 동기화해요.`);
}

function disableAutoSync(silent) {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'syncLeads')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  if (silent !== true) SpreadsheetApp.getUi().alert('자동 동기화를 껐어요.');
}

function syncLeads() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    // 옛 이름으로 저장된 토큰은 새 이름으로 한 번 옮기고 옛 속성은 지운다(D-29)
    const legacyToken = props.getProperty('MONEYCODE_EXPORT_TOKEN');
    if (legacyToken && !props.getProperty('MONEYID_EXPORT_TOKEN')) props.setProperty('MONEYID_EXPORT_TOKEN', legacyToken);
    if (legacyToken) props.deleteProperty('MONEYCODE_EXPORT_TOKEN');
    props.deleteProperty('MONEYCODE_EXPORT_URL');
    const token = props.getProperty('MONEYID_EXPORT_TOKEN');
    const url = props.getProperty('MONEYID_EXPORT_URL') || CONFIG.DEFAULT_URL;
    const ss = SpreadsheetApp.getActive();
    if (!token) return status_(ss, '토큰이 없어요: 메뉴 > 머니ID > 토큰 설정', true);

    let res = fetch_(url, token);
    // 새 주소 연결 전(DNS 미설정)이면 옛 주소로 한 번 더 시도 — 주소 전환(D-29)이 끝나면 지워도 됨
    if ((!res || res.getResponseCode() !== 200) && url === CONFIG.DEFAULT_URL) res = fetch_(CONFIG.LEGACY_URL, token) || res;
    if (!res) return status_(ss, '동기화 실패: 서버에 연결하지 못했어요. 시트는 그대로 두었어요.', true);
    const code = res.getResponseCode();
    if (code !== 200) {
      const why = code === 401 ? '토큰이 맞지 않아요' : code === 404 ? '서버에 토큰이 설정되지 않았어요(Vercel 확인)' : `서버 응답 ${code}`;
      return status_(ss, `동기화 실패: ${why}. 시트는 그대로 두었어요.`, true);
    }
    const body = JSON.parse(res.getContentText());
    if (!body || !Array.isArray(body.rows)) return status_(ss, '동기화 실패: 응답 형식이 달라요. 시트는 그대로 두었어요.', true);

    const sheet = ss.getSheetByName(CONFIG.SHEET) || ss.insertSheet(CONFIG.SHEET, 0);
    const width = DATA_HEADERS.length + MANUAL_HEADERS.length;

    // 운영자 칸(연락상태·메모) 보존: ID → [값들]
    const manual = {};
    const last = sheet.getLastRow();
    if (last > 1) {
      const old = sheet.getRange(2, 1, last - 1, width).getValues();
      old.forEach((r) => {
        const id = r[ID_COL];
        if (id) manual[id] = r.slice(DATA_HEADERS.length);
      });
    }

    const rows = body.rows.map((r) =>
      [
        kst_(r.createdAt),
        r.name,
        phone_(r.phone),
        r.email || '',
        r.typeCode,
        yn_(r.consentConsult),
        yn_(r.consentSmsNotice),
        yn_(r.consentSmsMarketing),
        r.emailUnsubscribedAt ? '수신거부' : yn_(r.consentMarketing),
        kst_(r.updatedAt),
        r.id,
      ]
        .map(text_)
        .concat(manual[r.id] || MANUAL_HEADERS.map(() => '')),
    );

    sheet.clearContents();
    sheet.getRange(1, 1, 1, width).setValues([DATA_HEADERS.concat(MANUAL_HEADERS)]).setFontWeight('bold').setBackground('#1B2A4E').setFontColor('#FFFFFF');
    if (rows.length) {
      const range = sheet.getRange(2, 1, rows.length, width);
      sheet.getRange(2, 1, rows.length, DATA_HEADERS.length).setNumberFormat('@'); // 휴대폰 앞자리 0 보존, 수식 해석 방지
      range.setValues(rows);
    }
    sheet.setFrozenRows(1);
    writeGuide_(ss);
    status_(ss, `동기화 완료 · ${rows.length}명 · ${kst_(new Date().toISOString())}`, false);
  } catch (e) {
    status_(SpreadsheetApp.getActive(), `동기화 오류: ${e && e.message ? e.message : e}. 시트는 그대로 두었어요.`, true);
  } finally {
    lock.releaseLock();
  }
}

// ── 도우미
function fetch_(url, token) {
  try {
    return UrlFetchApp.fetch(url, { method: 'get', headers: { Authorization: `Bearer ${token}` }, muteHttpExceptions: true, followRedirects: false });
  } catch (e) {
    console.error(`연결 실패: ${url}`);
    return null;
  }
}
function kst_(iso) {
  return iso ? Utilities.formatDate(new Date(iso), CONFIG.TZ, 'yyyy-MM-dd HH:mm') : '';
}
function yn_(v) {
  return v ? '동의' : '미동의';
}
function phone_(p) {
  if (!p) return '';
  return p.length === 11 ? `${p.slice(0, 3)}-${p.slice(3, 7)}-${p.slice(7)}` : `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;
}
/** 이름 등 사용자가 입력한 값이 = + - @ 로 시작하면 수식으로 실행되지 않게 막는다 */
function text_(v) {
  const s = v == null ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}
function status_(ss, message, isError) {
  const sheet = ss.getSheetByName('동기화 기록') || ss.insertSheet('동기화 기록');
  sheet.getRange('A1').setValue('마지막 결과');
  sheet.getRange('B1').setValue(message).setFontColor(isError ? '#B42318' : '#1B2A4E');
  if (isError) console.error(message);
}

/** '항목 안내' 시트: 시트 칸 ↔ 개인정보 수집 항목·동의 문구 ↔ DB(Supabase) 칸 이름 대조표 */
const GUIDE = [
  ['시트 칸', '뜻 (수집 항목·동의 내용)', '필수/선택', 'DB 칸 이름(Supabase leads)'],
  ['신청일시', '리포트·상담을 신청한 시각(한국 시간)', '-', 'created_at'],
  ['이름', '신청자가 적은 이름', '필수', 'name'],
  ['휴대폰 번호', '선택 입력. 아래 3가지 중 동의한 목적으로만 연락 가능', '선택', 'phone'],
  ['이메일', '리포트를 받을 주소', '리포트 신청 시 필수', 'email'],
  ['진단 유형', '진단 결과 코드(예: CDLB-G)', '-', 'type_code'],
  ['1:1 재무상담 연락 동의', '상담 안내 전화·문자, 상담 중 보험 등 금융상품 안내·권유. 밤 9시~아침 8시 연락 금지', '선택', 'consent_consult'],
  ['서비스 알림 문자 동의', '리포트 링크·재검사 안내 등 알림 문자(광고 아님)', '선택', 'consent_sms_notice'],
  ['광고 문자 수신 동의', '강의·이벤트 소식 문자. 문자 앞에 (광고) 표기, 밤 9시~아침 8시 발송 금지', '선택', 'consent_sms_marketing'],
  ['이메일 광고 수신 동의', '강의·이벤트 소식 메일. 수신거부 시 \'수신거부\'로 표시', '선택', 'consent_marketing / unsubscribed_at'],
  ['최근 수정일시', '신청 내용·동의가 마지막으로 바뀐 시각', '-', 'updated_at'],
  ['관리번호(ID)', '사람마다 붙는 고유 번호. 메모 보존에 쓰이니 지우지 마세요', '-', 'id'],
  ['연락상태 · 메모', '운영자가 직접 적는 칸(DB에는 없음). 동기화해도 유지', '-', '(없음)'],
  ['※ 공통', '개인정보 수집·이용(필수)과 만 14세 이상 확인(필수)에 모두 동의한 사람만 명단에 들어옵니다. 보유 기간: 2년 또는 동의 철회 시까지', '', 'consent_privacy · age_confirmed'],
];
function writeGuide_(ss) {
  const sheet = ss.getSheetByName('항목 안내') || ss.insertSheet('항목 안내');
  sheet.clearContents();
  sheet.getRange(1, 1, GUIDE.length, GUIDE[0].length).setValues(GUIDE);
  sheet.getRange(1, 1, 1, GUIDE[0].length).setFontWeight('bold').setBackground('#1B2A4E').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
}
