function createThreadCollaboratorsCard(e, allEmail, searchCollaborator, composeEmail = "false", comingFromEmailCollaboratorsCard = "true", selectAll = false) {
    
    var collaboratorToSearch = searchCollaborator;
    console.log("createThreadCollaboratorsCard allEmail: ", allEmail);

    for (var i = 0; i < allEmail.length; i++) {
        if (allEmail[i].includes("#")) {
            allEmail[i] = allEmail[i].replace(/#/g, "%23")
        }
    }

    hitCreateSessionAPI();
    var url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + allEmail.toString();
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
    console.log("addon api in createThreadCollaboratorsCard response.getResponseCode(): ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
        var threadCollaborators = response.getContentText();
        threadCollaborators = JSON.parse(threadCollaborators);
        console.log("threadCollaborators: ", threadCollaborators);
    }

    var domainGroups = [];
    domainGroups = threadCollaborators.filter(collaborator => {
        return collaborator.sharingType == 'GROUP'
    })
    threadCollaborators = threadCollaborators.filter(collaborator => {
        return collaborator.sharingType != 'GROUP'
    })

    console.log("threadCollaborators.length: ", threadCollaborators.length);

    let headerText;
    if (e.commonEventObject.hostApp == "DRIVE") {
        headerText = lang.textInThisFile;
    }

    var card = CardService.newCardBuilder()
        .addSection(CardService.newCardSection()
            .addWidget(CardService.newDecoratedText()
                .setTopLabel(lang.textContacts)
                .setText(headerText)))

    var threadCollaboratorsSection = CardService.newCardSection();

    var fixedFooter = CardService.newFixedFooter()
        .setPrimaryButton(CardService.newTextButton()
            .setText(lang.shareContacts).setBackgroundColor("#4a84f2")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("shareFixedFooterClick")
                .setParameters({ 'allEmail': allEmail.toString() }))
        );

    console.log("No of threadCollaborators: => ", threadCollaborators.length);

    if (collaboratorToSearch == null && threadCollaborators.length > 80) { // without null condition, below msg was showing even with 1 contact.
        let limit_for = 80;
        let type_of_information = lang.textCollaborators;
        let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
        threadCollaboratorsSection.addWidget(CardService.newTextParagraph().setText(limitMessage));
    } else if (collaboratorToSearch != null) {
        count = 0;
        for (var i = 0; i < threadCollaborators.length; i++) {

            var email = threadCollaborators[i].userOrGroupEmailId;

            if (threadCollaborators[i].usersInfo[0] && threadCollaborators[i].usersInfo[0].userName) {
                var displayName = threadCollaborators[i].usersInfo[0].userName;
            } else {
                var displayName = email;
            }

            if (displayName.toLowerCase().includes(collaboratorToSearch.toLowerCase())) {
                count++;
                if (count > 80) {
                    break;
                }
            }
        }
        console.log("count: ", count);
        if (count > 80) {
            let limit_for = 80;
            let type_of_information = lang.textCollaborators;
            let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
            threadCollaboratorsSection.addWidget(CardService.newTextParagraph().setText(limitMessage));
        }
    }

    if (threadCollaborators.length > 0) {

        var searchCollaboratorInput = CardService.newTextInput()
            .setFieldName('searchCollaborator')
            .setTitle(lang.textSearchContact).setValue(collaboratorToSearch == null ? "" : collaboratorToSearch)
        threadCollaboratorsSection.addWidget(searchCollaboratorInput);

        var collaboratorSuggestionsArray = [];
        console.log("collaboratorSuggestionsArray: ", collaboratorSuggestionsArray);
        for (var i = 0; i < threadCollaborators.length; i++) {
            collaboratorSuggestionsArray.push(threadCollaborators[i].usersInfo[0] && threadCollaborators[i].usersInfo[0].userName ? threadCollaborators[i].usersInfo[0].userName : threadCollaborators[i].userOrGroupEmailId);
        }

        var searchContactButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + lang.textSearch + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("searchCollaboratorClick")
                .setParameters({
                    'collaboratorSuggestionsArray': collaboratorSuggestionsArray.toString(),
                    "composeEmail": composeEmail,
                    "allEmail": allEmail.toString(),
                    "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard,
                    "selectAll": selectAll.toString()
                }))

        var clearSearchContactButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("clearSearchCollaboratorClick")
                .setParameters({
                    "composeEmail": composeEmail,
                    "allEmail": allEmail.toString(),
                    "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard,
                    "selectAll": selectAll.toString()
                }))

        var clearSelectionButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("clearSelectionButtonClickThreadCollaboratorsCard")
                .setParameters({
                    "composeEmail": composeEmail,
                    "allEmail": allEmail.toString()
                }))

        var selectText = selectAll ? lang.textUnselectAll : lang.headerSelectAllText;
        var selectAllButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + selectText + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("selectAllClick")
                .setParameters({
                    "composeEmail": composeEmail,
                    "allEmail": allEmail.toString(),
                    "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard,
                    "selectAll": selectAll.toString()
                }))

        let MentionedEmailCard = userProperties.getProperty("MentionedEmail");

        if (e.commonEventObject.hostApp == "DOCS" && MentionedEmailCard == "true") {
            var selectAllWidget = CardService.newDecoratedText()
                .setText("<b><font color='#4a84f2'>" + lang.textRefresh + "</font></b>")
                .setOnClickAction(CardService.newAction()
                    .setFunctionName("refreshMentionedEmailsCard")
                    .setParameters({
                        "composeEmail": composeEmail,
                        "allEmail": allEmail.toString(),
                        "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard,
                        "selectAll": selectAll.toString()
                    }))
                .setButton(selectAllButton)
        } else {
            var selectAllWidget = CardService.newDecoratedText()
                .setText(" ")
                .setButton(selectAllButton)
        }

        var clearSelectionWidget = CardService.newDecoratedText()
            .setText(" ")
            .setButton(clearSelectionButton)

        var buttonSet = CardService.newButtonSet()
            .addButton(searchContactButton)
            .addButton(clearSearchContactButton);
        threadCollaboratorsSection.addWidget(buttonSet);

        if (collaboratorToSearch == null && threadCollaborators.length > 80) {
            let no_of_results = 80;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            threadCollaboratorsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
        } else if (collaboratorToSearch == null) {
            let no_of_results = threadCollaborators.length;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            threadCollaboratorsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
        } else if (collaboratorToSearch != null) {

            if (count > 80) {
                let no_of_results = 80;
                let recordToShow = getLanguageText(lang.textResults, { no_of_results })
                threadCollaboratorsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
            } else {
                let no_of_results = count;
                let recordToShow = getLanguageText(lang.textResults, { no_of_results })
                threadCollaboratorsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
            }
        }

        threadCollaboratorsSection.addWidget(selectAllWidget);

        var emailArray = userProperties.getProperty('selectedEmailArray');
        var selectedEmailArray = [];
        if (emailArray) {
            selectedEmailArray = emailArray.split(",")
        }
        console.log("createThreadCollaboratorsCard selectedEmailArray: ", selectedEmailArray);

        var recipientObject = {};
        if (userProperties.getProperty("recipientObject")) {
            recipientObject = userProperties.getProperty("recipientObject");
            recipientObject = JSON.parse(recipientObject);
            console.log("createThreadCollaboratorsCard recipientObject: ", recipientObject);
        }

        var widgetCount = 0;
        for (var i = 0; i < threadCollaborators.length; i++) {
            console.log("threadCollaborators[", i, "]: ", threadCollaborators[i]);

            var collaboratorEmail = threadCollaborators[i].userOrGroupEmailId;
            var collaboratorBottomLabel = " ";
            var collaboratorBottomArray = [];
            if (threadCollaborators[i].usersInfo.length > 0) {

                var collaboratorsData = threadCollaborators[i].usersInfo[0];

                if (collaboratorsData.photoUrl) {
                    collaboratorPhotoUrl = collaboratorsData.photoUrl;
                }

                if (collaboratorsData.jobTitle) {
                    collaboratorBottomArray.push(collaboratorsData.jobTitle)
                }
                if (collaboratorsData.orgName) {
                    collaboratorBottomArray.push(collaboratorsData.orgName)
                }
                if (collaboratorsData.mobile) {
                    collaboratorBottomArray.push(collaboratorsData.mobile)
                }
                if (collaboratorsData.phone) {
                    collaboratorBottomArray.push(collaboratorsData.phone)
                }
                if (collaboratorsData.otherPhoneNumber1) {
                    collaboratorBottomArray.push(collaboratorsData.otherPhoneNumber1)
                }
                if (collaboratorsData.otherPhoneNumber2) {
                    collaboratorBottomArray.push(collaboratorsData.otherPhoneNumber2)
                }

                console.log("collaboratorBottomArray: ", collaboratorBottomArray);
                collaboratorBottomLabel = collaboratorBottomArray.length > 0 ? collaboratorBottomArray.splice(0, 2) : " ";
                console.log("collaboratorBottomLabel: ", collaboratorBottomLabel);
                var contactId = collaboratorsData.googleId;
                console.log("contactId: ", contactId);

            } else {
                var contactId = null; // if the email is not a google contact then contactId will be null
            }
            var collabortorFieldNameValue = (contactId == null || contactId.includes("undefined")) ? collaboratorEmail : contactId;
            var checkboxOnThreadContactsCard = CardService.newSwitch()
                .setFieldName("people:" + collabortorFieldNameValue)
                .setValue("checked")
                .setOnChangeAction(CardService.newAction()
                    .setFunctionName("collaboratorCheckboxChange").setParameters({ "collaboratorIdorEmail": collabortorFieldNameValue }))
                .setSelected(selectAll
                    || (selectedEmailArray.length > 0
                        && selectedEmailArray.indexOf(threadCollaborators[i].userOrGroupEmailId) != -1
                        || (threadCollaborators[i].usersInfo.length > 0 && selectedEmailArray.indexOf(threadCollaborators[i].usersInfo[0].googleId) != -1)
                    ) ? true : false)
                .setControlType(
                    CardService.SwitchControlType.CHECK_BOX)
            var name;
            var displayName = "";

            if (collaboratorToSearch != null) {

                if ((threadCollaborators[i].usersInfo[0] && threadCollaborators[i].usersInfo[0].userName && threadCollaborators[i].usersInfo[0].userName.toLowerCase().includes(collaboratorToSearch.toLowerCase()))
                    || threadCollaborators[i].userOrGroupEmailId.toLowerCase().includes(collaboratorToSearch.toLowerCase())) {

                    if (threadCollaborators[i].usersInfo[0] && threadCollaborators[i].usersInfo[0].userName) {
                        displayName = threadCollaborators[i].usersInfo[0].userName.trim();
                        name = displayName;
                    } else if (recipientObject && recipientObject[collaboratorEmail]) {
                        displayName = recipientObject[collaboratorEmail];
                        name = displayName;
                    } else {
                        name = "null";
                        displayName = collaboratorEmail;
                    }
                    if (threadCollaborators[i].usersInfo[0] && threadCollaborators[i].usersInfo[0].photoUrl) {
                        var threadCollaboratorPhotoUrl = threadCollaborators[i].usersInfo[0].photoUrl;
                    } else {
                        var threadCollaboratorPhotoUrl = setAvatar(i, displayName);
                    }

                    var contact = CardService.newDecoratedText()
                        .setStartIcon(CardService.newIconImage()
                            .setIconUrl(threadCollaboratorPhotoUrl)
                            .setImageCropType(CardService.ImageCropType.CIRCLE))
                        .setText(displayName)
                        .setBottomLabel(collaboratorBottomLabel)
                        .setOnClickAction(CardService.newAction()
                            .setFunctionName("contactInfo")
                            .setParameters({
                                "name": name,
                                "contactEmail": collaboratorEmail ? collaboratorEmail : "",
                                "contactId": contactId == null ? "null" : contactId,
                                "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard,
                                "routeTo": "threadCollaboratorsCard",
                                "fromThreadCollaboratorsCard": "true",
                                "allEmail": allEmail.toString()
                            })
                            .setLoadIndicator(CardService.LoadIndicator.SPINNER))
                        .setSwitchControl(checkboxOnThreadContactsCard)

                    threadCollaboratorsSection.addWidget(contact);
                    widgetCount++;
                    if (widgetCount > 80) {
                        widgetCount = 0;
                        break;
                    }
                }
            } else if (i < 80) {

                if (threadCollaborators[i].usersInfo[0] && threadCollaborators[i].usersInfo[0].userName) {
                    displayName = threadCollaborators[i].usersInfo[0].userName.trim();
                    name = displayName;
                } else if (recipientObject && recipientObject[collaboratorEmail]) {
                    displayName = recipientObject[collaboratorEmail];
                    name = displayName;
                } else {
                    name = "null";
                    displayName = collaboratorEmail;
                }
                if (threadCollaborators[i].usersInfo[0] && threadCollaborators[i].usersInfo[0].photoUrl) {
                    var threadCollaboratorPhotoUrl = threadCollaborators[i].usersInfo[0].photoUrl;
                } else {
                    var threadCollaboratorPhotoUrl = setAvatar(i, displayName[0]);
                }

                var contact = CardService.newDecoratedText()
                    .setStartIcon(CardService.newIconImage()
                        .setIconUrl(threadCollaboratorPhotoUrl)
                        .setImageCropType(CardService.ImageCropType.CIRCLE))
                    .setText(displayName)
                    .setBottomLabel(collaboratorBottomLabel)
                    .setOnClickAction(CardService.newAction()
                        .setFunctionName("contactInfo")
                        .setParameters({
                            "name": name,
                            "contactEmail": collaboratorEmail ? collaboratorEmail : "",
                            "contactId": contactId == null ? "null" : contactId,
                            "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard,
                            "routeTo": "threadCollaboratorsCard",
                            "fromThreadCollaboratorsCard": "true",
                            "allEmail": allEmail.toString()
                        })
                        .setLoadIndicator(CardService.LoadIndicator.SPINNER))
                    .setSwitchControl(checkboxOnThreadContactsCard)
                threadCollaboratorsSection.addWidget(contact);
            }
        }
        threadCollaboratorsSection.addWidget(clearSelectionWidget);
        card.addSection(threadCollaboratorsSection);
    } else {
        threadCollaboratorsSection.addWidget(CardService.newTextParagraph().setText(lang.noContactText));
        card.addSection(threadCollaboratorsSection);
    }

    if (domainGroups.length > 0) {
        var sectionGroup = CardService.newCardSection().addWidget(CardService.newDecoratedText().setText("<b>" + lang.textDomainGroups + "<b>"));
        card.addSection(sectionGroup);
        let sectionOfGroupMember = CardService.newCardSection();
        for (var i = 0; i < domainGroups.length; i++) {
            let groupEmailID = domainGroups[i].userOrGroupEmailId;
            let groupIconUrl = setAvatar(1, groupEmailID[0]);
            sectionOfGroupMember.addWidget(CardService.newDecoratedText()
                .setStartIcon(CardService.newIconImage()
                    .setIconUrl(groupIconUrl)
                    .setImageCropType(CardService.ImageCropType.CIRCLE))
                .setText(groupEmailID)
                .setBottomLabel(lang.textViewGroupMembers)
                .setOnClickAction(CardService.newAction()
                    .setFunctionName("viewGroupMembers")
                    .setParameters({ "groupEmailID": groupEmailID }))
            )
        }
        card.addSection(sectionOfGroupMember);
    }

    var planName = setPlanNameInHeader();
    var planNameAction = CardService.newCardAction()
        .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

    card.setFixedFooter(fixedFooter)
    card.addCardAction(planNameAction);
    card.addCardAction(cardAction);
    return card.build();
}

function selectAllClick(e) {
    var parameters = e.parameters;
    var composeEmail = parameters['composeEmail'];
    var allEmail = e.parameters.allEmail;
    var selectAll = e.parameters.selectAll;
    var comingFromEmailCollaboratorsCard = e.parameters.comingFromEmailCollaboratorsCard;
    console.log("allEmail: ", allEmail);

    selectAll = selectAll == "true" ? true : false;
    selectAll = !selectAll; //toggling value on each click

    var userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty('isAllSelected', selectAll.toString());
    userProperties.deleteProperty('selectedEmailArray'); // to delete all the pre selected emails from array

    var card = createThreadCollaboratorsCard(e, allEmail, null, composeEmail, comingFromEmailCollaboratorsCard, selectAll);
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function clearSearchCollaboratorClick(e) {
    var parameters = e.parameters;
    var composeEmail = parameters['composeEmail'];
    var allEmail = e.parameters.allEmail;
    console.log("allEmail: ", allEmail);

    var selectAll = e.parameters.selectAll;
    var comingFromEmailCollaboratorsCard = e.parameters.comingFromEmailCollaboratorsCard;

    var userProperties = PropertiesService.getUserProperties();
    var isAllSelected = userProperties.getProperty('isAllSelected');

    selectAll = selectAll == "true" && isAllSelected == "true" ? true : false;


    var card = createThreadCollaboratorsCard(e, allEmail, null, composeEmail, comingFromEmailCollaboratorsCard, selectAll);
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function searchCollaboratorClick(e) {
    
    var searchCollaborator = e.formInput.searchCollaborator;
    var parameters = e.parameters;
    var composeEmail = e.parameters['composeEmail'];
    var allEmail = e.parameters.allEmail;

    var selectAll = e.parameters.selectAll;
    var comingFromEmailCollaboratorsCard = e.parameters.comingFromEmailCollaboratorsCard;

    var userProperties = PropertiesService.getUserProperties();
    var isAllSelected = userProperties.getProperty('isAllSelected');

    selectAll = selectAll == "true" && isAllSelected == "true" ? true : false;

    var collaboratorSuggestions = parameters['collaboratorSuggestionsArray'].split(",");

    console.log("collaboratorSuggestions: ", collaboratorSuggestions);
    console.log(collaboratorSuggestions.indexOf(searchCollaborator));
    console.log("e.formInput.searchCollaborator: ", searchCollaborator);

    if (typeof searchCollaborator != 'undefined' && searchCollaborator != "") {

        if (collaboratorSuggestions.toString().toLowerCase().includes(searchCollaborator.toLowerCase())) {

            var card = createThreadCollaboratorsCard(e, allEmail, searchCollaborator, composeEmail, comingFromEmailCollaboratorsCard, selectAll);
            var navigation = CardService.newNavigation()
                .updateCard(card);
            var actionResponse = CardService.newActionResponseBuilder()
                .setNavigation(navigation)
                ;
            return actionResponse.build();
        } else {
            let collaborator_name = searchCollaborator;
            let collaboratorNotExist = getLanguageText(lang.textCollaboratorDoesNotExist, { collaborator_name });
            return CardService.newActionResponseBuilder()
                .setNotification(CardService.newNotification()
                    .setText(collaboratorNotExist)
                    .setType(CardService.NotificationType.INFO))
                .build();
        }
    } else {

        var card = createThreadCollaboratorsCard(e, allEmail, null, composeEmail, comingFromEmailCollaboratorsCard, selectAll);
        var navigation = CardService.newNavigation()
            .updateCard(card);
        var actionResponse = CardService.newActionResponseBuilder()
            .setNavigation(navigation);
        return actionResponse.build();
    }
}

function clearSelectionButtonClickThreadCollaboratorsCard(e) {
    var parameters = e.parameters;
    var composeEmail = parameters['composeEmail'];
    var allEmail = e.parameters.allEmail;
    console.log("allEmail: ", allEmail);

    var selectAll = e.parameters.selectAll;
    var comingFromEmailCollaboratorsCard = e.parameters.comingFromEmailCollaboratorsCard;
    selectAll = selectAll == "true" ? true : false;

    var userProperties = PropertiesService.getUserProperties();
    if (userProperties.getProperty('selectedEmailArray')) {
        userProperties.deleteProperty('selectedEmailArray'); // to delete all the pre selected emails from array
    }

    var card = createThreadCollaboratorsCard(e, allEmail, null, composeEmail, comingFromEmailCollaboratorsCard, selectAll);
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function collaboratorCheckboxChange(e) {

    var collaboratorIdorEmail = e.parameters.collaboratorIdorEmail;
    var userProperties = PropertiesService.getUserProperties();
    var selectedEmailArray = userProperties.getProperty('selectedEmailArray');
    if (selectedEmailArray) {
        selectedEmailArray = selectedEmailArray.split(",");
    } else {
        selectedEmailArray = [];
    }
    console.log("selectedEmailArray: ", selectedEmailArray);

    if (selectedEmailArray.includes(collaboratorIdorEmail)) { //if the user unselects the checkbox it will remove the collaborator from the array
        let index = selectedEmailArray.indexOf(collaboratorIdorEmail);
        selectedEmailArray.splice(index, 1);
        userProperties.setProperty('isAllSelected', "false");
    }

    var formInput = e.formInput;
    formInput = Object.keys(formInput);
    console.log("formInput keys: ", formInput);

    formInput.forEach(emailID => { // here emaiDId might be a contact id or a email id
        //removing people: string from formInput from selected People array
        if (!emailID.includes("@")) {
            emailID = emailID.replace("people:", "");
            if (emailID.includes("base/")) {
                emailID = emailID.split("base/")[1];
            }
        } else if (emailID.includes("people:")) {
            if (emailID.includes("@")) {
                emailID = emailID.replace("people:", "");
            }
        }

        if (selectedEmailArray.indexOf(emailID) == -1) {
            selectedEmailArray.push(emailID); // if collaborator is not in array then pushing into the same
        }
    })

    console.log("collaboratorCheckboxChange selectedEmailArray: ", selectedEmailArray);
    userProperties.setProperty('selectedEmailArray', selectedEmailArray.toString());
}