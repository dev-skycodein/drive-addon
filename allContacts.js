function createAllContactsCard({ e, searchContact = null, composeEmail = "false", homeScreen = "false" }) {

    var contactToSearch = searchContact ? searchContact.trim() : searchContact;
    var composeEmail = composeEmail;
    var accountId = getSelf();
    var userProperties = PropertiesService.getUserProperties();
    console.log("createAllContactsCard homeScreen: ", homeScreen);

    let dropdownItem1Value;
    if (e.commonEventObject.hostApp == "DRIVE") {
        dropdownItem1Value = lang.textInThisFile;
    }

    if (homeScreen == "true" || composeEmail == "true") {
        var selectFeature = CardService.newSelectionInput()
            .setType(CardService.SelectionInputType.DROPDOWN)
            .setFieldName("selectEmailCollaboratorsOrLabels")
            .addItem(lang.textContactList, "labels", false)
            .addItem(lang.textDomainGroups, "userGroups", false)
            .addItem(lang.textContacts, "allContacts", true)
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
            .addItem(lang.textDomainGroups, "userGroups", false)
            .addItem(lang.textContacts, "allContacts", true)
            .setOnChangeAction(CardService.newAction()
                .setFunctionName("collaboratorLabelsDropdown")
                .setParameters({
                    "composeEmail": composeEmail,
                    "homeScreen": homeScreen
                }).setLoadIndicator(CardService.LoadIndicator.SPINNER));
    }

    var sectionSelect = CardService.newCardSection().addWidget(selectFeature);

    hitCreateSessionAPI();

    if (contactToSearch != null) { // user tries to search contacts in global contacts base
        var url_Contacts = gscBaseUrl + `/api/contact/search?q=${contactToSearch}&pageSize=81&page=1`;
    } else { // Getting contacts from my contacts
        var url_Contacts = gscBaseUrl + `/api/labels/6/contacts?ownerId=${accountId}&pageSize=81&page=1`;
    }
    console.log("API URL: ", url_Contacts);


    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
        "method": 'get',
        'contentType': 'application/json',
        "headers": header
    };

    response_contacts = UrlFetchApp.fetch(url_Contacts, options);

    if (response_contacts.getResponseCode() == "200") {

        response_contacts = JSON.parse(response_contacts.getContentText());
        var totalRecords = response_contacts.pages.totalRecords;
        var contacts = response_contacts.contacts; // retrieving contacts of the group
        console.log("totalRecords: ", totalRecords)
        if (totalRecords > 0) {
            let count = 0;
            contacts.map(contact => {
                if (count < 81) {
                    console.log(`contact: ${count}`, contact); // just to log contact details in GCP
                    count++;
                }
            })
        }
    }
    // }

    var clearSelectionButton = CardService.newTextButton()
        .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
        .setOnClickAction(CardService.newAction()
            .setFunctionName("clearSelectionInContactsBaseCard")
            .setParameters({
                // "domainGroupId": domainGroupId,
                "composeEmail": composeEmail,
                "homeScreen": homeScreen
            }));

    var clearSelectionWidget = CardService.newDecoratedText()
        .setText(" ")
        .setButton(clearSelectionButton)

    var fixedFooter = CardService.newFixedFooter()
        .setPrimaryButton(CardService.newTextButton()
            .setText(lang.shareContacts).setBackgroundColor("#4a84f2")
            .setOnClickAction(CardService.newAction()
                .setFunctionName("shareContactClick")
                .setParameters({
                    "routeTo": "allContactsCard"
                }))
        );

    var card = CardService.newCardBuilder()
    console.log("totalRecords : ", totalRecords);
    if (totalRecords > 0) {
        card.setFixedFooter(fixedFooter)
    }
    card.addSection(sectionSelect);

    var contactsSection = CardService.newCardSection();
    console.log("No of contacts: => ", totalRecords);
    if (totalRecords > 80) {
        let limit_for = 80;
        let type_of_information = lang.textContacts;
        let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
        contactsSection.addWidget(CardService.newTextParagraph().setText(limitMessage))
    }

    var searchContact = CardService.newTextInput()
        .setFieldName('searchContact')
        .setTitle(lang.textSearchContact).setValue(searchContact == null ? "" : contactToSearch)
    contactsSection.addWidget(searchContact);

    var searchContactButton = CardService.newTextButton()
        .setText("<font color='#4a84f2'>" + lang.textSearch + "</font>")
        .setOnClickAction(CardService.newAction()
            .setFunctionName("searchContactInContactsBase")
            .setParameters({
                "composeEmail": composeEmail,
                "homeScreen": homeScreen
            }))

    var clearSearchContactButton = CardService.newTextButton()
        .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
        .setOnClickAction(CardService.newAction()
            .setFunctionName("clearSearchInContactsBase")
            .setParameters({
                "composeEmail": composeEmail,
                "homeScreen": homeScreen
            }))

    var buttonSet = CardService.newButtonSet()
        .addButton(searchContactButton)
        .addButton(clearSearchContactButton);

    if (totalRecords > 0) {

        contactsSection.addWidget(buttonSet);

        if (
            totalRecords > 80) {
            let no_of_results = 80;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
        } else {
            let no_of_results = totalRecords;
            let recordToShow = getLanguageText(lang.textResults, { no_of_results })
            contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
        }

        var contactArray = userProperties.getProperty('selectedContactArray');
        var selectedContactArray = [];
        if (contactArray) {
            selectedContactArray = contactArray.split(",")
        }
        console.log("createThreadCollaboratorsCard selectedContactArray: ", selectedContactArray);

        var widgetCount = 0;
        for (var i = 0; i < contacts.length; i++) {
            console.log("in: ", contacts[i].name);

            var email = contacts[i].email;
            var phone = contacts[i].phoneNumber;
            if (email) {
                email = contacts[i].email;
            } else if (phone) {
                email = phone.phoneNumber;
            } else {
                email = " ";
            }

            var contactJobTitle = contacts[i].jobTitle;
            var contactCompanyName = contacts[i].company;
            console.log("contactJobTitle: ", contactJobTitle, "\ncontactCompanyName: ", contactCompanyName);

            var contactBottomLabel;
            var contactBottomArray = [];

            if (contactJobTitle) {
                contactBottomArray.push(contactJobTitle);
            }
            if (contactCompanyName) {
                contactBottomArray.push(contactCompanyName);
            }
            if (contacts[i].phoneNumber) {
                contactBottomArray.push(contacts[i].phoneNumber)
            }
            console.log("contactBottomArray: ", contactBottomArray);
            contactBottomLabel = contactBottomArray.length > 0 ? contactBottomArray.splice(0, 2) : " ";
            var contactId = contacts[i].id;
            console.log("createAllContactsCard contactId: ", contactId);

            var checkboxOnAllContactsCard = CardService.newSwitch()
                .setFieldName("contactId:" + contactId)
                .setValue(false)
                .setOnChangeAction(CardService.newAction()
                    .setFunctionName("toggleCheckboxInContactsBase")
                    .setParameters({ "collaboratorId": contactId }))
                .setSelected((
                    selectedContactArray.length > 0
                    && selectedContactArray.indexOf(contactId) != -1
                ) ? true : false)
                .setControlType(
                    CardService.SwitchControlType.CHECK_BOX)

            if (i < 80) {
                var displayName = contacts[i].name;

                if (contacts[i].name == null || contacts[i].name == "") {
                    name = email;
                    displayName = email;
                }
                var userIconUrl;
                if (!contacts[i].hasImage) { // When “hasImage“ = false, the Picture field will carry the URL of an image.
                    userIconUrl = contacts[i].picture;
                } else { // When “hasImage“ = true, the Picture field will carry the Base64 string of an image.
                    userIconUrl = "data:image/jpg;base64," + contacts[i].picture;
                }

                var contact = CardService.newDecoratedText()
                    .setStartIcon(CardService.newIconImage()
                        .setIconUrl(userIconUrl)
                        .setImageCropType(CardService.ImageCropType.CIRCLE))
                    .setText(displayName)
                    .setBottomLabel(contactBottomLabel)
                    .setOnClickAction(CardService.newAction()
                        .setFunctionName("contactInfo")
                        .setParameters({
                            'contactEmail': email ? email : "",
                            'contactId': contactId,
                            'routeTo': 'allContactsCard' // added routeTo parameter so that we know from where the contact card is opened
                        })
                        .setLoadIndicator(CardService.LoadIndicator.SPINNER))
                    .setSwitchControl(checkboxOnAllContactsCard)
                if (contacts[i].type == "user") { // user means it a directory contact
                    contact.setTopLabel("Directory profile");
                }
                contactsSection.addWidget(contact);
            }
        }
        contactsSection.addWidget(clearSelectionWidget);

        if (composeEmail == "true") {
            var addRecipientsTo = userProperties.getProperty('addRecipientsTo');
            console.log("addRecipientsTo: ", addRecipientsTo);
            var fixedFooterAddRecipient = CardService.newFixedFooter()
                .setPrimaryButton(CardService.newTextButton()
                    .setText(lang.textAddRecipients).setBackgroundColor("#4a84f2")
                    .setOnClickAction(CardService.newAction()
                        .setFunctionName("runAddRecipientsGroupContacts")
                        .setParameters({
                            "addRecipientsTo": addRecipientsTo,
                            "nbOfContact": totalRecords.toString()
                        }))
                );
            card.setFixedFooter(fixedFooterAddRecipient)
        }

        card.addSection(contactsSection);
    } else {
        contactsSection.addWidget(buttonSet);
        contactsSection.addWidget(CardService.newTextParagraph().setText(lang.noContactText));
        card.addSection(contactsSection);
    }
    var planName = setPlanNameInHeader();
    var planNameAction = CardService.newCardAction()
        .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

    card.addCardAction(planNameAction);
    card.addCardAction(cardAction);
    return card.build();
}

function searchContactInContactsBase(e) {
    var searchContact = e.formInput.searchContact;
    console.log(searchContact);
    if (searchContact) {
        searchContact = searchContact.trim(); // trimming leading and trailing white spaces
    }
    var composeEmail = e.parameters['composeEmail'];
    var homeScreen = e.parameters['homeScreen'];

    var card = createAllContactsCard({ e, searchContact, composeEmail, homeScreen });
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function clearSearchInContactsBase(e) {

    var composeEmail = e.parameters['composeEmail'];
    var homeScreen = e.parameters['homeScreen'];
    var card = createAllContactsCard({ e, composeEmail, homeScreen });
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}

function toggleCheckboxInContactsBase(e) {

    var collaboratorId = e.parameters.collaboratorId;
    var userProperties = PropertiesService.getUserProperties();
    var selectedContactArray = userProperties.getProperty('selectedContactArray');
    if (selectedContactArray) {
        selectedContactArray = selectedContactArray.split(",");
    } else {
        selectedContactArray = [];
    }
    console.log("selectedContactArray: ", selectedContactArray);

    if (selectedContactArray.includes(collaboratorId)) { //if the user unselects the checkbox it will remove the collaborator from the array
        let index = selectedContactArray.indexOf(collaboratorId);
        selectedContactArray.splice(index, 1);
        //   userProperties.setProperty('isAllSelected', "false");
    }

    var formInput = e.formInput;
    formInput = Object.keys(formInput);
    console.log("formInput keys: ", formInput);

    formInput.forEach(id => { // here id is contact id
        //removing contactId string from formInput from selected contact array
        if (id.includes("contactId:")) {
            id = id.replace("contactId:", "");
        }

        if (selectedContactArray.indexOf(id) == -1) {
            selectedContactArray.push(id); // if collaborator is not in array then pushing into the same
        }
    })

    console.log("toggleCheckboxInContactsBase selectedContactArray: ", selectedContactArray);
    userProperties.setProperty('selectedContactArray', selectedContactArray.toString());
}

function clearSelectionInContactsBaseCard(e) {
    console.log("clearSelectionInContactsBaseCard e: ", e);
    // var domainGroupId = parameters['domainGroupId'];
    var composeEmail = e.parameters['composeEmail'];
    var homeScreen = e.parameters['homeScreen'];
    var userProperties = PropertiesService.getUserProperties();
    if (userProperties.getProperty('selectedContactArray')) {
        userProperties.deleteProperty('selectedContactArray'); // to delete all the pre selected contacts from array
    }

    var card = createAllContactsCard({ e, composeEmail, homeScreen });
    var navigation = CardService.newNavigation()
        .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
    return actionResponse.build();
}