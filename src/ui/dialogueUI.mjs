import { DISPLAY_WIDTH, DISPLAY_HEIGHT } from '../core/constants.mjs';
import { DIALOGUES } from '../data/dialogues.mjs';
import {
  FONT_FAMILY,
  THEME_COLORS,
  ButtonRegistry,
  drawWindow,
  drawBevelButton,
  drawBadgePill,
  drawPortraitBox,
  drawGothicFiligree,
  drawCrestRibbon,
  drawTextShadow,
  wrapKoreanText,
  byInput,
} from './uiTheme.mjs';

const BOX_X = 64;
const BOX_Y = 492;
const BOX_W = 1152;
const BOX_H = 204;
const PORTRAIT_SIZE = 152;
const PORTRAIT_X = 92;
const PORTRAIT_Y = 518;
const TEXT_X = PORTRAIT_X + PORTRAIT_SIZE + 28;
const TEXT_Y = BOX_Y + 50;
const TEXT_MAX_W = BOX_X + BOX_W - TEXT_X - 34;
const MINI_Y = BOX_Y + BOX_H - 32;

const SPEAKER_ACCENTS = Object.freeze({
  kaien: '#e86a5e',
  seria: '#f2d16b',
  raven: '#a58cff',
  aira: '#6ee09a',
  valen: '#e64566',
  greg: '#d4a359',
  npc_guild: '#d4a359',
  npc_smith: '#e0884a',
  npc_blacksmith: '#e0884a',
  npc_merchant: '#7fd48a',
  npc_priest: '#f4e6a0',
  npc_elder: '#8fcf9a',
  npc_girl: '#8cc4ff',
  npc_villager_f: '#8cc4ff',
  npc_guard: '#9ab6e0',
  npc_bard: '#9fdc7a',
  statue_goddess: '#e8f0ff',
  goddess_statue: '#e8f0ff',
  bandit_scout: '#e0604a',
  cult_captain: '#e64566',
  boss_valen: '#e64566',
  boss_corrupted_treant: '#d86adf',
});

function resolvePortrait(renderer, portraitId) {
  if (!portraitId || !renderer) return null;
  if (typeof renderer.getPortraitImage === 'function') {
    const img = renderer.getPortraitImage(portraitId);
    if (img) return img;
  }
  if (typeof renderer.getPortrait === 'function') {
    const img = renderer.getPortrait(portraitId);
    if (img) return img;
  }
  if (renderer.portraits && renderer.portraits[portraitId]) {
    return renderer.portraits[portraitId];
  }
  return null;
}

function normalizeSteps(rawDialogue) {
  if (!rawDialogue) return [];
  if (Array.isArray(rawDialogue)) return rawDialogue;
  if (Array.isArray(rawDialogue.steps)) return rawDialogue.steps;
  if (Array.isArray(rawDialogue.lines)) return rawDialogue.lines;
  return [];
}

export class DialogueUI {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.active = false;
    this.dialogueId = null;
    this.steps = [];
    this.stepIndex = 0;
    this.callbacks = {};
    this.revealedChars = 0;
    this.charsPerSec = 52;
    this.selectedChoice = 0;
    this.elapsed = 0;
    this.autoMode = false;
    this.autoTimer = 0;
    this.buttons = new ButtonRegistry();
    this.lastResult = null;
    this._enteredStepIndex = -1;
  }

  setSoundEngine(soundEngine) {
    this.soundEngine = soundEngine;
  }

  _playSfx(id) {
    if (this.soundEngine && typeof this.soundEngine.playSfx === 'function') {
      this.soundEngine.playSfx(id);
    }
  }

  start(dialogueId, callbacks = {}) {
    const raw = typeof dialogueId === 'object' && dialogueId !== null
      ? dialogueId
      : DIALOGUES?.[dialogueId];
    const steps = normalizeSteps(raw);

    this.callbacks = callbacks || {};
    this.dialogueId = typeof dialogueId === 'string' ? dialogueId : (raw?.id || null);
    this.steps = steps;
    this.stepIndex = 0;
    this.revealedChars = 0;
    this.selectedChoice = 0;
    this.elapsed = 0;
    this.autoTimer = 0;
    this.lastResult = null;
    this._enteredStepIndex = -1;
    this.buttons.clear();

    if (steps.length === 0) {
      this.active = false;
      this.callbacks.onComplete?.(null);
      return false;
    }

    this.active = true;
    this._enterCurrentStep();
    return true;
  }

  isActive() {
    return this.active;
  }

  getCurrentStep() {
    if (!this.active || this.stepIndex < 0 || this.stepIndex >= this.steps.length) {
      return null;
    }
    return this.steps[this.stepIndex];
  }

  isTextComplete() {
    const step = this.getCurrentStep();
    if (!step) return true;
    const text = String(step.text ?? '');
    return Math.floor(this.revealedChars) >= text.length;
  }

  _enterCurrentStep() {
    const step = this.getCurrentStep();
    if (!step) return;
    const text = String(step.text ?? '');
    this.revealedChars = step.instant ? text.length : 0;
    this.selectedChoice = 0;
    this.autoTimer = 0;
    this._syncButtons();

    if (this._enteredStepIndex !== this.stepIndex) {
      this._enteredStepIndex = this.stepIndex;
      if (step.onEnter && this.callbacks.onAction) {
        this.callbacks.onAction(step.onEnter, step);
      }
    }
  }

  _getChoiceModalLayout(choices) {
    const count = choices.length;
    const textW = Math.max(...choices.map((c) => [...String(c.label || c.text || '')].reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2000 ? 18 : 9.5), 0)));
    const btnW = Math.round(Math.min(640, Math.max(360, textW + 46)));
    const btnH = 44;
    const gap = 8;
    const padX = 18;
    const padY = 18;
    const w = btnW + padX * 2;
    const h = padY * 2 + count * btnH + Math.max(0, count - 1) * gap;
    const x = BOX_X + BOX_W - w - 16;
    const y = BOX_Y - h - 22;
    return { x, y, w, h, btnW, btnH, gap, padX, padY };
  }

  _skipLinearSteps() {
    let guard = 0;
    while (this.active && guard < 120) {
      guard += 1;
      const step = this.getCurrentStep();
      if (!step) {
        this._finishDialogue();
        return;
      }
      const choices = Array.isArray(step.choices) ? step.choices : [];
      if (choices.length > 0) {
        this.revealedChars = String(step.text ?? '').length;
        return;
      }
      this.revealedChars = String(step.text ?? '').length;
      this._advanceOrComplete();
      const nextStep = this.getCurrentStep();
      if (nextStep && Array.isArray(nextStep.choices) && nextStep.choices.length > 0) {
        this.revealedChars = String(nextStep.text ?? '').length;
        return;
      }
    }
  }

  _syncButtons() {
    this.buttons.clear();
    const step = this.getCurrentStep();
    if (!step) return;

    const choices = Array.isArray(step.choices) ? step.choices : [];
    if (choices.length > 0) {
      const layout = this._getChoiceModalLayout(choices);
      choices.forEach((choice, idx) => {
        this.buttons.register({
          id: `dialogue_choice_${idx}`,
          x: layout.x + layout.padX,
          y: layout.y + layout.padY + idx * (layout.btnH + layout.gap),
          w: layout.btnW,
          h: layout.btnH,
          disabled: Boolean(choice.disabled),
          data: { index: idx, choice },
          onClick: () => {
            this.selectedChoice = idx;
            this._selectChoice(idx);
          },
        });
      });
    } else {
      this.buttons.register({
        id: 'dialogue_advance_box',
        x: BOX_X,
        y: BOX_Y,
        w: BOX_W,
        h: BOX_H,
        onClick: () => {
          this._advanceOrComplete();
        },
      });
      this.buttons.register({
        id: 'dialogue_auto',
        x: TEXT_X,
        y: MINI_Y,
        w: 68,
        h: 22,
        onClick: () => {
          this._playSfx('cursor');
          this.autoMode = !this.autoMode;
          this.autoTimer = 0;
        },
      });
      this.buttons.register({
        id: 'dialogue_skip',
        x: TEXT_X + 76,
        y: MINI_Y,
        w: 68,
        h: 22,
        onClick: () => {
          this._playSfx('confirm');
          this._skipLinearSteps();
        },
      });
      this.buttons.register({
        id: 'dialogue_next',
        x: TEXT_X + 152,
        y: MINI_Y,
        w: 84,
        h: 22,
        onClick: () => {
          this._advanceOrComplete();
        },
      });
    }
  }

  _finishDialogue() {
    const cb = this.callbacks;
    const result = this.lastResult;
    this.active = false;
    this.autoMode = false;
    this.autoTimer = 0;
    this.buttons.clear();
    cb.onComplete?.(result);
  }

  _advanceOrComplete() {
    const step = this.getCurrentStep();
    if (!step) {
      this._finishDialogue();
      return;
    }

    if (!this.isTextComplete()) {
      this.revealedChars = String(step.text ?? '').length;
      return;
    }

    this._playSfx('confirm');
    if (step.action && this.callbacks.onAction) {
      this.callbacks.onAction(step.action, step);
    }

    if (step.nextDialogueId) {
      this.start(step.nextDialogueId, this.callbacks);
      return;
    }

    if (typeof step.next === 'number' && step.next >= 0 && step.next < this.steps.length) {
      this.stepIndex = step.next;
      this._enterCurrentStep();
      return;
    }

    this.stepIndex += 1;
    if (this.stepIndex >= this.steps.length) {
      this._finishDialogue();
    } else {
      this._enterCurrentStep();
    }
  }

  _selectChoice(idx) {
    const step = this.getCurrentStep();
    if (!step || !Array.isArray(step.choices) || !step.choices[idx]) return;
    const choice = step.choices[idx];
    if (choice.disabled) return;

    if (!this.isTextComplete()) {
      this.revealedChars = String(step.text ?? '').length;
    }

    this._playSfx('confirm');
    this.lastResult = choice;

    if (choice.action && this.callbacks.onAction) {
      this.callbacks.onAction(choice.action, choice, step);
    }

    if (!this.active) return;

    const nextId = choice.nextDialogueId || choice.nextDialogue;
    if (nextId) {
      this.start(nextId, this.callbacks);
      return;
    }

    if (typeof choice.next === 'number' && choice.next >= 0 && choice.next < this.steps.length) {
      this.stepIndex = choice.next;
      this._enterCurrentStep();
      return;
    }

    if (typeof choice.next === 'string') {
      const targetIdx = this.steps.findIndex((s) => s.id === choice.next);
      if (targetIdx >= 0) {
        this.stepIndex = targetIdx;
        this._enterCurrentStep();
        return;
      }
    }

    if (choice.close) {
      this._finishDialogue();
      return;
    }

    this.stepIndex += 1;
    if (this.stepIndex >= this.steps.length) {
      this._finishDialogue();
    } else {
      this._enterCurrentStep();
    }
  }

  update(dt, input) {
    if (!this.active) return;
    const step = this.getCurrentStep();
    if (!step) {
      this._finishDialogue();
      return;
    }

    this.elapsed += dt || 0;
    const fullText = String(step.text ?? '');
    if (this.revealedChars < fullText.length) {
      this.revealedChars = Math.min(fullText.length, this.revealedChars + (dt || 0) * this.charsPerSec);
    }

    const choices = Array.isArray(step.choices) ? step.choices : [];
    if (this.autoMode && choices.length === 0 && this.isTextComplete()) {
      this.autoTimer += dt || 0;
      if (this.autoTimer >= 1.6) {
        this.autoTimer = 0;
        this._advanceOrComplete();
        return;
      }
    }

    this._syncButtons();

    if (!input) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;

    if (choices.length > 0 && input.mouse?.inside) {
      const hovered = this.buttons.hitTest(mx, my);
      if (hovered && hovered.data && typeof hovered.data.index === 'number') {
        if (this.selectedChoice !== hovered.data.index) {
          this.selectedChoice = hovered.data.index;
          this._playSfx('cursor');
        }
      }
    }

    if (input.mouse?.justClicked) {
      if (!this.isTextComplete() && choices.length === 0) {
        const hit = this.buttons.hitTest(mx, my);
        if (hit && (hit.id === 'dialogue_auto' || hit.id === 'dialogue_skip')) {
          this.buttons.clickAt(mx, my);
          return;
        }
        this.revealedChars = fullText.length;
        return;
      }
      const clicked = this.buttons.clickAt(mx, my);
      if (!clicked && choices.length === 0) {
        this._advanceOrComplete();
      }
      return;
    }

    if (choices.length > 0) {
      const dir = input.getDirPressed?.();
      if (dir === 'up') {
        this.selectedChoice = (this.selectedChoice - 1 + choices.length) % choices.length;
        this._playSfx('cursor');
        return;
      }
      if (dir === 'down') {
        this.selectedChoice = (this.selectedChoice + 1) % choices.length;
        this._playSfx('cursor');
        return;
      }
      if (input.isConfirmPressed?.()) {
        if (!this.isTextComplete()) {
          this.revealedChars = fullText.length;
        } else {
          this._selectChoice(this.selectedChoice);
        }
        return;
      }
      if (input.isCancelPressed?.()) {
        if (!this.isTextComplete()) {
          this.revealedChars = fullText.length;
        } else {
          const cancelIdx = choices.findIndex(
            (c) => c.isCancel || c.close || /닫기|취소|그만|떠난다|돌아간다/.test(String(c.label || c.text || '')),
          );
          if (cancelIdx >= 0) {
            this._playSfx('cancel');
            this._selectChoice(cancelIdx);
          }
        }
      }
      return;
    }

    if (input.isConfirmPressed?.() || input.isCancelPressed?.()) {
      this._advanceOrComplete();
    }
  }

  render(ctx, renderer = null) {
    if (!this.active || !ctx) return;
    const step = this.getCurrentStep();
    if (!step) return;

    this._syncButtons();
    ctx.save();

    // Warm dark obsidian vignette behind dialogue console
    ctx.fillStyle = 'rgba(10, 4, 3, 0.34)';
    ctx.fillRect(0, BOX_Y - 26, DISPLAY_WIDTH, DISPLAY_HEIGHT - (BOX_Y - 26));

    // Main ornate LoH4 antique-bronze & mahogany dialogue console + gothic filigree
    drawWindow(ctx, BOX_X, BOX_Y, BOX_W, BOX_H, { alpha: 0.96, filigree: true });
    drawGothicFiligree(ctx, BOX_X, BOX_Y, BOX_W, BOX_H);

    // Sculpted bronze-and-crimson crest ribbon resting along top border
    drawCrestRibbon(ctx, 640, 488, 360, '홍연의 성흔 · ESTELLIA');

    // Antique-bronze gold-trimmed bust frame on left (152x152)
    const portraitId = step.portraitId || step.portrait || step.speakerId || null;
    const speakerName = step.speaker || step.name || '';
    const accentColor = SPEAKER_ACCENTS[portraitId] || THEME_COLORS.goldBright;
    const portraitImg = resolvePortrait(renderer, portraitId);

    // 풍경이나 물건의 설명에는 얼굴이 없다. 글을 왼쪽부터 넓게 쓴다
    const narration = !portraitId;
    const textX = narration ? PORTRAIT_X : TEXT_X;
    const textMaxW = TEXT_MAX_W + (TEXT_X - textX);
    if (!narration) {
      drawPortraitBox(
        ctx,
        portraitImg,
        PORTRAIT_X,
        PORTRAIT_Y,
        PORTRAIT_SIZE,
        speakerName || portraitId || '?',
        accentColor,
      );
    }

    // Speaker nameplate pill in warm antique gold
    if (speakerName) {
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      const nameText = step.title ? `${speakerName} · ${step.title}` : speakerName;
      const measuredW = typeof ctx.measureText === 'function'
        ? (ctx.measureText(nameText)?.width ?? nameText.length * 16)
        : nameText.length * 16;
      const pillW = Math.min(440, Math.max(148, measuredW + 34));
      drawBadgePill(ctx, textX, BOX_Y + 14, pillW, 28, nameText, {
        bgTop: '#561b22',
        bgBot: '#290b10',
        borderColor: accentColor,
        textColor: '#ffe394',
        fontSize: 16,
        align: 'left',
      });
    }

    // Typewriter wrapped Korean text in crisp warm ivory (#f7eedc)
    const fullText = String(step.text ?? '');
    ctx.font = `21px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const wrappedLines = wrapKoreanText(ctx, fullText, textMaxW);

    let remaining = Math.floor(this.revealedChars);
    const lineHeight = 29;
    const maxVisibleLines = 4;

    for (let i = 0; i < Math.min(wrappedLines.length, maxVisibleLines); i += 1) {
      if (remaining <= 0) break;
      const line = wrappedLines[i];
      const slice = line.slice(0, remaining);
      remaining -= line.length;
      if (slice) {
        drawTextShadow(ctx, slice, textX, TEXT_Y + i * lineHeight, narration ? '#e6dcf4' : THEME_COLORS.textPrimary);
      }
    }

    // Choices modal OR engraved bottom-left mini-plaques (AUTO, SKIP, NEXT ▼)
    const choices = Array.isArray(step.choices) ? step.choices : [];
    if (choices.length > 0) {
      const layout = this._getChoiceModalLayout(choices);
      drawWindow(ctx, layout.x, layout.y, layout.w, layout.h, {
        alpha: 0.96,
        title: step.choiceTitle || '선택',
      });

      choices.forEach((choice, idx) => {
        const bx = layout.x + layout.padX;
        const by = layout.y + layout.padY + idx * (layout.btnH + layout.gap);
        const label = choice.label || choice.text || `선택지 ${idx + 1}`;
        const isSel = idx === this.selectedChoice;
        drawBevelButton(ctx, bx, by, layout.btnW, layout.btnH, label, {
          selected: isSel,
          hovered: isSel,
          disabled: Boolean(choice.disabled),
          align: 'left',
          fontSize: 18,
        });
      });
    } else {
      drawBevelButton(ctx, TEXT_X, MINI_Y, 68, 22, 'AUTO', {
        selected: this.autoMode,
        fontSize: 11,
      });
      drawBevelButton(ctx, TEXT_X + 76, MINI_Y, 68, 22, 'SKIP', {
        fontSize: 11,
      });
      drawBevelButton(ctx, TEXT_X + 152, MINI_Y, 84, 22, 'NEXT ▼', {
        selected: this.isTextComplete(),
        fontSize: 11,
      });

      if (this.isTextComplete()) {
        const bounce = Math.sin(this.elapsed * 6) * 2.2;
        ctx.font = `bold 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        drawTextShadow(
          ctx,
          byInput('계속 ▼ / 클릭', '계속 ▼'),
          BOX_X + BOX_W - 26,
          BOX_Y + BOX_H - 12 + bounce,
          THEME_COLORS.goldHighlight,
        );
      }
    }

    ctx.restore();
  }
}
