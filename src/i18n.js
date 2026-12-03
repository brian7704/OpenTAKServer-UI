import i18n from "i18next";
import {initReactI18next} from "react-i18next";
import HttpApi from "i18next-http-backend";
import LanguageDetector from "i18next-browser-languagedetector";

i18n
    .use(HttpApi)
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        supportedLngs: ["en", "de", "fr", "es", "pt", "uk", "da", "ko", "pl", "nl", "sv", "th", "zh_Hans", "zh_Hant", "hu", "cs", "ar", "ja"],
        detection: {
            convertDetectedLanguage: (language) => {
                const normalizedLanguage = language.replace(/_/g, "-").toLowerCase();

                if (["zh-hk", "zh-tw", "zh-hant", "zh-hant-hk", "zh-hant-tw"].includes(normalizedLanguage)) {
                    return "zh_Hant";
                }

                if (["zh-cn", "zh-sg", "zh-hans", "zh-hans-cn", "zh-hans-sg"].includes(normalizedLanguage)) {
                    return "zh_Hans";
                }

                return language;
            },
        },
        fallbackLng: "en",
        returnEmptyString: false,
        debug: false,
        backend: {
            loadPath: "/locales/{{lng}}/{{ns}}.json",
        }
    });

export default i18n;
