import express from 'express';
import RequestHandler from "../../base";
import axios from 'axios';
import { config } from '../../../config';

export const endpoint = 'https://api.minimax.io/v1/t2a_v2';
export const apiKey = config.services?.minimax?.apiKey || process.env.MINIMAX_API_KEY;

export default class MiniMaxTTSProxyRequestHandler extends RequestHandler {
    async handler(req: express.Request, res: express.Response) {
        const response = await axios.post(endpoint,
            JSON.stringify(req.body),
            {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
            });

        const data = response.data;

        if (data?.base_resp?.status_code !== 0) {
            res.status(400).json({ error: data?.base_resp?.status_msg || 'TTS request failed' });
            return;
        }

        // MiniMax returns hex-encoded audio in data.audio
        const audioBuffer = Buffer.from(data.data.audio, 'hex');
        res.setHeader('Content-Type', 'audio/mpeg');
        res.send(audioBuffer);
    }

    public isProtected() {
        return config.services?.minimax?.loginRequired ?? true;
    }
}
