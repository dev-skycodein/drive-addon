function setTranslationKeys() {
    let userLanguage = Session.getActiveUserLocale();
    console.log("userLanguage: ", userLanguage);
    let lang;
    if (userLanguage == "en") {
        lang = en;
    } else if (userLanguage == "fr") {
        lang = fr;
    } else if (userLanguage == "de") {
        lang = de;
    } else if (userLanguage == "es") {
        lang = es;
    } else if (userLanguage == "iw") {
        lang = he;
    } else if (userLanguage == "ja") {
        lang = ja;
    } else if (userLanguage == "ko") {
        lang = ko;
    } else if (userLanguage == "nl") {
        lang = nl;
    } else if (userLanguage == "pt-br") {
        lang = pt_br;
    } else if (userLanguage == "ru") {
        lang = ru;
    } else if (userLanguage == "it") {
        lang = it;
    } else {
        console.log("User language is not handled.");
        lang = en;
    }
    return lang;
}

function getUserLanguageToSendInGSCPopups() {
    let userLanguage = Session.getActiveUserLocale();
    console.log("userLanguage: ", userLanguage);
    let languageToSend;
    if (userLanguage == "en") {
        languageToSend = "en";
    } else if (userLanguage == "fr") {
        languageToSend = "fr";
    } else if (userLanguage == "de") {
        languageToSend = "de";
    } else if (userLanguage == "es") {
        languageToSend = "es";
    } else if (userLanguage == "iw") {
        languageToSend = "iw";
    } else if (userLanguage == "ja") {
        languageToSend = "ja";
    } else if (userLanguage == "ko") {
        languageToSend = "ko";
    } else if (userLanguage == "nl") {
        languageToSend = "nl";
    } else if (userLanguage == "pt-br") {
        languageToSend = "pt-br";
    } else if (userLanguage == "ru") {
        languageToSend = "ru";
    } else if (userLanguage == "it") {
        languageToSend = "it";
    } else {
        languageToSend = "en";
    }
    return languageToSend;
}

function getLanguageText(key, params) {
    let text = key;
    // console.log("text before: ", text);
    // text = text.replaceAll("$", "%")
    // console.log("text after: ", text);

    let message = '';

    if ('string' === typeof text) {
        message = text;
    }

    if (message && 'object' === typeof params) {
        const keys = Object.keys(params),
            length = keys.length;
        console.log("length length: ", length);
        for (let i = 0; i < length; i++) {

            console.log("keys[i]: ", keys[i]);
            const key = keys[i],
                value = params[key],
                regex = new RegExp(`{{${key}}}`, 'g'); // to detect substrings like {{no_of_results}}

            console.log("message before: ", message);
            message = message.replace(regex, value);
            console.log("message after: ", message);
        }
    }
    return message;
};
let lang = setTranslationKeys();
let userLanguage = getUserLanguageToSendInGSCPopups();