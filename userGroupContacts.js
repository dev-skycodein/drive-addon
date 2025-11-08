function createUserGroupContactsCard(e, userGroupEmail, searchGroupContact, composeEmail = "false") {

    var contactToSearch = searchGroupContact;
    var composeEmail = composeEmail;
    console.log("composeEmail: ", composeEmail);

    if (userGroupEmail.includes("#")) {
        userGroupEmail = userGroupEmail.replace(/#/g, "%23")
    }

    hitCreateSessionAPI();
    var url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + userGroupEmail;
    console.log("url: ", url);

    var userProperties = PropertiesService.getUserProperties();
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
        var responseData = response.getContentText();
        responseData = JSON.parse(responseData);
        responseData = responseData[0].usersInfo;
        console.log("responseData: ", responseData);
    }

    console.log("responseData.length: ", responseData.length);

    var contacts = responseData;

    var clearSelectionButton = CardService.newTextButton()
        .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
        .setOnClickAction(CardService.newAction()
            .setFunctionName("clearSearchInUserGroupContact")
            .setParameters({
                "userGroupEmail": userGroupEmail,
                "composeEmail": composeEmail
            }));

    var clearSelectionWidget = CardService.newDecoratedText()
        .setText(" ")
        .setButton(clearSelectionButton)

    let label_name = userGroupEmail;
    let headerText = getLanguageText(lang.textSContacts, { label_name });
    var card = CardService.newCardBuilder()
        .addSection(CardService.newCardSection()
            .addWidget(CardService.newDecoratedText()
                .setText(headerText)))

    var contactsSection = CardService.newCardSection();
    console.log("No of contacts: => ", contacts.length);
    if (contactToSearch == null && contacts.length > 80) { // without null condition, below msg was showing even with 1 contact.
        let limit_for = 80;
        let type_of_information = lang.textContacts;
        let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
        contactsSection.addWidget(CardService.newTextParagraph().setText(limitMessage));
    } else if (contactToSearch != null) {
        count = 0;
        for (var i = 0; i < contacts.length; i++) {

            var email = contacts[i].memberEmail;
            var name = contacts[i].userName;
            var displayName = contacts[i].userName;

            if (contacts[i].userName == null || contacts[i].userName == "") {
                name = email;
                displayName = email;
            }

            if (displayName.toLowerCase().includes(contactToSearch.toLowerCase())) {
                count++;
                if (count > 80) {
                    break;
                }
            }
        }
        console.log("count: ", count);
        if (count > 80) {
            let limit_for = 80;
            let type_of_information = lang.textContacts;
            let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
            contactsSection.addWidget(CardService.newTextParagraph().setText(limitMessage));
        }
    }
    if (contacts.length > 0) {

        var searchGroupContact = CardService.newTextInput()
            .setFieldName('searchGroupContact')
            .setTitle(lang.textSearchContact).setValue(searchGroupContact == null ? "" : searchGroupContact)
        var contactSuggestionsArray = [];
        for (var i = 0; i < contacts.length; i++) {
            if (contacts[i].userName) {
                contactSuggestionsArray.push(contacts[i].userName);
            } else if (contacts[i].memberEmail) {
                contactSuggestionsArray.push(contacts[i].memberEmail);
            }
        }
        console.log("contactSuggestionsArray: ", contactSuggestionsArray);
        contactsSection.addWidget(searchGroupContact);

        var searchContactButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + lang.textSearch + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("searchInUserGroupContact")
                .setParameters({
                    'contactSuggestionsArray': contactSuggestionsArray.toString(),
                    "userGroupEmail": userGroupEmail,
                    "composeEmail": composeEmail
                }))

        var clearSearchContactButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("clearSearchInUserGroupContact")
                .setParameters({
                    'contactSuggestionsArray': contactSuggestionsArray.toString(),
                    "userGroupEmail": userGroupEmail,
                    "composeEmail": composeEmail
                }))

        var buttonSet = CardService.newButtonSet()
            .addButton(searchContactButton)
            .addButton(clearSearchContactButton);
        contactsSection.addWidget(buttonSet);

        if (contactToSearch == null && contacts.length > 80) {
            let no_of_results = 80;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
        } else if (contactToSearch == null) {
            let no_of_results = contacts.length;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
        } else if (contactToSearch != null) {

            if (count > 80) {
                let no_of_results = 80;
                let recordToShow = getLanguageText(lang.textResults, { no_of_results })
                contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
            } else {
                let no_of_results = count;
                let recordToShow = getLanguageText(lang.textResults, { no_of_results })
                contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
            }
        }
        var widgetCount = 0;
        for (var i = 0; i < contacts.length; i++) {
            console.log("contacts[" + i + "]: ", contacts[i]);

            var email = contacts[i].memberEmail;
            var phone = contacts[i].phone;
            if (email) {
                email = email;
            } else if (phone != null) {
                email = phone;
            } else {
                email = " ";
            }

            var contactBottomLabel;
            var contactBottomArray = [];
            if (contacts[i].jobTitle || contacts[i].orgName) {
                var contactJobTitle = contacts[i].jobTitle;
                var contactCompanyName = contacts[i].orgName;
                console.log("contactJobTitle: ", contactJobTitle, "\ncontactCompanyName: ", contactCompanyName);

                if (contactJobTitle) {
                    contactBottomArray.push(contactJobTitle)
                }
                if (contactCompanyName) {
                    contactBottomArray.push(contactCompanyName)
                }
            }
            let mobileField = contacts[i].mobile;
            let phoneField = contacts[i].phone;
            let otherPhoneNumber1Field = contacts[i].otherPhoneNumber1;
            let otherPhoneNumber2Field = contacts[i].otherPhoneNumber2;

            if (mobileField) {
                contactBottomArray.push(mobileField)
            }
            if (phoneField) {
                contactBottomArray.push(phoneField)
            }
            if (otherPhoneNumber1Field) {
                contactBottomArray.push(otherPhoneNumber1Field)
            }
            if (otherPhoneNumber2Field) {
                contactBottomArray.push(otherPhoneNumber2Field)
            }

            console.log("contactBottomArray: ", contactBottomArray);
            contactBottomLabel = contactBottomArray.length > 0 ? contactBottomArray.splice(0, 2) : " ";
            var contactId = "http://www.google.com/m8/feeds/contacts/" + emailAddress + "/base/" + contacts[i].googleId;
            contactId = contactId.replace("@", "%40");
            console.log("contactId: ", contactId);

            if (contacts[i].photoUrl) {
                var photoUrl = contacts[i].photoUrl;
            } else {
                photoUrl = false;
            }

            var checkboxOnGroupContactsCard = CardService.newSwitch()
                .setFieldName('contactEmail:' + email)
                .setValue(false)
                .setControlType(
                    CardService.SwitchControlType.CHECK_BOX)

            if (contactToSearch != null) {
                if ((contacts[i].userName && contacts[i].userName.toLowerCase().includes(contactToSearch.toLowerCase()))
                    || (!contacts[i].userName && contacts[i].memberEmail.toLowerCase().includes(contactToSearch.toLowerCase()))
                ) {
                    var name = contacts[i].userName;
                    var displayName = contacts[i].userName;

                    if (contacts[i].userName == null || contacts[i].userName == "") {
                        name = email;
                        displayName = email;
                        // displayName = displayName.split("@")[0];
                    }
                    name = name.replace(/\s/g, "+");
                    var userIconUrl = setAvatar(i, name);
                    var contact = CardService.newDecoratedText()
                        .setStartIcon(CardService.newIconImage()
                            .setIconUrl(photoUrl ? photoUrl : userIconUrl)
                            .setImageCropType(CardService.ImageCropType.CIRCLE))
                        .setText(displayName)
                        .setBottomLabel(contactBottomLabel)
                        .setOnClickAction(CardService.newAction()
                            .setFunctionName("contactInfo")
                            .setParameters({
                                'contactEmail': email,
                                'contactId': contactId,
                                'userGroupEmail': userGroupEmail,
                                'routeTo': 'userGroupsCard'
                            })
                            .setLoadIndicator(CardService.LoadIndicator.SPINNER))

                    if (composeEmail == "true") {
                        contact.setSwitchControl(checkboxOnGroupContactsCard)
                    }

                    contactsSection.addWidget(contact);
                    widgetCount++;
                    if (widgetCount > 80) {
                        widgetCount = 0;
                        break;
                    }
                }
            } else if (i < 80) {
                var name = contacts[i].userName;
                var displayName = contacts[i].userName;

                if (contacts[i].userName == null || contacts[i].userName == "") {
                    name = email;
                    displayName = email;
                    // displayName = displayName.split("@")[0];
                }
                name = name.replace(/\s/g, "+");
                var userIconUrl = setAvatar(i, name);
                var contact = CardService.newDecoratedText()
                    .setStartIcon(CardService.newIconImage()
                        .setIconUrl(photoUrl ? photoUrl : userIconUrl)
                        .setImageCropType(CardService.ImageCropType.CIRCLE))
                    .setText(displayName)
                    .setBottomLabel(contactBottomLabel)
                    .setOnClickAction(CardService.newAction()
                        .setFunctionName("contactInfo")
                        .setParameters({
                            'contactEmail': email,
                            'contactId': contactId,
                            'userGroupEmail': userGroupEmail,
                            'routeTo': 'userGroupsCard'
                        })
                        .setLoadIndicator(CardService.LoadIndicator.SPINNER))

                if (composeEmail == "true") {
                    contact.setSwitchControl(checkboxOnGroupContactsCard)
                }

                contactsSection.addWidget(contact);
            }
        }

        if (composeEmail == "true") {
            contactsSection.addWidget(clearSelectionWidget);
            var addRecipientsTo = userProperties.getProperty('addRecipientsTo');
            console.log("addRecipientsTo: ", addRecipientsTo);
            var fixedFooterAddRecipient = CardService.newFixedFooter()
                .setPrimaryButton(CardService.newTextButton()
                    .setText(lang.textAddRecipients).setBackgroundColor("#4a84f2")
                    .setOnClickAction(CardService.newAction()
                        .setFunctionName("runAddRecipientsUserGroupContacts")
                        .setParameters({
                            "userGroupEmail": userGroupEmail,
                            "addRecipientsTo": addRecipientsTo
                        }))
                );
            card.setFixedFooter(fixedFooterAddRecipient)
        }
        card.addSection(contactsSection);
    } else {
        contactsSection.addWidget(CardService.newTextParagraph().setText(lang.noContactText));
        // card.addSection(createNewContactSection)
        card.addSection(contactsSection);
    }
    var planName = setPlanNameInHeader();
    var planNameAction = CardService.newCardAction()
        .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

    card.addCardAction(planNameAction);
    card.addCardAction(cardAction);
    return card.build();
}


function clearSearchInUserGroupContact(e) {
    let userGroupEmail = e.parameters.userGroupEmail;
    let composeEmail = e.parameters.composeEmail;
    let card = createUserGroupContactsCard(e, userGroupEmail, null, composeEmail);

    let navigation = CardService.newNavigation()
        .updateCard(card);
    let actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function searchInUserGroupContact(e) {

    var searchGroupContact = e.formInput.searchGroupContact;
    var userGroupEmail = e.parameters.userGroupEmail;
    var contactSuggestions = e.parameters.contactSuggestionsArray.split(",");
    var composeEmail = e.parameters.composeEmail;

    console.log("contactSuggestions: ", contactSuggestions);
    console.log(contactSuggestions.indexOf(searchGroupContact));
    console.log("e.formInput.searchGroupContact: ", searchGroupContact);

    if (typeof searchGroupContact != 'undefined' && searchGroupContact != "") {

        if (contactSuggestions.toString().toLowerCase().includes(searchGroupContact.toLowerCase())) {

            var card = createUserGroupContactsCard(e, userGroupEmail, searchGroupContact, composeEmail);

            var navigation = CardService.newNavigation()
                .updateCard(card);
            var actionResponse = CardService.newActionResponseBuilder()
                .setNavigation(navigation)
                ;
            return actionResponse.build();
        } else {
            let contact_name = searchGroupContact;
            let contactNotExist = getLanguageText(lang.textContactDoesNotExist, { contact_name });
            return CardService.newActionResponseBuilder()
                .setNotification(CardService.newNotification()
                    .setText(contactNotExist)
                    .setType(CardService.NotificationType.INFO))
                .build();
        }
    } else {

        var card = createUserGroupContactsCard(e, userGroupEmail, null, composeEmail);

        var navigation = CardService.newNavigation()
            .updateCard(card);
        var actionResponse = CardService.newActionResponseBuilder()
            .setNavigation(navigation);
        return actionResponse.build();
    }
}