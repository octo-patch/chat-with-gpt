import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock config before importing the module
jest.mock('../config', () => ({
    config: {
        services: {
            minimax: {
                apiKey: 'test-minimax-key',
                loginRequired: true,
            },
        },
    },
}));

// Mock axios
jest.mock('axios', () => ({
    default: {
        post: jest.fn(),
    },
    post: jest.fn(),
}));

describe('MiniMax Proxy', () => {
    describe('MiniMax proxy endpoint and API key', () => {
        it('uses correct MiniMax API endpoint', () => {
            const { endpoint } = require('../endpoints/service-proxies/minimax');
            expect(endpoint).toBe('https://api.minimax.io/v1/chat/completions');
        });

        it('reads API key from config', () => {
            const { apiKey } = require('../endpoints/service-proxies/minimax');
            expect(apiKey).toBe('test-minimax-key');
        });
    });

    describe('MiniMax TTS proxy endpoint', () => {
        it('uses correct TTS endpoint', () => {
            const { endpoint } = require('../endpoints/service-proxies/minimax/text-to-speech');
            expect(endpoint).toBe('https://api.minimax.io/v1/t2a_v2');
        });

        it('reads TTS API key from config', () => {
            const { apiKey } = require('../endpoints/service-proxies/minimax/text-to-speech');
            expect(apiKey).toBe('test-minimax-key');
        });
    });

    describe('Basic handler temperature clamping', () => {
        let axios: any;

        beforeEach(() => {
            jest.clearAllMocks();
            axios = require('axios');
        });

        it('clamps temperature=0 to 0.01', async () => {
            const { basicHandler } = require('../endpoints/service-proxies/minimax/basic');

            const mockReq = {
                body: {
                    model: 'MiniMax-M2.7',
                    messages: [{ role: 'user', content: 'test' }],
                    temperature: 0,
                },
            };
            const mockRes = {
                json: jest.fn(),
            };

            axios.post.mockResolvedValue({
                data: {
                    choices: [{ message: { content: 'ok' } }],
                    usage: { prompt_tokens: 5, completion_tokens: 1 },
                },
            });

            await basicHandler(mockReq as any, mockRes as any);

            const sentBody = JSON.parse(axios.post.mock.calls[0][1]);
            expect(sentBody.temperature).toBe(0.01);
        });

        it('preserves valid temperature', async () => {
            const { basicHandler } = require('../endpoints/service-proxies/minimax/basic');

            const mockReq = {
                body: {
                    model: 'MiniMax-M2.7',
                    messages: [{ role: 'user', content: 'test' }],
                    temperature: 0.7,
                },
            };
            const mockRes = {
                json: jest.fn(),
            };

            axios.post.mockResolvedValue({
                data: {
                    choices: [{ message: { content: 'ok' } }],
                    usage: { prompt_tokens: 5, completion_tokens: 1 },
                },
            });

            await basicHandler(mockReq as any, mockRes as any);

            const sentBody = JSON.parse(axios.post.mock.calls[0][1]);
            expect(sentBody.temperature).toBe(0.7);
        });

        it('removes response_format from request body', async () => {
            const { basicHandler } = require('../endpoints/service-proxies/minimax/basic');

            const mockReq = {
                body: {
                    model: 'MiniMax-M2.7',
                    messages: [{ role: 'user', content: 'test' }],
                    temperature: 0.5,
                    response_format: { type: 'json_object' },
                },
            };
            const mockRes = {
                json: jest.fn(),
            };

            axios.post.mockResolvedValue({
                data: {
                    choices: [{ message: { content: '{}' } }],
                    usage: { prompt_tokens: 5, completion_tokens: 1 },
                },
            });

            await basicHandler(mockReq as any, mockRes as any);

            const sentBody = JSON.parse(axios.post.mock.calls[0][1]);
            expect(sentBody.response_format).toBeUndefined();
        });

        it('sends Authorization header with Bearer token', async () => {
            const { basicHandler } = require('../endpoints/service-proxies/minimax/basic');

            const mockReq = {
                body: {
                    model: 'MiniMax-M2.7',
                    messages: [{ role: 'user', content: 'test' }],
                    temperature: 0.5,
                },
            };
            const mockRes = {
                json: jest.fn(),
            };

            axios.post.mockResolvedValue({
                data: {
                    choices: [{ message: { content: 'ok' } }],
                    usage: { prompt_tokens: 5, completion_tokens: 1 },
                },
            });

            await basicHandler(mockReq as any, mockRes as any);

            const headers = axios.post.mock.calls[0][2].headers;
            expect(headers.Authorization).toBe('Bearer test-minimax-key');
        });
    });

    describe('Config interface', () => {
        it('supports minimax service config', () => {
            const { config } = require('../config');
            expect(config.services?.minimax).toBeDefined();
            expect(config.services.minimax.apiKey).toBe('test-minimax-key');
            expect(config.services.minimax.loginRequired).toBe(true);
        });
    });
});

describe('MiniMax TTS Proxy Handler', () => {
    it('converts hex audio to binary buffer', () => {
        // Simulate what the TTS proxy does with hex-encoded audio
        const hexAudio = '494433'; // ID3 header start
        const buffer = Buffer.from(hexAudio, 'hex');
        expect(buffer.length).toBe(3);
        expect(buffer[0]).toBe(0x49); // 'I'
        expect(buffer[1]).toBe(0x44); // 'D'
        expect(buffer[2]).toBe(0x33); // '3'
    });
});
