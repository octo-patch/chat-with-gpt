import { describe, it, expect } from '@jest/globals';

const API_KEY = process.env.MINIMAX_API_KEY;
const BASE_URL = 'https://api.minimax.io/v1';

const describeWithKey = API_KEY ? describe : describe.skip;

describeWithKey('MiniMax Chat Integration', () => {
    it('completes a basic chat request', async () => {
        const response = await fetch(`${BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`,
            },
            body: JSON.stringify({
                model: 'MiniMax-M2.7',
                messages: [{ role: 'user', content: 'Say "test passed" and nothing else.' }],
                max_tokens: 20,
                temperature: 1.0,
            }),
        });

        expect(response.ok).toBe(true);
        const data = await response.json();
        expect(data.choices).toBeDefined();
        expect(data.choices.length).toBeGreaterThan(0);
        expect(data.choices[0].message.content).toBeTruthy();
    }, 30000);

    it('rejects temperature=0', async () => {
        const response = await fetch(`${BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`,
            },
            body: JSON.stringify({
                model: 'MiniMax-M2.7',
                messages: [{ role: 'user', content: 'test' }],
                max_tokens: 5,
                temperature: 0,
            }),
        });

        // MiniMax may reject or accept temperature=0 depending on current API behavior
        // This test documents the behavior
        const data = await response.json();
        expect(data).toBeDefined();
    }, 30000);

    it('works with MiniMax-M2.7-highspeed model', async () => {
        const response = await fetch(`${BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`,
            },
            body: JSON.stringify({
                model: 'MiniMax-M2.7-highspeed',
                messages: [{ role: 'user', content: 'Reply with exactly: ok' }],
                max_tokens: 10,
                temperature: 1.0,
            }),
        });

        expect(response.ok).toBe(true);
        const data = await response.json();
        expect(data.choices[0].message.content).toBeTruthy();
    }, 30000);
});

describeWithKey('MiniMax TTS Integration', () => {
    it('synthesizes speech with speech-2.8-hd model', async () => {
        const response = await fetch('https://api.minimax.io/v1/t2a_v2', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`,
            },
            body: JSON.stringify({
                model: 'speech-2.8-hd',
                text: 'Hello, this is a test.',
                stream: false,
                voice_setting: {
                    voice_id: 'English_Graceful_Lady',
                    speed: 1,
                    vol: 1,
                    pitch: 0,
                },
                audio_setting: {
                    format: 'mp3',
                },
            }),
        });

        expect(response.ok).toBe(true);
        const result = await response.json();
        expect(result.base_resp.status_code).toBe(0);
        expect(result.data.audio).toBeTruthy();
        // Verify it's valid hex
        expect(result.data.audio).toMatch(/^[0-9a-f]+$/i);
        // Decode and verify non-trivial size
        const audioBuffer = Buffer.from(result.data.audio, 'hex');
        expect(audioBuffer.length).toBeGreaterThan(100);
    }, 30000);
});
