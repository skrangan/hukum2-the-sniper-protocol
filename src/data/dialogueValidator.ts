import {
  CHARACTER_REGISTRY,
  DialogueBeat,
  DialogueTrigger,
  JAILER_SEQUENCES,
  SequenceConfig
} from './campaignData';
import { PORTRAIT_FILES } from '../utils/assets';

export interface DialogueValidationIssue {
  beatId: string;
  actId: number;
  message: string;
}

export function validateDialogueBeatForSequence(
  seq: SequenceConfig,
  beat: DialogueBeat
): DialogueValidationIssue[] {
  const issues: DialogueValidationIssue[] = [];

  if (beat.actId !== seq.id) {
    issues.push({
      beatId: beat.id,
      actId: seq.id,
      message: `Beat actId (${beat.actId}) does not match sequence id (${seq.id}).`
    });
  }

  if (beat.sceneId !== seq.atmosphere) {
    issues.push({
      beatId: beat.id,
      actId: seq.id,
      message: `Beat sceneId (${beat.sceneId}) does not match sequence scene (${seq.atmosphere}).`
    });
  }

  if (!seq.allowedSpeakers.includes(beat.speakerId)) {
    issues.push({
      beatId: beat.id,
      actId: seq.id,
      message: `Speaker "${beat.speakerId}" is not allowed in ${seq.seqLabel} (${seq.atmosphere}).`
    });
  }

  const profile = CHARACTER_REGISTRY[beat.speakerId];
  if (!profile) {
    issues.push({
      beatId: beat.id,
      actId: seq.id,
      message: `Speaker "${beat.speakerId}" is missing from CHARACTER_REGISTRY.`
    });
  } else if (beat.portraitKey !== profile.portraitKey) {
    issues.push({
      beatId: beat.id,
      actId: seq.id,
      message: `Beat portraitKey "${beat.portraitKey}" does not match speaker "${beat.speakerId}" canonical portrait "${profile.portraitKey}".`
    });
  }

  if (!PORTRAIT_FILES[beat.portraitKey]) {
    issues.push({
      beatId: beat.id,
      actId: seq.id,
      message: `Portrait asset missing for portraitKey "${beat.portraitKey}".`
    });
  }

  if (!beat.tanglish.trim() || !beat.english.trim()) {
    issues.push({
      beatId: beat.id,
      actId: seq.id,
      message: `Beat "${beat.id}" has empty Tanglish or English copy.`
    });
  }

  return issues;
}

export function validateCampaignDialogue(
  sequences: SequenceConfig[] = JAILER_SEQUENCES
): DialogueValidationIssue[] {
  const issues: DialogueValidationIssue[] = [];
  const seenIds = new Set<string>();

  for (const seq of sequences) {
    if (!PORTRAIT_FILES[seq.cinemaBanner.portraitKey]) {
      issues.push({
        beatId: `act${seq.id}_cinemaBanner`,
        actId: seq.id,
        message: `Missing cinemaBanner portraitKey "${seq.cinemaBanner.portraitKey}".`
      });
    }
    if (!PORTRAIT_FILES[seq.antagonistPortraitKey]) {
      issues.push({
        beatId: `act${seq.id}_antagonist`,
        actId: seq.id,
        message: `Missing antagonistPortraitKey "${seq.antagonistPortraitKey}".`
      });
    }
    if (seq.bossPortraitKey && !PORTRAIT_FILES[seq.bossPortraitKey]) {
      issues.push({
        beatId: `act${seq.id}_boss`,
        actId: seq.id,
        message: `Missing bossPortraitKey "${seq.bossPortraitKey}".`
      });
    }

    const entries = Object.entries(seq.beats) as Array<[DialogueTrigger, DialogueBeat | undefined]>;
    for (const [key, beat] of entries) {
      if (!beat) continue;
      if (beat.trigger !== key) {
        issues.push({
          beatId: beat.id,
          actId: seq.id,
          message: `Beat trigger "${beat.trigger}" does not match beat slot "${key}".`
        });
      }
      if (seenIds.has(beat.id)) {
        issues.push({
          beatId: beat.id,
          actId: seq.id,
          message: `Duplicate dialogue beat id "${beat.id}".`
        });
      }
      seenIds.add(beat.id);
      issues.push(...validateDialogueBeatForSequence(seq, beat));
    }
  }

  return issues;
}

/**
 * Resolves a dialogue beat for the active sequence and rejects any scene/speaker mismatch.
 */
export function resolveValidatedBeat(
  seq: SequenceConfig,
  trigger: DialogueTrigger
): DialogueBeat | null {
  const beat = seq.beats[trigger];
  if (!beat) return null;

  const issues = validateDialogueBeatForSequence(seq, beat);
  if (issues.length > 0) {
    console.error('[HUKUM 2] Blocked invalid dialogue beat:', issues);
    return null;
  }

  return beat;
}
