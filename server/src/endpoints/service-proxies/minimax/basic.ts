import express from 'express';
import axios from 'axios';
import { apiKey, endpoint } from '.';

export async function basicHandler(req: express.Request, res: express.Response) {
    // Clamp temperature: MiniMax requires (0.0, 1.0]
    const body = { ...req.body };
    if (body.temperature !== undefined && body.temperature <= 0) {
        body.temperature = 0.01;
    }
    // MiniMax does not support response_format
    delete body.response_format;

    const response = await axios.post(endpoint, JSON.stringify(body), {
        headers: {
            'Accept': 'application/json, text/plain, */*',
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
    })

    res.json(response.data);
}
