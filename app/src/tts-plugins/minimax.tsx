import { FormattedMessage } from "react-intl";
import { PluginDescription } from "../core/plugins/plugin-description";
import TTSPlugin from "../core/tts/tts-plugin";
import { Voice } from "../core/tts/types";
import { backend } from "../core/backend";

function isProxySupported() {
    return !!backend.current?.services?.includes('minimax');
}

function shouldUseProxy(apiKey: string | undefined | null) {
    return !apiKey && isProxySupported();
}

function getEndpoint(proxied = false) {
    return proxied ? '/chatapi/proxies/minimax' : 'https://api.minimax.io';
}

const defaultVoices: Voice[] = [
    { service: "minimax", id: "English_Graceful_Lady", name: "Graceful Lady" },
    { service: "minimax", id: "English_Insightful_Speaker", name: "Insightful Speaker" },
    { service: "minimax", id: "English_radiant_girl", name: "Radiant Girl" },
    { service: "minimax", id: "English_Persuasive_Man", name: "Persuasive Man" },
    { service: "minimax", id: "English_Lucky_Robot", name: "Lucky Robot" },
    { service: "minimax", id: "Friendly_Person", name: "Friendly Person" },
    { service: "minimax", id: "Inspirational_girl", name: "Inspirational Girl" },
    { service: "minimax", id: "Deep_Voice_Man", name: "Deep Voice Man" },
    { service: "minimax", id: "Wise_Woman", name: "Wise Woman" },
    { service: "minimax", id: "sweet_girl", name: "Sweet Girl" },
    { service: "minimax", id: "cute_boy", name: "Cute Boy" },
    { service: "minimax", id: "lovely_girl", name: "Lovely Girl" },
];

const defaultVoiceID = "English_Graceful_Lady";

export interface MiniMaxTTSPluginOptions {
    apiKey: string | null;
    voice: string;
}

export default class MiniMaxTTSPlugin extends TTSPlugin<MiniMaxTTSPluginOptions> {
    static voices: Voice[] = [...defaultVoices];

    private proxied = shouldUseProxy(this.options?.apiKey);
    private endpoint = getEndpoint(this.proxied);

    describe(): PluginDescription {
        return {
            id: "minimax-tts",
            name: "MiniMax Text-to-Speech",
            options: [
                {
                    id: "apiKey",
                    defaultValue: null,

                    displayOnSettingsScreen: "speech",
                    displayAsSeparateSection: true,
                    resettable: false,

                    renderProps: (value, options, context) => ({
                        type: "password",
                        label: context.intl.formatMessage({ defaultMessage: "Your MiniMax API Key" }),
                        placeholder: context.intl.formatMessage({ defaultMessage: "Paste your API key here" }),
                        description: <>
                            <p>
                                <FormattedMessage
                                    defaultMessage="Use MiniMax's high-quality Text-to-Speech service. <a>Click here to sign up.</a>"
                                    values={{
                                        a: (chunks: any) => <a href="https://platform.minimax.io" target="_blank" rel="noreferrer">{chunks}</a>
                                    }} />
                            </p>
                            <p>
                                <FormattedMessage defaultMessage="Your API key is stored only on this device and never transmitted to anyone except MiniMax." />
                            </p>
                        </>,
                        hidden: options.getOption('tts', 'service') !== 'minimax-tts',
                    }),
                },
                {
                    id: "voice",
                    defaultValue: defaultVoiceID,

                    displayOnSettingsScreen: "speech",
                    displayAsSeparateSection: true,

                    renderProps: (value, options, context) => {
                        return {
                            type: "select",
                            label: "Voice",
                            disabled: !options.getOption('minimax-tts', 'apiKey') && !isProxySupported(),
                            hidden: options.getOption('tts', 'service') !== 'minimax-tts',
                            options: MiniMaxTTSPlugin.voices.map(v => ({
                                label: v.name!,
                                value: v.id,
                            })),
                        };
                    },
                },
            ],
        }
    }

    async getVoices(): Promise<Voice[]> {
        return MiniMaxTTSPlugin.voices;
    }

    async getCurrentVoice(): Promise<Voice> {
        const voiceID = this.options?.voice;
        const voice = MiniMaxTTSPlugin.voices.find(v => v.id === voiceID);
        if (voice) {
            return voice;
        }
        return {
            service: 'minimax',
            id: defaultVoiceID,
            name: 'Graceful Lady',
        };
    }

    async speakToBuffer(text: string, voice?: Voice): Promise<ArrayBuffer | null> {
        if (!voice) {
            voice = await this.getCurrentVoice();
        }

        const url = this.endpoint + '/v1/t2a_v2';

        const response = await fetch(url, {
            headers: this.createHeaders(),
            method: 'POST',
            body: JSON.stringify({
                model: "speech-2.8-hd",
                text,
                stream: false,
                voice_setting: {
                    voice_id: voice.id,
                    speed: 1,
                    vol: 1,
                    pitch: 0,
                },
                audio_setting: {
                    format: "mp3",
                },
            }),
        });

        if (response.ok) {
            // When using the proxy, the server returns raw audio bytes
            if (this.proxied) {
                return await response.arrayBuffer();
            }

            // Direct API returns JSON with hex-encoded audio
            const data = await response.json();
            if (data?.base_resp?.status_code !== 0) {
                console.error('MiniMax TTS error:', data?.base_resp?.status_msg);
                return null;
            }

            const hexAudio = data.data.audio;
            const bytes = new Uint8Array(hexAudio.length / 2);
            for (let i = 0; i < hexAudio.length; i += 2) {
                bytes[i / 2] = parseInt(hexAudio.substring(i, i + 2), 16);
            }
            return bytes.buffer;
        } else {
            return null;
        }
    }

    private createHeaders(): Record<string, string> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
        }

        if (!this.proxied && this.options?.apiKey) {
            headers['Authorization'] = `Bearer ${this.options.apiKey}`;
        }

        return headers;
    }
}
