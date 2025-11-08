function createGroupMembersCard(groupEmailID, searchGroupMember) {
  
  var comingFromEmailCollaboratorsCard = "false"; // taking it as string because parameters support string only
  console.log(searchGroupMember);
  var widgetCounter = 0;

  if (groupEmailID.includes("#")) {
    groupEmailID = groupEmailID.replace(/#/g, "%23")
  }

  hitCreateSessionAPI();
  var url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + groupEmailID;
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
  var groupMembersHeaderSection = CardService.newCardSection().addWidget(CardService.newDecoratedText().setText("<b>" + lang.textGroupMembers + "<b>"));

  var shareButtonAction = CardService.newAction().setFunctionName("shareFixedFooterClick");
  var addToLabelfixedFooter = CardService.newFixedFooter()
    .setPrimaryButton(
      CardService.newTextButton().setDisabled(false)
        .setText(lang.popupSharingButtonText).setBackgroundColor("#4a84f2")
        .setOnClickAction(shareButtonAction)
    );

  var searchGroupMemberInput = CardService.newTextInput()
    .setFieldName('searchGroupMemberInput')
    .setTitle(lang.textSearch)
    .setValue(searchGroupMember == null ? "" : searchGroupMember)

  var searchGroupMemberButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textSearch + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("searchGroupMemberButtonClick").setParameters({ 'groupEmailID': groupEmailID }))

  var clearSearchGroupMemberButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("clearSearchGroupMemberButtonClick").setParameters({ 'groupEmailID': groupEmailID }))

  var buttonSet = CardService.newButtonSet()
    .addButton(searchGroupMemberButton)
    .addButton(clearSearchGroupMemberButton);

  var sectionGroupMember = CardService.newCardSection()
    .setHeader("<font color='#000000'>" + groupEmailID + "</font>")
    .addWidget(searchGroupMemberInput)
    .addWidget(buttonSet)

  // var limitSection = CardService.newCardSection().addWidget(CardService.newTextParagraph().setText("You can view maximum 80 group members here. Please use search to find the matching records."));
  var card = CardService.newCardBuilder()
    .addSection(groupMembersHeaderSection)
    // .addSection(searchSection)
    .setFixedFooter(addToLabelfixedFooter);

  // if (searchGroupMember == null && responseData.length > 80) { // without null condition, below msg was showing even with 1 contact.
  //   card.addSection(limitSection);
  // }
  // var sectionGroupMember = CardService.newCardSection();

  var emailArray = userProperties.getProperty('selectedMemberArray');
  var selectedMemberArray = [];
  if (emailArray) {
    selectedMemberArray = emailArray.split(",")
  }
  console.log("createGroupMembersCard selectedMemberArray: ", selectedMemberArray);

  if (searchGroupMember == null && responseData.length > 80) { // without null condition, below msg was showing even with 1 contact.
    let limit_for = 80;
    let type_of_information = lang.textContacts;
    let limitMessage = getLanguageText(lang.textMaxLimit, { limit_for, type_of_information })
    sectionGroupMember.addWidget(CardService.newTextParagraph().setText(limitMessage));
  } else if (searchGroupMember != null) {
    count = 0;
    for (var i = 0; i < responseData.length; i++) {

      var email = responseData[i].memberEmail;

      console.log("responseData[i]: ", responseData[i]);
      if (responseData[i].userName) {
        var displayName = responseData[i].userName;
      } else {
        var displayName = email;
      }
      console.log("displayName: ", displayName);
      if (email.toLowerCase().includes(searchGroupMember.toLowerCase()) || displayName.toLowerCase().includes(searchGroupMember.toLowerCase())) {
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
      sectionGroupMember.addWidget(CardService.newTextParagraph().setText(limitMessage));
    }
  }

  var clearMemberSelectionButton = CardService.newTextButton()
    .setText("<font color='#4a84f2'>" + lang.textClear + "</font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("clearMemberSelection").setParameters({ 'groupEmailID': groupEmailID }))

  var clearSelectionWidget = CardService.newDecoratedText()
    .setText(" ")
    .setButton(clearMemberSelectionButton)

  if (searchGroupMember == null && responseData.length > 80) {
    let no_of_results = 80;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    sectionGroupMember.addWidget(CardService.newTextParagraph().setText(recordToShow));
  } else if (searchGroupMember == null) {
    let no_of_results = responseData.length;
    let recordToShow = getLanguageText(lang.textResults, { no_of_results })
    sectionGroupMember.addWidget(CardService.newTextParagraph().setText(recordToShow));
  } else if (searchGroupMember != null) {

    if (count > 80) {
      let no_of_results = 80;
      let recordToShow = getLanguageText(lang.textResults, { no_of_results })
      sectionGroupMember.addWidget(CardService.newTextParagraph().setText(recordToShow));
    } else {
      let no_of_results = count;
      let recordToShow = getLanguageText(lang.textResults, { no_of_results })
      sectionGroupMember.addWidget(CardService.newTextParagraph().setText(recordToShow));
    }
  }

  for (var i = 0; i < responseData.length; i++) {
    var collaboratorResponseData = responseData[i];
    console.log("collaboratorResponseData: ", collaboratorResponseData);

    let fullName;
    let companyName;
    let jobTitle;
    let collaboratorPhoneNumber;
    let collaboratorMobileNumber;
    let collaboratorAddress;
    let collaboratorNotes;
    let collaboratorEmailId;
    let contactId;
    let collaboratorPhotoUrl;
    let collaboratorBottomArray = [];
    contactId = "http://www.google.com/m8/feeds/contacts/" + emailAddress + "/base/" + collaboratorResponseData.googleId;
    contactId = contactId.replace("@", "%40");
    console.log("contactId: ", contactId);

    if (collaboratorResponseData.photoUrl) {
      collaboratorPhotoUrl = collaboratorResponseData.photoUrl;
    }
    if (collaboratorResponseData.jobTitle) {
      jobTitle = collaboratorResponseData.jobTitle;
      collaboratorBottomArray.push(jobTitle);
    }
    if (collaboratorResponseData.orgName) {
      companyName = collaboratorResponseData.orgName;
      collaboratorBottomArray.push(companyName);
    }

    if (collaboratorResponseData.userName) {
      fullName = collaboratorResponseData.userName;
    }

    if (collaboratorResponseData.memberEmail) {
      collaboratorEmailId = collaboratorResponseData.memberEmail;
    }

    if (collaboratorResponseData.mobile) {
      collaboratorMobileNumber = collaboratorResponseData.mobile;
      collaboratorBottomArray.push(collaboratorMobileNumber);
    }
    if (collaboratorResponseData.phone) {
      collaboratorPhoneNumber = collaboratorResponseData.phone;
      collaboratorBottomArray.push(collaboratorPhoneNumber);
    }
    if (!collaboratorResponseData.mobile && !collaboratorResponseData.phone) {
      if (collaboratorResponseData.otherPhoneNumber1) {
        collaboratorMobileNumber = collaboratorResponseData.otherPhoneNumber1;
        collaboratorBottomArray.push(collaboratorMobileNumber);
      }
      if (collaboratorResponseData.otherPhoneNumber2) {
        collaboratorPhoneNumber = collaboratorResponseData.otherPhoneNumber2;
        collaboratorBottomArray.push(collaboratorPhoneNumber);
      }

    } else if (!collaboratorResponseData.mobile || !collaboratorResponseData.phone) {
      if (collaboratorResponseData.phone && collaboratorResponseData.otherPhoneNumber1) {
        collaboratorMobileNumber = collaboratorResponseData.otherPhoneNumber1;
        collaboratorBottomArray.push(collaboratorMobileNumber);
      } else if (collaboratorResponseData.mobile && collaboratorResponseData.otherPhoneNumber2) {
        collaboratorPhoneNumber = collaboratorResponseData.otherPhoneNumber2;
        collaboratorBottomArray.push(collaboratorPhoneNumber);
      }
    }
    if (collaboratorResponseData.address) {
      collaboratorAddress = collaboratorResponseData.address;
    }

    if (collaboratorResponseData.notes) {
      collaboratorNotes = collaboratorResponseData.notes;
    }
    if (collaboratorResponseData.userOrGroupEmailId) {
      userOrGroupEmailId = collaboratorResponseData.userOrGroupEmailId;
    }

    var collaboratorBottomLabel = collaboratorBottomArray.length > 0 ? collaboratorBottomArray.splice(0, 2) : " ";

    var emailGroupMembersSetFieldNameValue = (contactId == null || contactId.includes("undefined")) ? collaboratorEmailId : contactId;
    var userIconUrl = setAvatar(i, fullName ? fullName[0] : collaboratorEmailId[0]);
    var domainGroupId = "false";

    var emailGroupMemberCheckbox = CardService.newSwitch()
      .setFieldName("people:" + emailGroupMembersSetFieldNameValue)
      .setValue("checked")
      .setOnChangeAction(CardService.newAction()
        .setFunctionName("emailCheckboxChange")
        .setParameters({ "memberEmailIdOrContactId": emailGroupMembersSetFieldNameValue }))
      .setSelected(
        (selectedMemberArray.length > 0
          && selectedMemberArray.indexOf(collaboratorEmailId) != -1
          || selectedMemberArray.indexOf(collaboratorResponseData.googleId) != -1
        ) ? true : false)
      .setControlType(
        CardService.SwitchControlType.CHECK_BOX)

    if (searchGroupMember == null && widgetCounter < 80) {

      var peopleCheckbox = CardService.newDecoratedText()
        .setStartIcon(CardService.newIconImage()
          .setIconUrl(collaboratorPhotoUrl ? collaboratorPhotoUrl : userIconUrl)
          .setImageCropType(CardService.ImageCropType.CIRCLE))
        .setText(fullName ? fullName : collaboratorEmailId)
        .setBottomLabel(collaboratorBottomLabel)
        .setOnClickAction(CardService.newAction()
          .setFunctionName("contactInfo")
          .setParameters({
            'contactEmail': collaboratorEmailId,
            'contactId': contactId,
            'domainGroupId': domainGroupId,
            'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard,
            'groupEmailID': groupEmailID
          })
          .setLoadIndicator(CardService.LoadIndicator.SPINNER))
        .setSwitchControl(emailGroupMemberCheckbox);

      sectionGroupMember.addWidget(peopleCheckbox);
      widgetCounter++;

    } else if ((searchGroupMember != null
      && collaboratorEmailId.toLowerCase().includes(searchGroupMember.toLowerCase())
      && widgetCounter < 80)
      || searchGroupMember != null && fullName && fullName.toLowerCase().includes(searchGroupMember.toLowerCase())
    ) {
      var peopleCheckbox = CardService.newDecoratedText()
        .setStartIcon(CardService.newIconImage()
          .setIconUrl(collaboratorPhotoUrl ? collaboratorPhotoUrl : userIconUrl)
          .setImageCropType(CardService.ImageCropType.CIRCLE))
        .setText(fullName ? fullName : collaboratorEmailId)
        .setBottomLabel(collaboratorBottomLabel)
        .setOnClickAction(CardService.newAction()
          .setFunctionName("contactInfo")
          .setParameters({
            'contactEmail': collaboratorEmailId,
            'contactId': contactId,
            'domainGroupId': domainGroupId,
            'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard,
            'groupEmailID': groupEmailID
          })
          .setLoadIndicator(CardService.LoadIndicator.SPINNER))
        .setSwitchControl(emailGroupMemberCheckbox);

      sectionGroupMember.addWidget(peopleCheckbox);
      widgetCounter++;
    }
  }
  sectionGroupMember.addWidget(clearSelectionWidget);
  card.addSection(sectionGroupMember);
  var planName = setPlanNameInHeader();
  var planNameAction = CardService.newCardAction()
    .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

  card.addCardAction(planNameAction);
  card.addCardAction(cardAction);
  return card.build();
}

function clearSearchGroupMemberButtonClick(e) {
  var groupEmailID = e.parameters['groupEmailID'];

  var card = createGroupMembersCard(groupEmailID);
  var navigation = CardService.newNavigation()
    .updateCard(card)
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function clearMemberSelection(e) {
  var groupEmailID = e.parameters['groupEmailID'];

  var userProperties = PropertiesService.getUserProperties();
  if (userProperties.getProperty('selectedMemberArray')) {
    userProperties.deleteProperty('selectedMemberArray'); // to delete all the pre selected emails from array
  }

  var card = createGroupMembersCard(groupEmailID);
  var navigation = CardService.newNavigation()
    .updateCard(card)
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function searchGroupMemberButtonClick(e) {
  console.log("e: ", e);
  var groupEmailID = e.parameters['groupEmailID'];
  var searchGroupMember = e.formInput.searchGroupMemberInput;
  var card = createGroupMembersCard(groupEmailID, searchGroupMember);
  var navigation = CardService.newNavigation()
    .updateCard(card)
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function emailCheckboxChange(e) {

  var memberEmailIdOrContactId = e.parameters.memberEmailIdOrContactId;
  var userProperties = PropertiesService.getUserProperties();
  var selectedMemberArray = userProperties.getProperty('selectedMemberArray');
  if (selectedMemberArray) {
    selectedMemberArray = selectedMemberArray.split(",");
  } else {
    selectedMemberArray = [];
  }
  console.log("selectedMemberArray: ", selectedMemberArray);

  if (selectedMemberArray.includes(memberEmailIdOrContactId)) { //if the user unselects the checkbox it will remove the collaborator from the array
    let index = selectedMemberArray.indexOf(memberEmailIdOrContactId);
    selectedMemberArray.splice(index, 1);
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

    if (selectedMemberArray.indexOf(emailID) == -1) {
      selectedMemberArray.push(emailID); // if collaborator is not in array then pushing into the same
    }
  })

  console.log("emailCheckboxChange selectedMemberArray: ", selectedMemberArray);
  userProperties.setProperty('selectedMemberArray', selectedMemberArray.toString());
}