export const RECORD_TEXT_KEYS: readonly string[] = ['full_text', 'text', 'content', 'tweet'];

export const JUDGED_QUOTED_TEXT_KEYS: readonly string[] = RECORD_TEXT_KEYS.filter((key) => key !== 'tweet');
