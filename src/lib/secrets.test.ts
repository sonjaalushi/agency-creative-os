import { describe, expect, it } from 'vitest';
import { looksLikeSecret } from './secrets';

describe('looksLikeSecret', () => {
  it.each(['act_123456789', '1234567890', 'Brand US — Meta', 'https://app.triplewhale.com/workspace/abc', 'Reporting only', ''])(
    'allows %s', (v) => expect(looksLikeSecret(v)).toBe(false));
  it.each(['EAABsbCS1iHgBAKZBZC3ZBZCZCx0abc123ZZZ', 'sk-ant-api03-abcdef', 'password: hunter2', 'ghp_abcdefghijklmnopqrstuvwxyz0123456789',
    'https://graph.facebook.com/x?access_token=abc', 'aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW1xY3z'])(
    'rejects %s', (v) => expect(looksLikeSecret(v)).toBe(true));
});
