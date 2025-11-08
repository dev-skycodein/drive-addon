function createUserGroupsCard({ e, searchUserGroup = null, composeEmail = "false", homeScreen = "false" }) {

    var composeEmail = composeEmail;
    console.log("homeScreen : ", homeScreen);

    let dropdownItem1Value;
    if (e.commonEventObject.hostApp == "DRIVE") {
        dropdownItem1Value = lang.textInThisFile;
    }

    if (homeScreen == "true" || composeEmail == "true") {
        var selectFeature = CardService.newSelectionInput()
            .setType(CardService.SelectionInputType.DROPDOWN)
            .setFieldName("selectEmailCollaboratorsOrLabels")
            .addItem(lang.textContactList, "labels", false)
            .addItem(lang.textDomainGroups, "userGroups", true)
            .addItem(lang.textContacts, "allContacts", false)
            .setOnChangeAction(CardService.newAction()
                .setFunctionName("collaboratorLabelsDropdown")
                .setParameters({
                    "composeEmail": composeEmail,
                    "homeScreen": homeScreen
                }).setLoadIndicator(CardService.LoadIndicator.SPINNER));
    } else {
        var selectFeature = CardService.newSelectionInput()
            .setType(CardService.SelectionInputType.DROPDOWN)
            .setFieldName("selectEmailCollaboratorsOrLabels")
            .addItem(dropdownItem1Value, "emailCollaborators", false)
            .addItem(lang.textContactList, "labels", false)
            .addItem(lang.textDomainGroups, "userGroups", true)
            .addItem(lang.textContacts, "allContacts", false)
            .setOnChangeAction(CardService.newAction()
                .setFunctionName("collaboratorLabelsDropdown")
                .setParameters({
                    "composeEmail": composeEmail,
                    "homeScreen": homeScreen
                }).setLoadIndicator(CardService.LoadIndicator.SPINNER));
    }

    var userProperties = PropertiesService.getUserProperties();

    var addRecipientsTo = userProperties.getProperty('addRecipientsTo');
    console.log("addRecipientsTo: ", addRecipientsTo);
    var selectMessageText = "";

    if (composeEmail == "true") {
        let field_name = addRecipientsTo.toUpperCase();
        selectMessageText = getLanguageText(lang.textSelectDomainGroups, { field_name });
    }
    if (composeEmail == "true") {
        var selectMessage = CardService.newDecoratedText()
            .setText("<i>" + selectMessageText + "</i>")
            .setWrapText(true)

        var sectionSelectMessage = CardService.newCardSection().addWidget(selectMessage);
    }

    var sectionSelect = CardService.newCardSection().addWidget(selectFeature);

    var searchUserGroupInput = CardService.newTextInput()
        .setFieldName('Search')
        .setTitle(lang.textSearch)
        .setValue(searchUserGroup == null ? "" : searchUserGroup)

    var userGroupsSection = CardService.newCardSection();

    var clearSelectionButton = CardService.newTextButton()
        .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
        .setOnClickAction(CardService.newAction()
            .setFunctionName("clearUserGroupSelectionButtonClick")
            .setParameters({
                "composeEmail": composeEmail,
                "homeScreen": homeScreen
            }));

    var createNewAndClearButtons = CardService.newDecoratedText()
        .setText(" ")
        .setButton(clearSelectionButton);

    hitCreateSessionAPI();
    var url = gscBaseUrl + "/api/gmailAddOn/domainGroups?emailId=" + Session.getEffectiveUser().getEmail();
    console.log("url: ", url);

    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
        "method": 'get',
        'contentType': 'application/json',
        "headers": header
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log("User group API response.getResponseCode(): ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
        console.log("User group successfully hit");

        var userGroups = response.getContentText()
        userGroups = JSON.parse(userGroups)
        console.log("User group userGroups: ", userGroups);

    }

    var userGroupEmailIds = [];
    userGroupEmailIds = userGroups.map(userGroup => {
        return userGroup.DomainGroupEmailId;
    })

    console.log("userGroupEmailIds: ", userGroupEmailIds);

    var noUserGroupsWidget = CardService.newDecoratedText().setText(lang.textNoDomainGroupsFound);

    if (userGroups.length > 0) {

        if (searchUserGroup == null && userGroups.length > 80) { // without null condition, below msg was showing even with 1 contact.
            let limit_for = 80;
            let type_of_information = lang.textDomainGroups;
            let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
            userGroupsSection.addWidget(CardService.newTextParagraph().setText(limitMessage));
        } else if (searchUserGroup != null) {
            var userGroupCount = 0;
            for (var i = 0; i < userGroups.length; i++) {
                if (userGroups[i].DomainGroupEmailId.toLowerCase().includes(searchUserGroup.toLowerCase())) {
                    userGroupCount++;
                    if (userGroupCount > 80) {
                        break;
                    }
                }
            }// for loop closed
            if (userGroupCount > 80) {
                let limit_for = 80;
                let type_of_information = lang.textDomainGroups;
                let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })

                userGroupsSection.addWidget(CardService.newTextParagraph().setText(limitMessage))
            }
        }

        userGroupsSection.addWidget(searchUserGroupInput);

        var searchButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + lang.textSearch + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("searchUserGroupButtonClick")
                .setParameters({
                    "userGroupEmailIds": userGroupEmailIds.toString(),
                    "composeEmail": composeEmail,
                    "homeScreen": homeScreen
                }))

        var clearSearchButton = CardService.newTextButton()
            .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("clearSearchUserGroupButtonClick")
                .setParameters({
                    "composeEmail": composeEmail,
                    "homeScreen": homeScreen
                }))

        var buttonSet = CardService.newButtonSet()
            .addButton(searchButton)
            .addButton(clearSearchButton);
        userGroupsSection.addWidget(buttonSet);

        if (searchUserGroup == null && userGroups.length > 80) {
            let no_of_results = 80;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            userGroupsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
        } else if (searchUserGroup == null) {
            let no_of_results = userGroups.length;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            userGroupsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
            if (userGroups.length == 0) {
                userGroupsSection.addWidget(noUserGroupsWidget);
            }
        } else if (searchUserGroup != null) {

            console.log("userGroupCount: ", userGroupCount);

            if (userGroupCount > 80) {
                let no_of_results = 80;
                let recordToShow = getLanguageText(lang.textResults, { no_of_results })
                userGroupsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
            } else {
                let no_of_results = userGroupCount;
                let recordToShow = getLanguageText(lang.textResults, { no_of_results })
                userGroupsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
            }
        }

        console.log("searchUserGroup: ", searchUserGroup);
        var widgetCount = 0;
        for (var i = 0; i < userGroups.length; i++) {

            var name = userGroups[i].DomainGroupName;
            name = name.replace("(Shared)", "");
            name = name.replace(/\s/g, "+");

            var userIconUrl = setAvatar(i, name);

            var checkboxOnLabelsCard = CardService.newSwitch()
                .setFieldName("userGroupEmail:" + userGroups[i].DomainGroupEmailId)
                .setValue(false)
                .setControlType(
                    CardService.SwitchControlType.CHECK_BOX)

            if (searchUserGroup != null) {

                if (userGroups[i].DomainGroupEmailId.includes(searchUserGroup.toLowerCase())) {

                    var labelName = CardService.newDecoratedText()
                        .setStartIcon(CardService.newIconImage()
                            .setIconUrl("https://gmailaddon.gmailsharedcontacts.com/images/seeContact.jpg")
                            .setAltText(lang.textSeeContacts))
                        .setTopLabel(lang.textSeeContacts + " >>")
                        .setText(userGroups[i].DomainGroupName)
                        .setBottomLabel(userGroups[i].DomainGroupEmailId)
                        .setOnClickAction(CardService.newAction()
                            .setFunctionName("userGroupSelection")
                            .setParameters({
                                'userGroupEmail': userGroups[i].DomainGroupEmailId,
                                "composeEmail": composeEmail
                            }))

                    if (composeEmail == "true") {
                        labelName.setSwitchControl(checkboxOnLabelsCard)
                    }

                    userGroupsSection.addWidget(labelName);

                    widgetCount++;
                    if (widgetCount > 80) {
                        widgetCount = 0;
                        break;
                    }
                }
            } else {
                var labelName = CardService.newDecoratedText()
                    .setStartIcon(CardService.newIconImage()
                        .setIconUrl("https://gmailaddon.gmailsharedcontacts.com/images/seeContact.jpg")
                        .setAltText(lang.textSeeContacts))
                    .setTopLabel(lang.textSeeContacts + " >>")
                    .setText(userGroups[i].DomainGroupName)
                    .setBottomLabel(userGroups[i].DomainGroupEmailId)
                    .setOnClickAction(CardService.newAction()
                        .setFunctionName("userGroupSelection")
                        .setParameters({ 'userGroupEmail': userGroups[i].DomainGroupEmailId, "composeEmail": composeEmail }))

                if (composeEmail == "true") {
                    labelName.setSwitchControl(checkboxOnLabelsCard)
                }

                userGroupsSection.addWidget(labelName);
            }
        }
        if (composeEmail == "true") {
            userGroupsSection.addWidget(createNewAndClearButtons);
        }

    } else { // No Domain groups found
        userGroupsSection.addWidget(noUserGroupsWidget);
    }

    var card = CardService.newCardBuilder();

    card.addSection(sectionSelect)

    if (userGroups.length > 0) {

        if (composeEmail == "true") {
            card.addSection(sectionSelectMessage);
        }

    }
    card.addSection(userGroupsSection);
    var planName = setPlanNameInHeader();
    var planNameAction = CardService.newCardAction()
        .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

    card.addCardAction(planNameAction);
    card.addCardAction(cardAction);
    return card.build();
}

function searchUserGroupButtonClick(e) {

    var searchUserGroup = e.formInput.Search;
    var parameters = e.parameters;
    var composeEmail = parameters['composeEmail'];
    var userGroupEmailIds = parameters['userGroupEmailIds'].split(",");
    var homeScreen = parameters['homeScreen'];
    console.log("userGroupEmailIds: ", userGroupEmailIds);
    // console.log(userGroupEmailIds.indexOf(searchUserGroup));
    console.log("searchUserGroupButtonClick e.formInput.Search: ", searchUserGroup);
    // var dropdownValue = e.formInputs.selectEmailCollaboratorsOrLabels[0];
    if (typeof searchUserGroup != 'undefined' && searchUserGroup != "") {

        if (userGroupEmailIds.toString().toLowerCase().includes(searchUserGroup.toLowerCase())) {
            var card = createUserGroupsCard({ e: e, searchUserGroup: searchUserGroup, composeEmail: composeEmail, homeScreen: homeScreen });
            var navigation = CardService.newNavigation()
                .updateCard(card);
            var actionResponse = CardService.newActionResponseBuilder()
                .setNavigation(navigation)
                ;
            return actionResponse.build();
        } else {
            let user_group_email = searchUserGroup;
            let collaboratorNotExist = getLanguageText(lang.textUserGroupDoesNotExist, { user_group_email });
            return showNotification(collaboratorNotExist);
        }
    } else {

        var card = createUserGroupsCard({ e: e, composeEmail: composeEmail, homeScreen: homeScreen });
        var navigation = CardService.newNavigation()
            .updateCard(card);
        var actionResponse = CardService.newActionResponseBuilder()
            .setNavigation(navigation);
        return actionResponse.build();
    }
}

function clearSearchUserGroupButtonClick(e) {
    var composeEmail = e.parameters['composeEmail'];
    var homeScreen = e.parameters['homeScreen'];
    var card = createUserGroupsCard({ e: e, composeEmail: composeEmail, homeScreen: homeScreen });
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function clearUserGroupSelectionButtonClick(e) {
    var composeEmail = e.parameters['composeEmail'];
    var homeScreen = e.parameters['homeScreen'];
    var card = createUserGroupsCard({ e: e, composeEmail: composeEmail, homeScreen: homeScreen });
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function retrieveEmailsUsingUserGroupsEmail(selectedUserGroupArray) {

    var allEmailIds = [];
    selectedUserGroupArray.forEach(GROUP_EMAIL => {

        if (GROUP_EMAIL.includes("#")) {
            GROUP_EMAIL = GROUP_EMAIL.replace(/#/g, "%23")
        }

        hitCreateSessionAPI();
        var url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + GROUP_EMAIL;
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
            // console.log("responseData: ", responseData);
            var usersEmail = responseData.map(data => {
                return data.memberEmail;
            })

        }

        console.log("Group " + GROUP_EMAIL + " has " + usersEmail.length + " members: " + usersEmail);
        allEmailIds = allEmailIds.concat(usersEmail);
    })

    var allValidContactEmailIds = [];
    allEmailIds.forEach(emailId => { // it will remove the invalid email ids
        if (typeof emailId != "undefined" && validateEmail(emailId)) {
            allValidContactEmailIds.push(emailId)
        }
    })
    return allValidContactEmailIds;
}
function userGroupSelection(e) {
    var userGroupEmail = e.parameters.userGroupEmail;
    var composeEmail = e.parameters.composeEmail;
    var card = createUserGroupContactsCard(e, userGroupEmail, null, composeEmail);

    var navigation = CardService.newNavigation()
        .pushCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}