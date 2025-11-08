function onDriveItemsSelected(e) {
    console.log("onDriveItemsSelected e: ", e);
    

    /****************** Routing ***************/
    var userProperties = PropertiesService.getUserProperties();
    var routeTo = userProperties.getProperty('routeTo');
    var activeCursorItemId = userProperties.getProperty('activeCursorItemId');

    console.log("routeTo:", routeTo);
    if (routeTo == "labelsCard" && e.drive.activeCursorItem.id == activeCursorItemId) {

        var userProperties = PropertiesService.getUserProperties();
        userProperties.deleteProperty('routeTo');
        userProperties.deleteProperty('activeCursorItemId');
        userProperties.deleteProperty('currentCollaborator');

        var groupName = [];

        hitCreateSessionAPI();
        var url = gscBaseUrl + "/api/labels?";// standalone API
        console.log("api /api/labels? url: ", url);

        var cookieRetrieved = userProperties.getProperty('cookie');

        var header = { 'Cookie': cookieRetrieved };
        var options = {
            "method": 'get',
            'contentType': 'application/json',
            "headers": header
        };

        var response = UrlFetchApp.fetch(url, options);
        if (response.getResponseCode() == "200") {
            response = JSON.parse(response.getContentText());
            console.log("/api/labels? API response: ", response);

            var groups = response.contactsGroups;

            groupName = groups.map(group => {
                return group.name;
            })
            var composeEmail = "false";
            if (groupName.length == 0) {

                console.log("drive.js response.systemGroups: ", response.systemGroups);
                if (response.systemGroups.length == 0) {
                    return groupSelect(e, "6", null, composeEmail); // 6 is the id of my contacts label (system-group)
                } else {
                    var noContactListCard = CardService.newCardBuilder()
                        .addSection(CardService.newCardSection()
                            .addWidget(CardService.newTextParagraph()
                                .setText(lang.textNoContactListsFound))
                        ).build();
                    return noContactListCard;
                }
            } else {
                return createLabelCard({ e: e, composeEmail: composeEmail });
            }
        }
    } else if (routeTo == "threadCollaboratorsCard" && e.drive.activeCursorItem.id == activeCursorItemId) {

        userProperties.deleteProperty('routeTo');
        userProperties.deleteProperty('messageId');
        userProperties.deleteProperty('currentCollaborator');

    } else if (routeTo == "userGroupsCard" && e.drive.activeCursorItem.id == activeCursorItemId) {

        userProperties.deleteProperty('routeTo');
        userProperties.deleteProperty('messageId');
        userProperties.deleteProperty('currentCollaborator');

        return createUserGroupsCard({ e: e })

    } else {
        var userProperties = PropertiesService.getUserProperties();
        if (userProperties.getProperty('routeTo')) {
            userProperties.deleteProperty('routeTo');
        }
        if (userProperties.getProperty('activeCursorItemId')) {
            userProperties.deleteProperty('activeCursorItemId');
        }
        if (e.drive.activeCursorItem.id != activeCursorItemId) { // means different file is selected
            userProperties.deleteProperty('currentCollaborator');
        }
    }
    /****************** /Routing ***************/

    return contextualCard(e);
}

function buildDriveContextualCard(e) {
    
    console.log("buildDriveContextualCard e: ", e);
    console.log("e.drive.selectedItems: ", e.drive.selectedItems);
    let userProperties = PropertiesService.getUserProperties();
    /********** activeCursorItem */
    let activeFileOrFolder = DriveApp.getFolderById(e.drive.activeCursorItem.id);
    console.log("activeFileOrFolder.getName(): ", activeFileOrFolder.getName());

    let allEmail = [];

    let ownerEmail = activeFileOrFolder.getOwner();
    ownerEmail = ownerEmail.getEmail()
    console.log("activeFileOrFolder ownerEmail: ", ownerEmail);
    allEmail.push(ownerEmail);

    var currentCollaborator;
    if (userProperties.getProperty('currentCollaborator')) {
        // it means the card is building after closing of GSC popup hence the collaborator is avaible in the user properties
        currentCollaborator = userProperties.getProperty('currentCollaborator');
        console.log("buildDriveContextualCard currentCollaborator: ", currentCollaborator)
        ownerEmail = currentCollaborator; // to show currentCollaborator instead of owner of the file
    }

    let editors = activeFileOrFolder.getEditors();
    for (let i = 0; i < editors.length; i++) {
        console.log("editors ", i, ": ", editors[i].getEmail());
        allEmail.push(editors[i].getEmail());
    }

    let viewers = activeFileOrFolder.getViewers();
    for (let i = 0; i < viewers.length; i++) {
        console.log("viewers ", i, ": ", viewers[i].getEmail());
        allEmail.push(viewers[i].getEmail());
    }
    console.log("activeFileOrFolder allEmail: ", allEmail);

    /********** /activeCursorItem */

    let selectedItems = e.drive.selectedItems;
    let selectedItemsIDs = selectedItems.map(item => { // to retrieve only the IDs
        return item.id;
    }).filter(itemId => {
        return itemId != e.drive.activeCursorItem.id // to remove activeCursor Id
    })
    console.log("selectedItemsIDs: ", selectedItemsIDs);

    selectedItemsIDs.map(id => {
        let tempFOF = DriveApp.getFolderById(id);
        allEmail.push(tempFOF.getOwner().getEmail());

        let editors = tempFOF.getEditors();
        for (let i = 0; i < editors.length; i++) {
            allEmail.push(editors[i].getEmail());
        }

        let viewers = tempFOF.getViewers();
        for (let i = 0; i < viewers.length; i++) {
            allEmail.push(viewers[i].getEmail());
        }
    })

    allEmail = getUnique(allEmail);
    for (var i = 0; i < allEmail.length; i++) {
        if (allEmail[i].includes("#")) {
            allEmail[i] = allEmail[i].replace(/#/g, "%23")
        }
    }
    console.log("drive.js allEmail: ", allEmail);

    var selectFeature = CardService.newSelectionInput()
        .setType(CardService.SelectionInputType.DROPDOWN)
        .setFieldName("selectEmailCollaboratorsOrLabels")
        .addItem(lang.textInThisFile, "emailCollaborators", true)
        .addItem(lang.textContactList, "labels", false)
        .addItem(lang.textDomainGroups, "userGroups", false)
        .addItem(lang.textContacts, "allContacts", false)
        .setOnChangeAction(CardService.newAction()
            .setFunctionName("collaboratorLabelsDropdown")
            .setParameters({
                "composeEmail": "false",
                "homeScreen": "false"
            }).setLoadIndicator(CardService.LoadIndicator.SPINNER));

    var sectionSelect = CardService.newCardSection().addWidget(selectFeature);

    hitCreateSessionAPI();
    let url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + ownerEmail;
    console.log("drive addon api url: ", url);

    let cookieRetrieved = userProperties.getProperty('cookie');

    let header = { 'Cookie': cookieRetrieved };
    let options = {
        "method": 'get',
        'contentType': 'application/json',
        "headers": header
    };

    let response = UrlFetchApp.fetch(url, options);
    console.log("addon api getResponseCode(): ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
        var responseData = response.getContentText()
        responseData = JSON.parse(responseData)
        console.log("addon api responseData: ", responseData);
        var owner = responseData[0];
    }
    // let owner = responseData.filter(data => {
    //     return ownerEmail.toLowerCase() == data.userOrGroupEmailId;
    // })
    // owner = owner[0];

    /********************* sections start */
    let sectionOwner = ownerSectionMethod({ e, ownerEmail: ownerEmail })

    let contactId = owner.usersInfo.length > 0 ? owner.usersInfo[0].googleId : "";
    var commentsSection = contactId ? commentSectionMethod({ contactId: contactId, contactEmail: ownerEmail }) : false;

    let sectionCollaboratorImage = collaboratorSectionMethod({ e: e, ownerEmail: ownerEmail, collaboratorsEmails: allEmail });
    /********************* sections end */

    let card = CardService.newCardBuilder();
    card.addSection(sectionSelect);
    card.addSection(sectionOwner);

    if (commentsSection) {
        card.addSection(commentsSection);
    }
    card.addSection(sectionCollaboratorImage);

    var planName = setPlanNameInHeader();
    var planNameAction = CardService.newCardAction()
        .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

    card.addCardAction(planNameAction);
    card.addCardAction(cardAction);
    return card.build();
}