import { FormattedMessage } from "react-intl";
import { OptionGroup } from "../core/options/option-group";

export const minimaxOptions: OptionGroup = {
    id: 'minimax',
    options: [
        {
            id: 'apiKey',
            defaultValue: "",
            displayOnSettingsScreen: "user",
            displayAsSeparateSection: true,
            renderProps: () => ({
                type: "password",
                label: "Your MiniMax API Key",
                placeholder: "Paste your MiniMax API key here",
                description: <>
                    <p>
                        <a href="https://platform.minimax.io" target="_blank" rel="noreferrer">
                            <FormattedMessage defaultMessage="Get your MiniMax API key here." />
                        </a>
                    </p>
                    <p>
                        <FormattedMessage defaultMessage="Your API key is stored only on this device and never transmitted to anyone except MiniMax." />
                    </p>
                </>,
            }),
        },
    ],
}
