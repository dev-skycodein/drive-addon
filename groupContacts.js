function groupSelect(e, domainGroupId, searchContact = null, composeEmail = "false") {

  var contactToSearch = searchContact ? searchContact.trim() : searchContact;
  var composeEmail = composeEmail;
  var groupNameClicked;
  var group;
  var response_label_contacts;
  var userPermission;
  var userPermissionText;

  hitCreateSessionAPI();
  if (domainGroupId == 6) {
    var url_contact_groups = gscBaseUrl + "/api/labels/system-groups";// standalone API to get the details of my contacts label (system-group)
  } else {
    var url_contact_groups = gscBaseUrl + "/api/labels?";// standalone API
  }

  console.log("api /api/labels? url: ", url_contact_groups);

  var userProperties = PropertiesService.getUserProperties();
  var cookieRetrieved = userProperties.getProperty('cookie');

  var header = { 'Cookie': cookieRetrieved };
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var response_contact_groups = UrlFetchApp.fetch(url_contact_groups, options);
  if (response_contact_groups.getResponseCode() == "200") {

    response_contact_groups = JSON.parse(response_contact_groups.getContentText());
    if (domainGroupId == 6) {
      var data = response_contact_groups.systemGroups;
    } else {
      var data = response_contact_groups.contactsGroups;
    }

    console.log("var group domainGroupId: ", domainGroupId);
    group = data.filter(group => {
      return group.id == domainGroupId; // it will return the matching label object 
    })

    var sharingStatus = group[0].status;   // it will return status of label
    var labelOwnerId = group[0].ownerId;   // it will return ownerId of label
    var nbOfContact = group[0].nbOfContact; // it will return nbOfContact of label
    console.log("sharingStatus: ", sharingStatus);
    sharingStatus = sharingStatus == "SHARED" ? lang.textShared : sharingStatus == "SHARED_WITH_ME" ? lang.textSharedWithMe : sharingStatus[0] == "NOT_SHARED" ? lang.textNotShared : lang.textNotShared;

    if (group[0] && group[0].name) {
      groupNameClicked = group[0].name;
    }
    console.log("groupContacts.js groupNameClicked: ", groupNameClicked);

    if (group[0] && group[0].permission) {
      userPermission = group[0].permission;
    }
    console.log("groupContacts.js userPermission: ", userPermission);
    if (userPermission == "OWNER") {
      userPermissionText = lang.popupSharingOwner;
    } else if (userPermission == "CAN_SHARE") {
      userPermissionText = lang.popupSharingReshareText;
    } else if (userPermission == "WRITE_DELETE") {
      userPermissionText = lang.popupSharingDeleteText;
    } else if (userPermission == "WRITE_ONLY") {
      userPermissionText = lang.popupSharingEditText;
    } else if (userPermission == "READ_ONLY") {
      userPermissionText = lang.popupSharingViewOnlyInfo;
    }

    hitCreateSessionAPI();
    // API to retrieve contacts details for a label
    if (contactToSearch != null) { // user tries to search contacts in label's contacts
      var searchString = encodeURIComponent(contactToSearch);
      var url_label_contacts = gscBaseUrl + `/api/labels/${domainGroupId}/contacts?ownerId=${labelOwnerId}&pageSize=81&page=1&q=${searchString}`
    } else {
      if (nbOfContact > 80) {
        var url_label_contacts = gscBaseUrl + `/api/labels/${domainGroupId}/contacts?ownerId=${labelOwnerId}&pageSize=81&page=1`
      } else {
        var url_label_contacts = gscBaseUrl + `/api/labels/${domainGroupId}/contacts?ownerId=${labelOwnerId}&pageSize=${nbOfContact}&page=1`
      }
    }

    console.log("API /api/labels/${domainGroupId}/contacts?ownerId= URL: ", url_label_contacts);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };

    response_label_contacts = UrlFetchApp.fetch(url_label_contacts, options);

    if (response_label_contacts.getResponseCode() == "200") {

      response_label_contacts = JSON.parse(response_label_contacts.getContentText());
      var contacts = response_label_contacts.contacts; // retrieving contacts of the group

      console.log("total contacts after search: ", contacts.length);
      console.log("response_label_contacts contacts: ", contacts);
    }
  }

  var clearSelectionButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("clearSelectionGroupContactsButtonClick")
      .setParameters({
        "domainGroupId": domainGroupId,
        "composeEmail": composeEmail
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
          "routeTo": "labelsCard",
          "domainGroupId": domainGroupId
        }))
    );

  var isMyContactsLabel = false;
  var cardHeaderText;
  if (domainGroupId == 6) { // 6 is the id of My Contacts label, show my contacts card
    isMyContactsLabel = true;
    cardHeaderText = lang.textContacts;
  } else {
    let label_name = groupNameClicked;
    cardHeaderText = getLanguageText(lang.textSContacts, { label_name });
  }

  if (composeEmail == "true") {
    var card = CardService.newCardBuilder()
      .addSection(CardService.newCardSection()
        .addWidget(CardService.newDecoratedText()
          .setTopLabel(userPermissionText)
          .setText(cardHeaderText)
          .setBottomLabel(sharingStatus)))
  } else {
    var card = CardService.newCardBuilder()
    console.log("contacts.length : ", contacts.length);
    if (contacts.length > 0) {
      card.setFixedFooter(fixedFooter)
    }
    card.addSection(CardService.newCardSection()
      .addWidget(CardService.newDecoratedText()
        .setTopLabel(userPermissionText)
        .setText(cardHeaderText)
        .setBottomLabel(sharingStatus)))
  }

  var shareContactListSection = CardService.newCardSection().addWidget(CardService.newTextButton()
    .setText('<font color="#4a84f2">' + lang.textShareContactList + '</font>')
    .setOnClickAction(CardService.newAction()
      .setFunctionName("shareListClick")
      .setParameters({
        "routeTo": "labelsCard",
        "domainGroupId": domainGroupId
      })));

  if (userPermission == "OWNER" || userPermission == "CAN_SHARE") {
    card.addSection(shareContactListSection);

  }
  if (isMyContactsLabel) {
    var createNewContactSection = CardService.newCardSection()
      .addWidget(CardService.newTextButton()
        .setText('<font color="#4a84f2">' + lang.textSharedWithMeLabelCreate + '</font>')
        .setOnClickAction(CardService.newAction()
          .setFunctionName("createNewContactList")
          .setParameters({
            "routeTo": "labelsCard",
            "composeEmail": composeEmail
          })))
      .addWidget(CardService.newTextButton()
        .setText('<font color="#4a84f2">' + lang.addContactText + '</font>')
        .setOnClickAction(CardService.newAction()
          .setFunctionName("createNewContact")
          .setParameters({
            "routeTo": "labelsCard",
            "domainGroupId": domainGroupId,
            "composeEmail": composeEmail,
            "ownerId": labelOwnerId
          })));
  } else {
    var createNewContactSection = CardService.newCardSection()
      .addWidget(CardService.newTextButton()
        .setText('<font color="#4a84f2">' + lang.addContactText + '</font>')
        .setOnClickAction(CardService.newAction()
          .setFunctionName("createNewContact")
          .setParameters({
            "routeTo": "labelsCard",
            "domainGroupId": domainGroupId,
            "composeEmail": composeEmail,
            "ownerId": labelOwnerId
          })));
  }

  var contactsSection = CardService.newCardSection();
  console.log("No of contacts: => ", contacts.length);
  if (contacts.length > 80) { // without null condition, below msg was showing even with 1 contact.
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
      .setFunctionName("searchContactClick")
      .setParameters({
        "domainGroupId": domainGroupId,
        "composeEmail": composeEmail
      }))

  var clearSearchContactButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("clearSearchContactClick")
      .setParameters({
        "domainGroupId": domainGroupId,
        "composeEmail": composeEmail
      }))

  var buttonSet = CardService.newButtonSet()
    .addButton(searchContactButton)
    .addButton(clearSearchContactButton);
  contactsSection.addWidget(buttonSet);

  if (contacts.length > 80) {
    let no_of_results = 80;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
  } else {
    let no_of_results = contacts.length;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    contactsSection.addWidget(CardService.newTextParagraph().setText(recordToShow));
  }

  var contactArray = userProperties.getProperty('selectedContactArray');
  var selectedContactArray = [];
  if (contactArray) {
    selectedContactArray = contactArray.split(",")
  }
  console.log("createThreadCollaboratorsCard selectedContactArray: ", selectedContactArray);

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
    console.log("groupSelect contactId: ", contactId);

    var checkboxOnGroupContactsCard = CardService.newSwitch()
      .setFieldName("contactId:" + contactId)
      .setValue(false)
      .setOnChangeAction(CardService.newAction()
        .setFunctionName("contactCheckboxChange")
        .setParameters({ "collaboratorId": contactId }))
      .setSelected((
        selectedContactArray.length > 0
        && selectedContactArray.indexOf(contactId) != -1
      ) ? true : false)
      .setControlType(
        CardService.SwitchControlType.CHECK_BOX)

    if (i < 80) {
      var name = contacts[i].name.trim();
      var displayName = contacts[i].name;

      if (contacts[i].name == null || contacts[i].name == "") {
        name = email;
        displayName = email;
      }

      var userIconUrl = contacts[i].picture;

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
            'domainGroupId': domainGroupId,
            'routeTo': 'labelsCard', // added routeTo parameter so that we know from where the contact card is opened
            'labelOwnerId': labelOwnerId
          })
          .setLoadIndicator(CardService.LoadIndicator.SPINNER))
        .setSwitchControl(checkboxOnGroupContactsCard)
      contactsSection.addWidget(contact);
    }
  }

  if (contacts.length > 0) {
    contactsSection.addWidget(clearSelectionWidget);
  }

  if (composeEmail == "true") {
    var addRecipientsTo = userProperties.getProperty('addRecipientsTo');
    console.log("addRecipientsTo: ", addRecipientsTo);
    var fixedFooterAddRecipient = CardService.newFixedFooter()
      .setPrimaryButton(CardService.newTextButton()
        .setText(lang.textAddRecipients).setBackgroundColor("#4a84f2")
        .setOnClickAction(CardService.newAction()
          .setFunctionName("runAddRecipientsGroupContacts")
          .setParameters({
            "domainGroupId": domainGroupId,
            "addRecipientsTo": addRecipientsTo,
            "labelOwnerId": labelOwnerId,
            "nbOfContact": nbOfContact.toString()
          }))
      );
    card.setFixedFooter(fixedFooterAddRecipient)
  }

  card.addSection(createNewContactSection);
  if (contacts.length == 0) {
    contactsSection.addWidget(CardService.newTextParagraph().setText(lang.noContactText));
  }
  card.addSection(contactsSection);

  var planName = setPlanNameInHeader();
  var planNameAction = CardService.newCardAction()
    .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

  card.addCardAction(planNameAction);
  card.addCardAction(cardAction);
  return card.build();
}

function retrieveContactsEmailsUsingContactIds(selectedContactIdArray) {
  var allContactEmailIds = [];
  selectedContactIdArray.forEach(contactId => {

    hitCreateSessionAPI();
    if (contactId.includes("/base/")) {
      var url = gscBaseUrl + "/api/contact/" + contactId.split("/base/")[1];
    } else {
      var url = gscBaseUrl + "/api/contact/" + contactId;
    }

    console.log("View contact API url: ", url);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log("contact api response.getResponseCode(): ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
      console.log("contact call successfully hit");
      var contact = JSON.parse(response.getContentText());
      console.log("Contact from API: ", contact);
      var phoneContactEntry = contact.phoneContactEntry;
      var emailAddresses = phoneContactEntry.emailAddresses;
      var contactEmail = emailAddresses ? emailAddresses[0].email : "";
    }
    console.log("contactEmail: ", contactEmail);
    allContactEmailIds = allContactEmailIds.concat(contactEmail);
  })

  var allValidContactEmailIds = [];
  allContactEmailIds.forEach(emailId => { // it will remove the invalid email ids
    if (typeof emailId != "undefined" && validateEmail(emailId)) {
      allValidContactEmailIds.push(emailId)
    }
  })
  return allValidContactEmailIds;
}


function shareContactClick(e) {

  var routeTo = e.parameters["routeTo"];
  var domainGroupId = e.parameters.domainGroupId;
  console.log("domainGroupId: ", domainGroupId);
  console.log("routeTo: ", routeTo);

  var contactIds = e.formInput;
  contactIds = Object.keys(contactIds)
  console.log("contactIds: ", contactIds);

  var selectedContactIdArray = [];
  contactIds.forEach(contactId => {
    if (contactId.includes("contactId:")) {
      if (contactId.includes("/base/")) {
        contactId = contactId.split("/base/")[1];
      } else {
        contactId = contactId.replace("contactId:", "");
      }
      selectedContactIdArray.push(contactId);
    }
  })
  console.log("selectedContactIdArray: ", selectedContactIdArray);

  var userProperties = PropertiesService.getUserProperties();
  var versionFromApi = userProperties.getProperty('versionFromApi');
  var status = userProperties.getProperty('status');
  var accountId = getSelf();

  if (selectedContactIdArray.length > 0) { //when contacts are selected, we send the contact IDs to GSC
    var userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty('routeTo', routeTo);

    if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
      console.log('shareContactClick activeCursorItemId: ', e.drive.activeCursorItem.id);
      userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
    }

    var setUrl = gscBaseUrl + "/popup/contact/" + selectedContactIdArray + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&labelId=" + domainGroupId + "&userLanguage=" + userLanguage;
    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  } else if (domainGroupId) { // When no contact are selected, we share the whole label and we send the label ID to GSC.
    console.log("shareContactClick domainGroupId:  ", domainGroupId);
    if (domainGroupId.includes("base/")) {
      domainGroupId = domainGroupId.split("base/")[1];
    }

    var userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty('routeTo', routeTo);

    if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
      console.log('shareContactClick activeCursorItemId: ', e.drive.activeCursorItem.id);
      userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
    }

    var setUrl = gscBaseUrl + "/popup/label/" + domainGroupId + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  } else {
    return CardService.newActionResponseBuilder()
      .setNotification(CardService.newNotification()
        .setText(lang.textNoContactsSelected)
        .setType(CardService.NotificationType.INFO))
      .build();
  }
}

function clearSearchContactClick(e) {
  var parameters = e.parameters;
  var domainGroupId = parameters['domainGroupId'];
  var composeEmail = parameters['composeEmail'];
  var card = groupSelect(e, domainGroupId, null, composeEmail);

  var navigation = CardService.newNavigation()
    .updateCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function searchContactClick(e) {
  var searchContact = e.formInput.searchContact;
  if (searchContact) {
    searchContact = searchContact.trim(); // trimming leading and trailing white spaces
  }
  console.log("e.formInput.searchContact: ", searchContact);
  var composeEmail = e.parameters['composeEmail'];
  var domainGroupId = e.parameters['domainGroupId'];

  var card = groupSelect(e, domainGroupId, searchContact, composeEmail);

  var navigation = CardService.newNavigation()
    .updateCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation)
    ;
  return actionResponse.build();
}

function createNewContact(e) {
  var routeTo = e.parameters["routeTo"];
  console.log("routeTo: ", routeTo);
  var domainGroupId = e.parameters.domainGroupId;
  var ownerId = e.parameters.ownerId;
  var userProperties = PropertiesService.getUserProperties();
  userProperties.setProperty('routeTo', routeTo);

  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  let accountId = getSelf();

  if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
    console.log('createNewContact activeCursorItemId: ', e.drive.activeCursorItem.id);
    userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
  }

  var setUrl = gscBaseUrl + "/popup/contact/?action=new" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&labelId=" + domainGroupId + "&ownerId=" + ownerId + "&userLanguage=" + userLanguage;

  return CardService.newActionResponseBuilder()
    .setOpenLink(CardService.newOpenLink()
      .setUrl(setUrl)
      .setOpenAs(CardService.OpenAs.OVERLAY)
      .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
    .build();
}

function clearSelectionGroupContactsButtonClick(e) {
  console.log("clearSelectionGroupContactsButtonClick e: ", e);
  var parameters = e.parameters;
  var domainGroupId = parameters['domainGroupId'];
  var composeEmail = parameters['composeEmail'];

  var userProperties = PropertiesService.getUserProperties();
  if (userProperties.getProperty('selectedContactArray')) {
    userProperties.deleteProperty('selectedContactArray'); // to delete all the pre selected contacts from array
  }

  var card = groupSelect(e, domainGroupId, null, composeEmail);
  var navigation = CardService.newNavigation()
    .updateCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function contactCheckboxChange(e) {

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
    userProperties.setProperty('isAllSelected', "false");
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

  console.log("contactCheckboxChange selectedContactArray: ", selectedContactArray);
  userProperties.setProperty('selectedContactArray', selectedContactArray.toString());
}