function createLabelCard({ e, searchLabel = null, showLabelType = null, composeEmail = "false", homeScreen = "false" }) {

  console.log("composeEmail: ", composeEmail);
  var composeEmail = composeEmail;
  console.log("searchLabel: ", searchLabel);

  console.log("createLabelCard showLabelType: ", showLabelType);
  var showLabelType = showLabelType == undefined ? "ALL" : showLabelType;
  hitCreateSessionAPI();
  if (searchLabel) {

    searchLabel = searchLabel.trim();

    var searchString = encodeURIComponent(searchLabel); // to encode special symbols like converting ^ into %5E
    var url = gscBaseUrl + "/api/labels?pageSize=81&page=1&query=" + searchString;// standalone API

  } else {
    var url = gscBaseUrl + "/api/labels?";// standalone API
  }

  console.log("api api/labels? url: ", url);

  var userProperties = PropertiesService.getUserProperties();
  var cookieRetrieved = userProperties.getProperty('cookie');

  var header = { 'Cookie': cookieRetrieved };
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var response = UrlFetchApp.fetch(url, options);
  console.log("api/labels? result: ", response.getContentText());

  response = JSON.parse(response.getContentText());
  var totalRecords = response.pages.totalRecords;
  console.log("totalRecords: ", totalRecords);
  var data = response.contactsGroups;

  var sharedGroupData = [];
  var sharedWithMeGroupData = [];
  var notSharedGroupData = [];

  sharedGroupData = data.filter(data => {
    return data.status == "SHARED";
  })

  sharedWithMeGroupData = data.filter(data => {
    return data.status == "SHARED_WITH_ME";
  })

  notSharedGroupData = data.filter(data => {
    return data.status == "NOT_SHARED";
  })

  console.log("notSharedGroupData: ", notSharedGroupData);
  console.log("sharedGroupData: ", sharedGroupData);
  console.log("sharedWithMeGroupData: ", sharedWithMeGroupData);
  console.log("homeScreen homeScreen: ", homeScreen);

  let dropdownItem1Value;
  if (e.commonEventObject.hostApp == "DRIVE") {
    dropdownItem1Value = lang.textInThisFile;
  }

  if (homeScreen == "true" || composeEmail == "true") {
    var selectFeature = CardService.newSelectionInput()
      .setType(CardService.SelectionInputType.DROPDOWN)
      .setFieldName("selectEmailCollaboratorsOrLabels")
      .addItem(lang.textContactList, "labels", true)
      .addItem(lang.textDomainGroups, "userGroups", false)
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
      .addItem(lang.textContactList, "labels", true)
      .addItem(lang.textDomainGroups, "userGroups", false)
      .addItem(lang.textContacts, "allContacts", false)
      .setOnChangeAction(CardService.newAction()
        .setFunctionName("collaboratorLabelsDropdown")
        .setParameters({
          "composeEmail": composeEmail,
          "homeScreen": homeScreen
        }).setLoadIndicator(CardService.LoadIndicator.SPINNER));
  }

  var addRecipientsTo = userProperties.getProperty('addRecipientsTo');
  console.log("addRecipientsTo: ", addRecipientsTo);
  var selectMessageText = "";

  if (composeEmail == "true") {
    let field_name = addRecipientsTo.toUpperCase();
    selectMessageText = getLanguageText(lang.textSeeGroupsToAdd, { field_name });
  }

  if (composeEmail == "true") {
    var selectMessage = CardService.newDecoratedText()
      .setWrapText(true)
      .setText("<i>" + selectMessageText + "</i>")

    var sectionSelectMessage = CardService.newCardSection().addWidget(selectMessage);
  }

  var selectLabeltype = CardService.newSelectionInput()
    .setType(CardService.SelectionInputType.DROPDOWN)
    .setFieldName("selectLabeltype")
    .addItem(lang.textAll, "ALL", (showLabelType == undefined || showLabelType == "ALL") ? true : false)
    .addItem(lang.textShared, "SHARED", showLabelType == "SHARED" ? true : false)
    .addItem(lang.textNotShared, "NOT_SHARED", showLabelType == "NOT_SHARED" ? true : false)
    .addItem(lang.textSharedWithMe, "SHARED_WITH_ME", showLabelType == "SHARED_WITH_ME" ? true : false)
    .setOnChangeAction(CardService.newAction()
      .setFunctionName("selectLabelTypeClick")
      .setParameters({
        "composeEmail": composeEmail,
        "homeScreen": homeScreen
      }).setLoadIndicator(CardService.LoadIndicator.SPINNER));

  var sectionSelect = CardService.newCardSection().addWidget(selectFeature);
  var sectionLabelType = CardService.newCardSection().addWidget(selectLabeltype);

  var searchInput = CardService.newTextInput()
    .setFieldName('Search')
    .setTitle(lang.textSearchLabel)
    .setValue(searchLabel == null ? "" : searchLabel)

  var labelSection = CardService.newCardSection();

  var clearSelectionButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("clearSelectionButtonClick")
      .setParameters({
        "composeEmail": composeEmail,
        "homeScreen": homeScreen
      }));

  var action = CardService.newAction()
    .setFunctionName('createNewContactList')
    .setParameters({ "routeTo": "labelsCard" });

  var groups = data.map(group => {
    return group;
  });
  console.log("GROUPS: ", groups);

  var labelsCount = 0;

  if (totalRecords > 80) { // without null condition, below msg was showing even with 1 contact.
    let limit_for = 80;
    let type_of_information = lang.textContactList;
    let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
    labelSection.addWidget(CardService.newTextParagraph().setText(limitMessage));
  }

  var searchButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textSearch + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("searchButtonClick")
      .setParameters({
        "showLabelType": showLabelType,
        "composeEmail": composeEmail,
        "homeScreen": homeScreen
      }))

  var clearSearchButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("clearSearchButtonClick")
      .setParameters({
        "showLabelType": showLabelType,
        "composeEmail": composeEmail,
        "homeScreen": homeScreen
      }))

  var buttonSet = CardService.newButtonSet()
    .addButton(searchButton)
    .addButton(clearSearchButton);

  labelSection.addWidget(searchInput);
  labelSection.addWidget(buttonSet);

  if (totalRecords > 80) {
    let no_of_results = 80;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    labelSection.addWidget(CardService.newTextParagraph().setText(recordToShow));

  } else if (showLabelType == "ALL") {
    labelsCount = totalRecords;
    let no_of_results = totalRecords;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    labelSection.addWidget(CardService.newTextParagraph().setText(recordToShow));

  } else if (showLabelType == "SHARED") {
    labelsCount = sharedGroupData.length;
    let no_of_results = sharedGroupData.length;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    labelSection.addWidget(CardService.newTextParagraph().setText(recordToShow));

  } else if (showLabelType == "SHARED_WITH_ME") {
    labelsCount = sharedWithMeGroupData.length;
    let no_of_results = sharedWithMeGroupData.length;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    labelSection.addWidget(CardService.newTextParagraph().setText(recordToShow));

  } else if (showLabelType == "NOT_SHARED") {
    console.log("notSharedGroupData notSharedGroupData: ", notSharedGroupData);
    labelsCount = notSharedGroupData.length;
    let no_of_results = notSharedGroupData.length;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    labelSection.addWidget(CardService.newTextParagraph().setText(recordToShow));

  }
  console.log("searchLabel: ", searchLabel);
  for (var i = 0; i < groups.length; i++) {

    var name = groups[i].name.trim();
    name = name.replace("(Shared)", "");
    name = name.replace(/\s/g, "+");

    var userIconUrl = setAvatar(i, name);

    var isGroupShared = false;
    var isGroupSharedWithMe = false;
    var isGroupNotshared = false;

    for (var k = 0; k < sharedGroupData.length; k++) {
      if (groups[i].id == sharedGroupData[k].id) {
        isGroupShared = true;
        break;
      }

    }
    for (j in sharedWithMeGroupData) {
      if (groups[i].id == sharedWithMeGroupData[j].id) {
        isGroupSharedWithMe = true;
        break;
      }
    }
    for (j in notSharedGroupData) {
      if (groups[i].id == notSharedGroupData[j].id) {
        isGroupNotshared = true;
        break;
      }
    }

    var checkboxOnLabelsCard = CardService.newSwitch()
      .setFieldName("domainGroupId:" + groups[i].id)
      .setValue(false)
      .setControlType(
        CardService.SwitchControlType.CHECK_BOX)

    let groupNameWithoutSharedtext = groups[i].name.indexOf("(Shared)") != -1 ? groups[i].name.replace("(Shared)", "") : groups[i].name;

    if (i < 80 && groupNameWithoutSharedtext != "Starred in Android") {
      if (showLabelType == "ALL" || showLabelType == undefined) {
        var labelName = CardService.newDecoratedText()
          .setStartIcon(CardService.newIconImage()
            .setIconUrl((isGroupShared || isGroupSharedWithMe) ? "https://gmailaddon.gmailsharedcontacts.com/images/shared_gcm.png" : "https://gmailaddon.gmailsharedcontacts.com/images/not_shared_gcm.png")
            .setAltText(lang.textSeeContacts))
          .setTopLabel(lang.textSeeContacts + " >>")
          .setText(groupNameWithoutSharedtext + " (" + groups[i].nbOfContact + ")")
          .setBottomLabel(isGroupShared ? lang.textShared : isGroupSharedWithMe ? lang.textSharedWithMe : lang.textNotShared)
          .setOnClickAction(CardService.newAction()
            .setFunctionName("groupSelection")
            .setParameters({
              'domainGroupId': groups[i].id,
              "composeEmail": composeEmail
            }))

        if (composeEmail == "true") {
          labelName.setSwitchControl(checkboxOnLabelsCard);
        }

        labelSection.addWidget(labelName);
      } else if ((showLabelType == "SHARED" && isGroupShared) || (showLabelType == "SHARED_WITH_ME" && isGroupSharedWithMe) || (showLabelType == "NOT_SHARED" && !isGroupShared && !isGroupSharedWithMe)) {
        var labelName = CardService.newDecoratedText()
          .setStartIcon(CardService.newIconImage()
            .setIconUrl((isGroupShared || isGroupSharedWithMe) ? "https://gmailaddon.gmailsharedcontacts.com/images/shared_gcm.png" : "https://gmailaddon.gmailsharedcontacts.com/images/not_shared_gcm.png")
            .setAltText(lang.textSeeContacts))
          .setTopLabel(lang.textSeeContacts + " >>")
          .setText(groupNameWithoutSharedtext + " (" + groups[i].nbOfContact + ")")
          .setBottomLabel((showLabelType == "SHARED" && isGroupShared) ? lang.textShared : (showLabelType == "SHARED_WITH_ME" && isGroupSharedWithMe) ? lang.textSharedWithMe : (showLabelType == "NOT_SHARED" && !isGroupShared && !isGroupSharedWithMe) ? lang.textNotShared : "")
          .setOnClickAction(CardService.newAction()
            .setFunctionName("groupSelection")
            .setParameters({
              'domainGroupId': groups[i].id,
              "composeEmail": composeEmail
            }))

        if (composeEmail == "true") {
          labelName.setSwitchControl(checkboxOnLabelsCard);
        }

        labelSection.addWidget(labelName);
      }
    }
  }

  if (composeEmail == "true" && labelsCount == 0) {
    // if no labels are present according to the selected sharing filter, then [CLEAR] selection button should not be shown
  } else if (composeEmail == "true" && labelsCount > 0) {
    var createNewAndClearButtons = CardService.newDecoratedText()
      .setText(" ")
      .setButton(clearSelectionButton);
    labelSection.addWidget(createNewAndClearButtons);
  } else if (labelsCount == 0) {
    // if no labels are present according to the selected sharing filter, then [CLEAR] selection button should not be shown but [Create a new label] label button should be showin in side bar addon
    var createNewAndClearButtons = CardService.newDecoratedText()
      .setText("<font color='#40a954'><b>" + lang.textSharedWithMeLabelCreate + "</b></font>")
      .setOnClickAction(action);
    labelSection.addWidget(createNewAndClearButtons);
  } else {
    // if composeEmail is false and some labels are present according to the selected filter then [Create a new label] and [CLEAR] both buttons should be shown.
    var createNewAndClearButtons = CardService.newDecoratedText()
      .setText("<font color='#40a954'><b>" + lang.textSharedWithMeLabelCreate + "</b></font>")
      .setOnClickAction(action)
    // .setButton(clearSelectionButton);
    labelSection.addWidget(createNewAndClearButtons);
  }

  var emailAddress = Session.getEffectiveUser().getEmail(); //currently logged in user in gmail
  console.log("emailAddress: ", emailAddress);

  if (composeEmail == "true") {
  } else {
    var card = CardService.newCardBuilder()
    card.addSection(sectionSelect);
    card.addSection(sectionLabelType);
    card.addSection(labelSection);
  }

  var planName = setPlanNameInHeader();
  var planNameAction = CardService.newCardAction()
    .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

  card.addCardAction(planNameAction);
  card.addCardAction(cardAction);
  return card.build();
}

function retrieveContactsEmailsUsingGroupIds(groupIdOwnerIdArray) {

  var allContactEmailIds = [];
  groupIdOwnerIdArray.map(label => {

    hitCreateSessionAPI();
    // API to retrieve contacts details for a group
    var url = gscBaseUrl + `/api/labels/${label.groupId}/contacts?ownerId=${label.ownerId}&pageSize=${label.nbOfContact}&page=1`;

    console.log("API /api/labels/<grouid>/contacts? URL: ", url);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');
    // console.log("cookieRetrieved: ", cookieRetrieved);

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log(response.getContentText());

    response = JSON.parse(response.getContentText());
    // console.log("response response: ",response);

    var groupContacts = response.contacts; // retrieving contacts of the group

    var contactEmails = groupContacts.map(contact => {  // it will retrieve email id of each contact and save in contactEmails array
      if (contact.email) {
        return contact.email;
      }
    })
    console.log("contactEmails: ", contactEmails);
    allContactEmailIds = allContactEmailIds.concat(contactEmails);
  })

  var allValidContactEmailIds = [];
  allContactEmailIds.forEach(emailId => { // it will remove the invalid email ids
    if (typeof emailId != "undefined" && validateEmail(emailId)) {
      allValidContactEmailIds.push(emailId)
    }
  })
  return allValidContactEmailIds;
}

function selectLabelTypeClick(e) {
  console.log("selectLabelTypeClick e.formInput: ", e.formInput)
  var composeEmail = e.parameters["composeEmail"];
  var homeScreen = e.parameters['homeScreen'];
  var showLabelType = e.formInput.selectLabeltype;
  console.log("showLabelType: ", showLabelType);
  var card = createLabelCard({ e: e, showLabelType: showLabelType, composeEmail: composeEmail, homeScreen: homeScreen });
  var navigation = CardService.newNavigation()
    .updateCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function collaboratorLabelsDropdown(e) {

  var composeEmail = e.parameters["composeEmail"];
  var homeScreen = e.parameters['homeScreen'];
  console.log("collaboratorLabelsDropdown homeScreen: ", homeScreen);
  console.log("collaboratorLabelsDropdown composeEmail: ", composeEmail);
  // console.log("selectEmailCollaboratorsOrLabels e.formInput: ", e.formInput)
  var dropdownValue = e.formInput.selectEmailCollaboratorsOrLabels;
  console.log("collaboratorLabelsDropdown dropdownValue: ", dropdownValue);

  if (dropdownValue == "labels" || dropdownValue == undefined) { // added undefined check because on click of Go To Labels button, we redirect the user to labels card, in that case, the value of dropdownValue is undefined


    hitCreateSessionAPI();
    var url = gscBaseUrl + "/api/labels?";// standalone API
    console.log("api /api/labels? url: ", url);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');
    // console.log("cookieRetrieved: ", cookieRetrieved);

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log(response.getContentText());

    response = JSON.parse(response.getContentText());
    var totalRecords = response.pages.totalRecords;
    console.log("totalRecords: ", totalRecords);
    if (totalRecords == 0) { // if no labels exist then go directly inside my contacts label

      console.log("labels.js response.systemGroups: ", response.systemGroups);
      if (response.systemGroups.length == 0) {

        if (e.commonEventObject.hostApp == "DRIVE") {
          var card1 = buildDriveContextualCard(e);
        }

        var card2 = groupSelect(e, "6", null, composeEmail); // 6 is the id of my contacts label (system-group)

        var navigation = CardService.newNavigation()
          .updateCard(card1).pushCard(card2); // first updating card1 else on click of back button, contact list option was showing.
        var actionResponse = CardService.newActionResponseBuilder()
          .setNavigation(navigation);
        return actionResponse.build();
      } else {
        var noContactListCard = CardService.newCardBuilder()
          .addSection(CardService.newCardSection()
            .addWidget(CardService.newTextParagraph()
              .setText(lang.textNoContactListsFound))
          ).build();
        return noContactListCard;
      }
    } else {
      var card = createLabelCard({ e: e, composeEmail: composeEmail, homeScreen: homeScreen });
      var navigation = CardService.newNavigation()
        .updateCard(card);
      var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
      return actionResponse.build();
    }
  } else if (dropdownValue == "userGroups") {
    if (homeScreen == "true") {
      var card = createUserGroupsCard({ e: e, composeEmail: composeEmail, homeScreen: homeScreen })
      var navigation = CardService.newNavigation()
        .updateCard(card);
      var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
      return actionResponse.build();
    } else {
      var card = createUserGroupsCard({ e: e, composeEmail: composeEmail, homeScreen: homeScreen })
      var navigation = CardService.newNavigation()
        .updateCard(card)
      var actionResponse = CardService.newActionResponseBuilder()
        .setNavigation(navigation);
      return actionResponse.build();
    }
  } else if (dropdownValue == "allContacts") {
    var userProperties = PropertiesService.getUserProperties();
    if (userProperties.getProperty('selectedContactArray')) {
      userProperties.deleteProperty('selectedContactArray'); // to delete all the pre selected contacts from array
    }

    var card = createAllContactsCard({ e, composeEmail, homeScreen })
    var navigation = CardService.newNavigation()
      .updateCard(card)
    var actionResponse = CardService.newActionResponseBuilder()
      .setNavigation(navigation);
    return actionResponse.build();

  } else {
    if (e.commonEventObject.hostApp == "DRIVE") {
      var card = buildDriveContextualCard(e);
    }

    var navigation = CardService.newNavigation()
      .updateCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
      .setNavigation(navigation);
    return actionResponse.build();
  }
}

function clearSearchButtonClick(e) {
  var parameters = e.parameters;
  var showLabelType = parameters['showLabelType'];
  var composeEmail = parameters['composeEmail'];
  var homeScreen = parameters['homeScreen'];
  var card = createLabelCard({ e: e, showLabelType: showLabelType, composeEmail: composeEmail, homeScreen: homeScreen });
  var navigation = CardService.newNavigation()
    .updateCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function searchButtonClick(e) {
  var searchLabel = e.formInput.Search;
  var parameters = e.parameters;
  var composeEmail = parameters['composeEmail'];
  // var groupNames = parameters['groupName'].split(",");
  var showLabelType = parameters['showLabelType'];
  var homeScreen = parameters['homeScreen'];
  // console.log("groupNames: ", groupNames);
  // console.log(groupNames.indexOf(searchLabel));
  console.log("searchButtonClick e.formInput.Search: ", searchLabel);
  var dropdownValue = e.formInputs.selectEmailCollaboratorsOrLabels[0];
  console.log("dropdownValue: ", dropdownValue);

  var card = createLabelCard({ e: e, searchLabel: searchLabel, showLabelType: showLabelType, composeEmail: composeEmail, homeScreen: homeScreen });
  var navigation = CardService.newNavigation()
    .updateCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function groupSelection(e) {
  var parameters = e.parameters;
  var domainGroupId = parameters['domainGroupId'];
  var composeEmail = parameters['composeEmail'];

  var userProperties = PropertiesService.getUserProperties();
  if (userProperties.getProperty('selectedContactArray')) {
    userProperties.deleteProperty('selectedContactArray'); // to delete all the pre selected contacts from array
  }

  var card = groupSelect(e, domainGroupId, null, composeEmail);
  var navigation = CardService.newNavigation()
    .pushCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function clearSelectionButtonClick(e) {
  // console.log("clearSelectionButtonClick e: ", e);
  var showLabelType = e.formInput.selectLabeltype;
  var composeEmail = e.parameters['composeEmail'];
  var homeScreen = e.parameters.homeScreen;
  var card = createLabelCard({ e: e, showLabelType: showLabelType, composeEmail: composeEmail, homeScreen: homeScreen });
  var navigation = CardService.newNavigation()
    .updateCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function shareListClick(e) {
  // console.log("shareListClick e:", e);
  var routeTo = e.parameters["routeTo"];
  console.log("routeTo: ", routeTo);
  var domainGroupId = e.parameters.domainGroupId;
  var shareGroupIdArray = [domainGroupId];

  console.log("shareGroupIdArray: ", shareGroupIdArray);

  if (shareGroupIdArray.length > 0) {
    var userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty('routeTo', routeTo);

    if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
      console.log('shareListClick activeCursorItemId: ', e.drive.activeCursorItem.id);
      userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
    }

    let versionFromApi = userProperties.getProperty('versionFromApi');
    let status = userProperties.getProperty('status');
    console.log("common.js versionFromApi: ", versionFromApi);

    let accountId = getSelf();

    var setUrl = gscBaseUrl + "/popup/label/" + shareGroupIdArray + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  } else {
    return showNotification(lang.textNoContactListsSelected);
  }
}

function createNewContactList(e) {

  var routeTo = e.parameters["routeTo"];
  console.log("routeTo: ", routeTo);
  var userProperties = PropertiesService.getUserProperties();
  userProperties.setProperty('routeTo', routeTo);

  if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
    console.log('createNewContactList activeCursorItemId: ', e.drive.activeCursorItem.id);
    userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
  }

  let accountId = getSelf();

  var setUrl = gscBaseUrl + "/popup/label/?action=new" + "&userId=" + accountId + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

  return CardService.newActionResponseBuilder()
    .setOpenLink(CardService.newOpenLink()
      .setUrl(setUrl)
      .setOpenAs(CardService.OpenAs.OVERLAY)
      .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
    .build();
}