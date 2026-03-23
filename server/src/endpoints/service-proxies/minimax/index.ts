import express from 'express';
import RequestHandler from "../../base";
import { streamingHandler } from './streaming';
import { basicHandler } from './basic';
import { config } from '../../../config';

export const endpoint = 'https://api.minimax.io/v1/chat/completions';
export const apiKey = config.services?.minimax?.apiKey || process.env.MINIMAX_API_KEY;

export default class MiniMaxProxyRequestHandler extends RequestHandler {
    async handler(req: express.Request, res: express.Response) {
        if (req.body?.stream) {
            await streamingHandler(req, res);
        } else {
            await basicHandler(req, res);
        }
    }

    public isProtected() {
        return config.services?.minimax?.loginRequired ?? true;
    }
}
