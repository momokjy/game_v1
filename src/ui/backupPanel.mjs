import { MAX_BACKUP_BYTES, SAVE_SLOT_LABELS, SLOT_ORDER, SaveBackupError, parseSaveBackup } from '../core/save.mjs';
import { normalizeLoadedState } from '../core/progression.mjs';

/**
 * 저장 백업 창. 저장 4칸을 파일 하나로 내보내고, 그 파일로 이 기기의 저장을 바꾼다.
 * 파일을 고르고 내려받는 일은 캔버스로 할 수 없어 HTML로 띄운다. 창이 떠 있는 동안 게임은 키를 받지 않는다.
 *
 * 불러오기는 타이틀에서만 한다. 게임 중에 바꾸면 곧바로 자동 저장이 불러온 칸을 덮어쓸 수 있어서다.
 * 백업 파일에 적힌 글(지역 이름 등)은 남이 만든 것일 수도 있어 textContent로만 넣는다.
 */

function formatPlayTime(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return h > 0 ? `${h}시간 ${m}분` : `${m}분`;
}

export function formatBackupTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 한 칸의 요약 한 줄. 빈 칸이면 null */
export function describeSlot(meta) {
  if (!meta) return null;
  const parts = [
    `${meta.leaderName || '카이엔'} Lv.${meta.leaderLevel || 1}`,
    meta.mapTitle || '에스텔리아',
    formatPlayTime(meta.playTimeSec),
  ];
  if (meta.cleared) parts.push('클리어');
  return parts.join(' · ');
}

/**
 * 이 기기에서 파일을 어떻게 내보낼지 고른다.
 * - android: 안드로이드 앱. 앱이 "저장할 곳" 창을 띄운다
 * - share: 아이폰·아이패드. 홈 화면 앱에서는 내려받기가 막히므로 공유 창의 [파일에 저장]을 쓴다
 * - download: 그 밖의 브라우저. 내려받기 폴더에 남는다
 */
export function pickExportRoute(env = globalThis) {
  const bridge = env?.EstelliaAndroid;
  if (bridge && typeof bridge.saveFile === 'function') return 'android';
  const nav = env?.navigator;
  const ua = String(nav?.userAgent || '');
  const ios = /iPad|iPhone|iPod/.test(ua) || (nav?.platform === 'MacIntel' && Number(nav?.maxTouchPoints) > 1);
  if (ios && typeof nav?.share === 'function') return 'share';
  return 'download';
}

export class SaveBackupPanel {
  constructor(saveManager, input = null, options = {}) {
    this.saveManager = saveManager;
    this.input = input;
    this.env = options.env || globalThis;
    this.doc = options.document !== undefined ? options.document : (this.env?.document || null);
    this.playSfx = typeof options.playSfx === 'function' ? options.playSfx : () => {};
    this.onImported = typeof options.onImported === 'function' ? options.onImported : () => {};
    this.root = null;
    this._open = false;
    this._allowImport = false;
    this._view = 'main'; // main | confirm | undo
    this._pending = null;
    this._status = '';
    this._statusBad = false;
    this._busy = false;
    this._els = {};
    this._returnFocus = null;
  }

  isOpen() {
    return this._open;
  }

  /** allowImport: 타이틀에서 열면 true. 게임 중에는 내보내기만 한다 */
  open({ allowImport = false } = {}) {
    if (!this.doc) return false;
    this._build();
    this._allowImport = Boolean(allowImport);
    this._view = 'main';
    this._pending = null;
    this._setStatus('');
    this._open = true;
    this.input?.setSuspended?.(true);
    this._returnFocus = this.doc.activeElement || null;
    this.root.hidden = false;
    this._render();
    this._focusFirst();
    return true;
  }

  close() {
    if (!this._open) return;
    this._open = false;
    this._pending = null;
    if (this.root) this.root.hidden = true;
    this.input?.setSuspended?.(false);
    try {
      this._returnFocus?.focus?.();
    } catch {
      // 돌아갈 곳이 없으면 그냥 둔다
    }
    this._returnFocus = null;
  }

  /** 안드로이드 뒤로 가기·Esc: 확인 단계면 처음 화면으로, 아니면 창을 닫는다 */
  back() {
    if (!this._open) return false;
    if (this._view !== 'main') {
      this._view = 'main';
      this._pending = null;
      this._setStatus('');
      this._render();
      this._focusFirst();
    } else {
      this.close();
    }
    this.playSfx('cancel');
    return true;
  }

  // ---------- 내보내기 ----------

  async exportNow() {
    if (this._busy) return 'busy';
    const out = this.saveManager.exportBackup();
    if (!out.count) {
      this._setStatus('내보낼 저장이 없습니다.', true);
      return 'empty';
    }
    const route = pickExportRoute(this.env);
    if (route === 'android') {
      this._setStatus('저장할 곳을 고른 뒤 [저장]을 누르세요.');
      try {
        this.env.EstelliaAndroid.saveFile(out.fileName, out.text);
      } catch {
        this._setStatus('파일을 만들지 못했습니다. 다시 해 보세요.', true);
        return 'error';
      }
      return 'android';
    }
    if (route === 'share') {
      const FileCtor = this.env.File;
      const file = typeof FileCtor === 'function' ? new FileCtor([out.text], out.fileName, { type: 'application/json' }) : null;
      const nav = this.env.navigator;
      if (file && (typeof nav.canShare !== 'function' || nav.canShare({ files: [file] }))) {
        this._busy = true;
        try {
          await nav.share({ files: [file], title: '저장 백업' });
          this._setStatus(`「${out.fileName}」을 보냈습니다. [파일에 저장]으로 남겼다면 파일 앱에서 찾을 수 있습니다.`);
          this.playSfx('confirm');
          return 'share';
        } catch (err) {
          if (err?.name === 'AbortError') {
            this._setStatus('내보내기를 그만두었습니다.');
            return 'abort';
          }
          // 공유가 안 되면 내려받기로 넘어간다
        } finally {
          this._busy = false;
        }
      }
    }
    return this._download(out);
  }

  _download(out) {
    const URLApi = this.env.URL;
    const BlobCtor = this.env.Blob;
    if (!this.doc || typeof BlobCtor !== 'function' || typeof URLApi?.createObjectURL !== 'function') {
      this._setStatus('이 브라우저에서는 파일을 내려받을 수 없습니다.', true);
      return 'error';
    }
    const url = URLApi.createObjectURL(new BlobCtor([out.text], { type: 'application/json' }));
    const a = this.doc.createElement('a');
    a.href = url;
    a.download = out.fileName;
    a.rel = 'noopener';
    a.style.display = 'none';
    this.doc.body.appendChild(a);
    a.click();
    a.remove();
    const later = typeof this.env.setTimeout === 'function' ? this.env.setTimeout.bind(this.env) : setTimeout;
    later(() => URLApi.revokeObjectURL?.(url), 60000);
    this._setStatus(`「${out.fileName}」을 내려받았습니다. 내려받기 폴더에서 찾을 수 있습니다.`);
    this.playSfx('confirm');
    return 'download';
  }

  /** 안드로이드 앱이 저장 결과를 알려 준다: saved | cancel | error */
  onNativeSaveResult(result) {
    if (result === 'saved') {
      this._setStatus('백업 파일을 저장했습니다.');
      this.playSfx('confirm');
    } else if (result === 'cancel') {
      this._setStatus('내보내기를 그만두었습니다.');
    } else {
      this._setStatus('파일을 저장하지 못했습니다. 다른 곳을 골라 다시 해 보세요.', true);
    }
  }

  // ---------- 불러오기 ----------

  pickFile() {
    if (!this._allowImport || this._busy) return false;
    const bridge = this.env?.EstelliaAndroid;
    if (bridge && typeof bridge.openFile === 'function') {
      this._setStatus('백업 파일을 고르세요.');
      try {
        bridge.openFile();
      } catch {
        this._setStatus('파일을 열지 못했습니다. 다시 해 보세요.', true);
        return false;
      }
      return true;
    }
    const input = this._els.file;
    if (!input) return false;
    input.value = '';
    input.click();
    return true;
  }

  async _onFileChosen(file) {
    if (!file) return;
    if (Number(file.size) > MAX_BACKUP_BYTES) {
      this._fail(new SaveBackupError('too_big', '파일이 너무 큽니다. 이 게임의 저장 백업 파일이 아닙니다.'));
      return;
    }
    this._busy = true;
    try {
      const text = typeof file.text === 'function' ? await file.text() : await this._readWithReader(file);
      this.receiveText(text);
    } catch {
      this._fail(new SaveBackupError('read', '파일을 읽지 못했습니다.'));
    } finally {
      this._busy = false;
    }
  }

  _readWithReader(file) {
    return new Promise((resolve, reject) => {
      const Reader = this.env.FileReader;
      if (typeof Reader !== 'function') {
        reject(new Error('no reader'));
        return;
      }
      const r = new Reader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => reject(r.error || new Error('read failed'));
      r.readAsText(file);
    });
  }

  /** 고른 파일의 글을 받아 확인 단계로 넘긴다. 안드로이드 앱도 이것으로 글을 넘긴다. null이면 고르기를 그만둔 것이다 */
  receiveText(text) {
    if (!this._open || !this._allowImport) return false;
    if (text === null || text === undefined) {
      this._setStatus('파일 고르기를 그만두었습니다.');
      return false;
    }
    try {
      this._pending = parseSaveBackup(String(text), { checkState: normalizeLoadedState });
    } catch (err) {
      this._fail(err);
      return false;
    }
    this._view = 'confirm';
    this._setStatus('');
    this._render();
    this._focusFirst();
    this.playSfx('cursor');
    return true;
  }

  confirmImport() {
    if (!this._pending) return false;
    try {
      this.saveManager.importBackup(this._pending);
    } catch (err) {
      this._fail(err);
      return false;
    }
    this._pending = null;
    this._view = 'main';
    this._setStatus('백업을 불러왔습니다. [이어하기]에서 이어 할 칸을 고르세요.');
    this.playSfx('confirm');
    this._render();
    this._focusFirst();
    this.onImported();
    return true;
  }

  askUndo() {
    if (!this._allowImport || !this.saveManager.hasUndo()) return false;
    this._view = 'undo';
    this._setStatus('');
    this._render();
    this._focusFirst();
    this.playSfx('cursor');
    return true;
  }

  confirmUndo() {
    const ok = this.saveManager.undoImport();
    this._view = 'main';
    if (ok) {
      this._setStatus('백업을 불러오기 전의 저장으로 되돌렸습니다.');
      this.playSfx('confirm');
      this.onImported();
    } else {
      this._setStatus('되돌리지 못했습니다.', true);
      this.playSfx('cancel');
    }
    this._render();
    this._focusFirst();
    return ok;
  }

  _fail(err) {
    const message = err instanceof SaveBackupError || err?.name === 'SaveBackupError' ? err.message : '파일을 불러오지 못했습니다.';
    this._pending = null;
    this._view = 'main';
    this._setStatus(message, true);
    this.playSfx('cancel');
    this._render();
  }

  // ---------- 화면 ----------

  _setStatus(text, bad = false) {
    this._status = text || '';
    this._statusBad = Boolean(bad && text);
    const el = this._els.status;
    if (el) {
      el.textContent = this._status;
      el.classList?.toggle?.('is-bad', this._statusBad);
    }
  }

  _el(tag, className = '', text = null) {
    const el = this.doc.createElement(tag);
    if (className) el.className = className;
    if (text !== null) el.textContent = text;
    return el;
  }

  _button(label, onClick, { primary = false, danger = false, disabled = false } = {}) {
    const b = this._el('button', `mini-pill-btn backup-btn${primary ? ' is-primary' : ''}${danger ? ' is-danger' : ''}`, label);
    b.type = 'button';
    b.disabled = Boolean(disabled);
    b.addEventListener('click', (e) => {
      e?.preventDefault?.();
      if (b.disabled) return;
      onClick();
    });
    return b;
  }

  _build() {
    if (this.root) return;
    const doc = this.doc;
    const root = this._el('div', 'ios-fs-modal backup-modal');
    root.id = 'backup-modal';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'backup-title');
    root.hidden = true;
    const card = this._el('div', 'ios-fs-card backup-card');
    const title = this._el('h2', '', '저장 백업');
    title.id = 'backup-title';
    const body = this._el('div', 'backup-body');
    const status = this._el('p', 'backup-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const actions = this._el('div', 'backup-actions');
    const file = this._el('input', 'backup-file');
    file.type = 'file';
    file.accept = '.json,application/json,text/plain';
    file.hidden = true;
    file.tabIndex = -1;
    file.addEventListener('change', () => {
      const chosen = file.files && file.files[0];
      if (chosen) this._onFileChosen(chosen);
    });
    card.appendChild(title);
    card.appendChild(body);
    card.appendChild(status);
    card.appendChild(actions);
    card.appendChild(file);
    root.appendChild(card);
    // 창 안의 키는 게임으로 넘기지 않는다. Esc는 한 단계 뒤로
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault?.();
        this.back();
      }
      e.stopPropagation?.();
    });
    // 창 바깥 어두운 곳을 누르면 처음 화면에서만 닫는다(확인 단계에서 실수로 닫히지 않게)
    root.addEventListener('click', (e) => {
      if (e.target === root && this._view === 'main') this.back();
    });
    (doc.body || doc.documentElement).appendChild(root);
    this.root = root;
    this._els = { title, body, status, actions, file };
  }

  _slotList(slotsMeta, emptyText = '빈 칸') {
    const list = this._el('ul', 'backup-slots');
    for (const slotId of SLOT_ORDER) {
      const meta = slotsMeta[slotId] || null;
      const li = this._el('li', meta ? 'backup-slot' : 'backup-slot is-empty');
      li.appendChild(this._el('span', 'backup-slot-name', SAVE_SLOT_LABELS[slotId]));
      const line = describeSlot(meta);
      li.appendChild(this._el('span', 'backup-slot-desc', line || emptyText));
      if (meta?.savedAt) li.appendChild(this._el('span', 'backup-slot-time', formatBackupTime(meta.savedAt)));
      list.appendChild(li);
    }
    return list;
  }

  _deviceSlotsMeta() {
    const out = {};
    for (const s of this.saveManager.listSlots()) out[s.slotId] = s.meta;
    return out;
  }

  _render() {
    if (!this.root) return;
    const { title, body, actions } = this._els;
    body.textContent = '';
    actions.textContent = '';

    if (this._view === 'confirm' && this._pending) {
      title.textContent = '이 백업으로 바꿀까요?';
      const when = formatBackupTime(this._pending.exportedAt);
      body.appendChild(this._el('p', 'backup-lead', when ? `${when}에 내보낸 백업입니다.` : '고른 백업 파일입니다.'));
      body.appendChild(this._slotList(this._pending.slots));
      body.appendChild(this._el('p', 'backup-warn', '이 기기의 저장 4칸이 모두 이 백업의 것으로 바뀝니다. 지금 저장은 [되돌리기]로 한 번 되살릴 수 있습니다.'));
      actions.appendChild(this._button('그만두기', () => this.back()));
      actions.appendChild(this._button('이 백업으로 바꾸기', () => this.confirmImport(), { primary: true, danger: true }));
      return;
    }

    if (this._view === 'undo') {
      title.textContent = '불러오기 전으로 되돌릴까요?';
      const info = this.saveManager.getUndoInfo();
      const when = formatBackupTime(info?.savedAt);
      body.appendChild(this._el('p', 'backup-lead', when ? `${when}에 백업을 불러오기 직전의 저장 4칸으로 되돌립니다.` : '백업을 불러오기 직전의 저장 4칸으로 되돌립니다.'));
      body.appendChild(this._el('p', 'backup-warn', '그 뒤에 저장한 진행은 사라집니다. 되돌리기는 한 번만 할 수 있습니다.'));
      actions.appendChild(this._button('그만두기', () => this.back()));
      actions.appendChild(this._button('되돌리기', () => this.confirmUndo(), { primary: true, danger: true }));
      return;
    }

    title.textContent = '저장 백업';
    body.appendChild(this._el('p', 'backup-lead', '저장 4칸(자동 저장, 슬롯 1~3)을 파일 하나로 내보냅니다. 앱을 지우거나 기기를 바꾸기 전에 내보내 두면, 그 파일로 진행을 되살릴 수 있습니다.'));
    body.appendChild(this._el('p', 'backup-sub', '이 기기의 저장'));
    const meta = this._deviceSlotsMeta();
    body.appendChild(this._slotList(meta));
    const hasAny = SLOT_ORDER.some((id) => meta[id]);
    if (!this._allowImport) {
      body.appendChild(this._el('p', 'backup-note', '백업 파일에서 불러오기는 타이틀 화면의 [저장 백업]에서 할 수 있습니다.'));
    }
    actions.appendChild(this._button('파일로 내보내기', () => this.exportNow(), { primary: true, disabled: !hasAny }));
    if (this._allowImport) {
      actions.appendChild(this._button('파일에서 불러오기', () => this.pickFile()));
      if (this.saveManager.hasUndo()) actions.appendChild(this._button('되돌리기', () => this.askUndo()));
    }
    actions.appendChild(this._button('닫기', () => this.back()));
  }

  _focusFirst() {
    const buttons = this._els.actions?.querySelectorAll?.('button:not([disabled])');
    const first = buttons && buttons[0];
    try {
      first?.focus?.();
    } catch {
      // 포커스를 못 옮겨도 단추는 누를 수 있다
    }
  }
}
