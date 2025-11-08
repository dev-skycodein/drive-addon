function shareFixedFooterClick(e) {
    let userProperties = PropertiesService.getUserProperties();
    
    var contactIdArray = [];
    var formInput = e.formInput;
    let allEmail = e.parameters.allEmail;
    var recipientObject = {};
    if (userProperties.getProperty("recipientObject")) {
        recipientObject = userProperties.getProperty("recipientObject");
        recipientObject = JSON.parse(recipientObject);
        console.log("shareFixedFooterClick recipientObject: ", recipientObject);
    }

    if (allEmail) {
        hitCreateSessionAPI();
        let url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + allEmail;
        console.log("shareFixedFooterClick addon api URL: ", url);

        let cookieRetrieved = userProperties.getProperty('cookie');

        let header = { 'Cookie': cookieRetrieved };
        let options = {
            "method": 'get',
            'contentType': 'application/json',
            "headers": header
        };
        var response = UrlFetchApp.fetch(url, options);
        if (response.getResponseCode() == "200") {
            var responseData = response.getContentText()
            responseData = JSON.parse(responseData)
            console.log("shareFixedFooterClick addon api responseData: ", responseData);

            var responseObject = {};

            for (let i = 0; i < responseData.length; i++) {
                console.log("responseData[i]: ", responseData[i]);
                let name = (responseData[i].usersInfo.length > 0 && responseData[i].usersInfo[0].userName) ?
                    responseData[i].usersInfo[0].userName : "";

                responseObject[responseData[i].userOrGroupEmailId] = name;

                console.log("responseObject: ", responseObject);
            }
        }
    }
    formInput = Object.keys(formInput);
    console.log("formInput keys: ", formInput);

    formInput.forEach(contactId => { // here contactId might be a contact id or a email id
        //removing people: string from formInput from selected People array
        if (contactId.includes("people:")) {
            if (!contactId.includes("@")) {
                contactId = contactId.replace("people:", "");
                if (contactId.includes("base/")) {
                    contactId = contactId.split("base/")[1];
                }
                contactIdArray.push(contactId);
            } else { // emailId is not a contact
                contactId = contactId.replace("people:", "");
                let name = responseObject[contactId] != "" ? responseObject[contactId] :
                    (recipientObject && recipientObject[contactId]) ?
                        recipientObject[contactId] : "";

                let newlyCreatedContactId = createContactUsingEmailId(contactId, name);
                contactIdArray.push(newlyCreatedContactId);
            }
        } else if (contactId.includes("group:") && contactId.includes("@")) {
            //removing group: string from group emails
            contactId = contactId.replace("group:", "");
            // group email id so we have to retrieve contact ids of all the group members and push to contactIdArray

            if (contactId.includes("#")) {
                contactId = contactId.replace(/#/g, "%23")
            }

            hitCreateSessionAPI();
            var url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + contactId; // this contactId is group email id
            console.log("url: ", url);

            var cookieRetrieved = userProperties.getProperty('cookie');

            var header = { 'Cookie': cookieRetrieved };
            var options = {
                "method": 'get',
                'contentType': 'application/json',
                "headers": header
            };

            var response = UrlFetchApp.fetch(url, options);
            console.log("addon api response.getResponseCode(): ", response.getResponseCode());

            if (response.getResponseCode() == "200") {
                var responseData = response.getContentText()
                responseData = JSON.parse(responseData)
                console.log("responseData[0].usersInfo: ", responseData[0].usersInfo);
                console.log("responseData[0].usersInfo.length: ", responseData[0].usersInfo.length);

                for (var i = 0; i < responseData[0].usersInfo.length; i++) {
                    if (responseData[0].usersInfo[i].googleId) {
                        contactIdArray.push(responseData[0].usersInfo[i].googleId); //this will push all contact ids of group members in listOfUsersToShare
                    }
                }
            }
        }
    })
    console.log("shareFixedFooter contactIdArray: ", contactIdArray);
    if (contactIdArray.length == 0) {
        return CardService.newActionResponseBuilder()
            .setNotification(CardService.newNotification()
                .setText(lang.textNoContactsSelected)
                .setType(CardService.NotificationType.INFO))
            .build();
    } else {
        let versionFromApi = userProperties.getProperty('versionFromApi');
        let status = userProperties.getProperty('status');
        console.log("common.js versionFromApi: ", versionFromApi);

        let accountId = getSelf();
        
        var setUrl = gscBaseUrl + "/popup/contact/" + contactIdArray + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

        return CardService.newActionResponseBuilder()
            .setOpenLink(CardService.newOpenLink()
                .setUrl(setUrl)
                .setOpenAs(CardService.OpenAs.OVERLAY)
                .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
            .build();
    }
}
