function createContactInfoCard({ e, contactId, domainGroupId, comingFromEmailCollaboratorsCard, groupEmailID, allEmail = false, mentionedEmails = false, labelOwnerId = false }) {

  console.log(`inside createContactInfoCard\n 
  contactId: ${contactId} \n
  domainGroupOrlabelId: ${domainGroupId} \n
  labelOwnerId: ${labelOwnerId}`);

  hitCreateSessionAPI();
  if (contactId && contactId.includes("/base/")) {
    contactId = contactId.split("/base/")[1];
  }

  // domainGroupId is the email id of domain group when user is coming from domain group instead of label
  // if contact is opened inside a label, then provide label id in the request
  if (domainGroupId == "false" || domainGroupId == undefined || domainGroupId.includes("@")) {
    var url = gscBaseUrl + `/api/contact/${contactId}`;
  } else {
    var url = gscBaseUrl + `/api/contact/${contactId}?labelId=${domainGroupId}&ownerId=${labelOwnerId}`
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
    var labels = contact.labels;
    var phoneContactEntry = contact.phoneContactEntry;
    var imageString = contact.imageString;
  }

  var contactCompanyName = "";
  var contactJobTitle = "";
  var contactPhoneNumber = [];
  var contactAddress = [];
  var contactNotes = "";

  var shareable = contact.shareable;
  var deletable = contact.deletable;
  var editable = contact.editable;
  console.log(shareable, deletable, editable); // boolean return type

  let givenName = phoneContactEntry.givenName ? phoneContactEntry.givenName : "";
  let middleName = phoneContactEntry.middleName ? phoneContactEntry.middleName : "";
  let familyName = phoneContactEntry.familyName ? phoneContactEntry.familyName : "";
  contactName = givenName + " " + middleName + " " + familyName;
  contactName = contactName.trim(); // trimming leading and trailing white spaces

  console.log("createContactInfoCard contactName: ", contactName);

  var groupEmailID = groupEmailID != undefined ? groupEmailID : "false"; // false means user is not coming from email group members card, instead coming by going into labels drop down
  var comingFromEmailCollaboratorsCard = comingFromEmailCollaboratorsCard != undefined ? comingFromEmailCollaboratorsCard : "false"; // false means user is not coming from email group members card, instead coming by going into labels drop down
  var emails = phoneContactEntry ? phoneContactEntry.emailAddresses : "";

  console.log("emails: ", emails);
  var contactEmail = emails && emails[0] ? emails[0].email : " ";
  console.log("createContactInfoCard contactEmail: ", contactEmail);
  console.log('contactId', contactId, '\ndomainGroupId', domainGroupId, '\ncomingFromEmailCollaboratorsCard', comingFromEmailCollaboratorsCard, 'groupEmailID', groupEmailID);
  /*
  var shareEditButtonWidget = CardService.newButtonSet()
    .addButton(CardService.newTextButton().setText('<font color="#4a84f2">SHARE</font>').setOnClickAction(CardService.newAction().setFunctionName("shareClick").setParameters({ 'contactId': contactId, "name": contactName, "domainGroupId": domainGroupId })))
    .addButton(CardService.newTextButton().setText('<font color="#4a84f2">EDIT</font>').setOnClickAction(CardService.newAction().setFunctionName("editClick").setParameters({ 'contactId': contactId, 'domainGroupId': domainGroupId, 'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard, 'groupEmailID': groupEmailID })))
  */

  var companiesArray = [];
  var companiesObject = {}
  companiesObject.jobTitle = phoneContactEntry.jobTitle;
  companiesObject.organization = phoneContactEntry.company;

  companiesArray.push(companiesObject);
  console.log("companiesArray: ", companiesArray);

  var contactPhones = phoneContactEntry.phoneNumbers;

  if (contactPhones) {
    console.log("contactPhones.length: ", contactPhones.length)
    for (var i = 0; i < contactPhones.length; i++) {
      var numberObject = {}
      numberObject.number = contactPhones[i].number;
      numberObject.label = contactPhones[i].label;
      if (numberObject.label == "") {
        numberObject.label = "Other";
      }
      console.log("numberObject.label: ", numberObject.label);
      contactPhoneNumber.push(numberObject);
    }
    console.log("contactPhoneNumber: ", contactPhoneNumber);
  }

  var contactAddressField = phoneContactEntry.postalAddresses;

  if (contactAddressField) {
    for (var i = 0; i < contactAddressField.length; i++) {
      var addressObject = {}
      addressObject.address = contactAddressField[i].formattedAddress;
      addressObject.label = contactAddressField[i].label;

      if (addressObject.label == "") {
        addressObject.label = "Other";
      }
      contactAddress.push(addressObject);
    }
    console.log("contactAddress: ", contactAddress);
  }

  if (phoneContactEntry.note) {
    contactNotes = phoneContactEntry.note
    console.log("contactrNotes: ", contactNotes);
  }
  var contactLabels = contact.labels;
  console.log("contactLabels: ", contactLabels);

  var labelNames = Object.values(contactLabels);

  var collaboratorContent;
  var isNotesShown = false;
  var isPhoneShown = false;

  if (companiesArray.length > 0) {
    if (companiesArray[0].jobTitle && companiesArray[0].organization) {
      collaboratorContent = companiesArray[0].jobTitle + ", " + companiesArray[0].organization;
    } else if (companiesArray[0].jobTitle) {
      collaboratorContent = companiesArray[0].jobTitle;
    } else if (companiesArray[0].organization) {
      collaboratorContent = companiesArray[0].organization;
    } else {
      collaboratorContent = "";
    }
  } else {
    collaboratorContent = "";
  }

  if (collaboratorContent.length == 0) {
    collaboratorContent = " ";
    if (contactNotes) {
      isNotesShown = true;
      collaboratorContent = contactNotes;
    }
  }

  console.log("collaboratorContent: ", collaboratorContent);

  var userIconUrl = imageString;

  var cardSection = CardService.newCardSection()
  var cropStyle = CardService.newImageCropStyle()
    .setImageCropType(CardService.ImageCropType.CIRCLE);

  var borderStyle = CardService.newBorderStyle()
    .setType(CardService.BorderType.NO_BORDER)
    .setCornerRadius(8)
    .setStrokeColor("#00FF00FF");

  var imageComponent = CardService.newImageComponent()
    .setImageUrl(userIconUrl)
    .setCropStyle(cropStyle)
    .setBorderStyle(borderStyle);

  var gridItem1 = CardService.newGridItem()
    .setIdentifier("item_share")
    .setImage(CardService.newImageComponent()
      .setImageUrl("https://gmailaddon.gmailsharedcontacts.com/images/share_icon.png")
      .setCropStyle(cropStyle)
      .setBorderStyle(borderStyle))

  var gridItem2 = CardService.newGridItem()
    .setIdentifier("item_sender")
    .setImage(imageComponent)
    .setTextAlignment(CardService.HorizontalAlignment.CENTER)

  var gridItem3 = CardService.newGridItem()
    .setIdentifier("item_edit")
    .setImage(CardService.newImageComponent()
      .setImageUrl("https://gmailaddon.gmailsharedcontacts.com/images/edit_icon.png")
      .setCropStyle(cropStyle)
      .setBorderStyle(borderStyle))

  var emptyGridItem = CardService.newGridItem()
    .setTitle(" ");

  var grid = CardService.newGrid()
    .addItem(shareable ? gridItem1 : emptyGridItem)
    .addItem(gridItem2)
    .addItem(editable ? gridItem3 : emptyGridItem)
    .setNumColumns(3)
    .setOnClickAction(CardService.newAction()
      .setFunctionName("gridClick")
      .setParameters({
        'emailId': contactEmail,
        'contactId': contactId,
        'domainGroupId': domainGroupId,
        'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard,
        'groupEmailID': groupEmailID
      })
      .setLoadIndicator(CardService.LoadIndicator.SPINNER));
  cardSection.addWidget(CardService.newTextParagraph().setText(" "));
  cardSection.addWidget(grid);

  var textGridItem = CardService.newGridItem()
    .setIdentifier("item_senderDetail")
    .setTitle(contactName.length > 0 ? contactName : contactEmail)
    .setTextAlignment(CardService.HorizontalAlignment.CENTER);

  if (collaboratorContent != " ") {
    textGridItem.setSubtitle(collaboratorContent)
  }
  var textGrid = CardService.newGrid()
    .addItem(textGridItem)
    .setNumColumns(1)
  cardSection.addWidget(textGrid);

  if (contactPhoneNumber.length > 0) {

    let gridNumberText = "";
    gridNumberText = "📞 " + contactPhoneNumber[0].number;

    // if (senderMobileNumber) {
    //   gridNumberText = "📞 " + senderMobileNumber;
    // } else if (senderPhoneNumber) {
    //   gridNumberText = "📞 " + senderPhoneNumber;
    // }

    var phoneGridItem = CardService.newGridItem()
      .setIdentifier("item_001")
      .setTitle(gridNumberText)
      .setTextAlignment(CardService.HorizontalAlignment.CENTER);

    var phoneGrid = CardService.newGrid()
      .addItem(phoneGridItem)
      .setNumColumns(1)
    cardSection.addWidget(phoneGrid);
  }
  if (!isNotesShown && contactNotes) {
    var senderNotesWidget = CardService.newDecoratedText()
      .setText(contactNotes)
      .setWrapText(true);
    cardSection.addWidget(senderNotesWidget);
  }

  let moreDetails = CardService.newDecoratedText()
    .setText("<u><font color='#4a84f2'>" + lang.textMoreDetails + "</u></font>")
    .setOnClickAction(CardService.newAction()
      .setFunctionName("moreDetails")
      .setParameters({
        'emailId': contactEmail,
        'contactId': contactId,
        "name": contactName.length > 0 ? contactName : "null",
        'domainGroupId': domainGroupId,
        'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard
      })
      .setLoadIndicator(CardService.LoadIndicator.SPINNER))
    .setButton(CardService.newTextButton()
      .setText("<font color='#4a84f2'>" + lang.addbtnText2 + "</font>")
      .setOnClickAction(CardService.newAction()
        .setFunctionName("addToLabel")
        .setParameters({
          'emailId': contactEmail,
          'contactId': contactId
        })));
  cardSection.addWidget(moreDetails);

  /*
  if (contactId == null) { // email is not a google contact
    var sharedWithWidget = CardService.newDecoratedText()
      .setText("Contact not shared")
  } else {

    hitCreateSessionAPI();
    var url = gscBaseUrl + "/api/gmailAddOn/labels/contact?googleId=" + contactId;
    console.log("gmailAddOn/labels/contact URL: ", url);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };
    var response = UrlFetchApp.fetch(url, options);
    console.log("gmailAddOn/labels/contact STATUS Code: " + response.getResponseCode());

    if (response.getResponseCode() == "200") {
      var data = JSON.parse(response.getContentText());
      console.log("data: ", data);
      if (data.contactsGroups.length > 0) {

        let sharingNumber = 0;
        data.contactsGroups.map(label => {
          sharingNumber = sharingNumber + label.sharingNumber;
        })
        console.log("sharingNumber: ", sharingNumber);
        if (sharingNumber > 0) {
          var sharedWithWidget = CardService.newDecoratedText()
            .setStartIcon(CardService.newIconImage()
              .setIconUrl("https://gmailaddon.gmailsharedcontacts.com/images/ao-sharedlabel/ao-sharedlabel-3x.png"))
            .setText("Shared with <u><font color='#4a84f2'>" + sharingNumber + " users </u></font>")
          // .setOnClickAction(CardService.newAction().setFunctionName('showSharedWithGSCPopup'))
        } else {
          var sharedWithWidget = CardService.newDecoratedText()
            .setText("Contact not shared")
        }

      } else {
        var sharedWithWidget = CardService.newDecoratedText()
          .setText("Contact not shared")
      }
    }
  }

  var sectionSharedWith = CardService.newCardSection()
    .addWidget(sharedWithWidget)
    */

  var commentsSection = commentSectionMethod({ contactId: contactId, contactEmail: contactEmail });


  if (allEmail) { // if user is coming from collaborators card, then show other collaborators below contactInfo card in collaborators section

    if (e.commonEventObject.hostApp == "DOCS") {
      var docsCollabs = allEmail;
      allEmail = [...docsCollabs, ...mentionedEmails];
    }

    for (var i = 0; i < allEmail.length; i++) {
      if (allEmail[i].includes("#")) {
        allEmail[i] = allEmail[i].replace(/#/g, "%23")
      }
    }

    let dropdownItem1Value;
    if (e.commonEventObject.hostApp == "DRIVE") {
      dropdownItem1Value = lang.textInThisFile;
    }

    var selectFeature = CardService.newSelectionInput()
      .setType(CardService.SelectionInputType.DROPDOWN)
      .setFieldName("selectEmailCollaboratorsOrLabels")
      .addItem(dropdownItem1Value, "emailCollaborators", true)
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
    if (e.commonEventObject.hostApp == "DOCS") {
      var url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + docsCollabs.toString();
    } else {
      var url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + allEmail.toString();
    }
    console.log("addon api url: ", url);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log("addon api getResponseCode(): ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
      var responseData = response.getContentText()
      responseData = JSON.parse(responseData)
      console.log("addon api responseData: ", responseData);
    }

    for (var j = 0; j < responseData.length; j++) {
      console.log("PUK responseData[j]: ", responseData[j]);
      if (responseData[j].usersInfo[0] && responseData[j].usersInfo[0].googleId == contactId) {
        var sender = responseData[j];
        break;
      }
    }

    if (e.commonEventObject.hostApp == "DOCS") {
      var sectionCollaboratorImage = collaboratorSectionMethod({ e: e, ownerEmail: contactEmail, collaboratorsEmails: docsCollabs, comingFromEmailCollaboratorsCard: comingFromEmailCollaboratorsCard });
    } else {
      var sectionCollaboratorImage = collaboratorSectionMethod({ e: e, ownerEmail: contactEmail, collaboratorsEmails: allEmail, comingFromEmailCollaboratorsCard: comingFromEmailCollaboratorsCard });
    }

    if (mentionedEmails) {
      var sectionMentionedCollaboratorImage = mentionSectionMethod(e, contactEmail, mentionedEmails, comingFromEmailCollaboratorsCard);
    }
  }

  var planName = setPlanNameInHeader();
  var planNameAction = CardService.newCardAction()
    .setText(planName).setOnClickAction(CardService.newAction().setFunctionName("planNameFunction"))

  var card = CardService.newCardBuilder();
  if (allEmail) {
    card.addSection(sectionSelect);
  }
  card.addSection(cardSection)
  // card.addSection(sectionSharedWith)
  if (commentsSection) {
    card.addSection(commentsSection)
  }
  if (sectionCollaboratorImage) {
    card.addSection(sectionCollaboratorImage)
  }
  if (sectionMentionedCollaboratorImage) {
    card.addSection(sectionMentionedCollaboratorImage)
  }
  card.addCardAction(planNameAction)
  card.addCardAction(cardAction)
  return card.build();
}

function shareClick(e) {
  var name = e.parameters.name;
  var domainGroupId = e.parameters.domainGroupId;
  var contactId = e.parameters.contactId;
  if (contactId.includes("base/")) {
    contactId = contactId.split("base/")[1];
  }
  console.log("contactId: ", contactId);

  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);

  let accountId = getSelf();

  if (contactId) {

    if (domainGroupId == "false" || domainGroupId.includes("@")) {
      var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
    } else {
      var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&labelId=" + domainGroupId + "&userLanguage=" + userLanguage;
    }

    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  }
}

function editClick(e) {

  var parameters = e.parameters;
  var contactId = parameters['contactId'];
  var domainGroupId = parameters['domainGroupId'];
  var comingFromEmailCollaboratorsCard = parameters['comingFromEmailCollaboratorsCard'];
  console.log("editClick comingFromEmailCollaboratorsCard: ", comingFromEmailCollaboratorsCard);
  var groupEmailID = "false";
  if (comingFromEmailCollaboratorsCard == "false") {
    groupEmailID = parameters['groupEmailID'];
    console.log("editClick groupEmailID: ", groupEmailID);
  }
  console.log("editClick contactId: ", contactId);
  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  let accountId = getSelf();

  if (e.gmail.messageId) {
    userProperties.setProperty('messageId', e.gmail.messageId);
  }

  if (domainGroupId == "false" || domainGroupId.includes("@")) {
    // user is not coming from labels card
  } else {
    // user is coming from labels card
    userProperties.setProperty('routeTo', "labelsCard");
  }
  if (contactId.includes("/base/")) {
    contactId = contactId.split("/base/")[1];
  }

  var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=edit" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
  return CardService.newActionResponseBuilder()
    .setOpenLink(CardService.newOpenLink()
      .setUrl(setUrl)
      .setOpenAs(CardService.OpenAs.OVERLAY)
      .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
    .build();
}

function contactInfo(e) {
  var userProperties = PropertiesService.getUserProperties();
  var recipientObject = {};
  if (userProperties.getProperty("recipientObject")) {
    recipientObject = userProperties.getProperty("recipientObject");
    recipientObject = JSON.parse(recipientObject);
    console.log("contactInfo recipientObject: ", recipientObject);
  }

  var parameters = e.parameters;
  var contactEmail = parameters['contactEmail'];
  var contactId = parameters['contactId'];
  var domainGroupId = parameters['domainGroupId'] != undefined ? parameters['domainGroupId'] : "false";
  var userGroupEmail = e.parameters.userGroupEmail; // when user will be coming from user Group card, this will contain the usergroup email id otherwise undefined
  var labelOwnerId = e.parameters.labelOwnerId;

  var name = (e.parameters.name && e.parameters.name != "null") ?
    e.parameters.name : recipientObject && recipientObject[contactEmail] ?
      recipientObject[contactEmail] : "";

  console.log("contactInfo name: ", name);

  console.log("userGroupEmail: ", userGroupEmail);
  console.log("label id: ", domainGroupId);
  var comingFromEmailCollaboratorsCard = parameters['comingFromEmailCollaboratorsCard'];
  var groupEmailID = "false";
  var fromThreadCollaboratorsCard = e.parameters['fromThreadCollaboratorsCard']; // to check if the user is coming from clicking on View all or +n button from main screen

  if (e.parameters["routeTo"]) {
    var routeTo = e.parameters["routeTo"];
    userProperties.setProperty('routeTo', routeTo);
  }

  let allEmail = e.parameters.allEmail;
  if (allEmail) {
    allEmail = getUnique(allEmail.split(","));
  }
  console.log("allEmail: ", allEmail);
  let mentionedEmails = e.parameters.mentionedEmails;
  if (mentionedEmails) {
    mentionedEmails = getUnique(mentionedEmails.split(","));
  }
  console.log("mentionedEmails: ", mentionedEmails);

  if (comingFromEmailCollaboratorsCard == "false") {
    groupEmailID = parameters['groupEmailID'];
    console.log(" contactInfo groupEmailID: ", groupEmailID);
  }
  console.log("contactInfo comingFromEmailCollaboratorsCard: ", comingFromEmailCollaboratorsCard);
  console.log("contactInfo contactId: ", contactId, "\ncontactInfo contactEmail: ", contactEmail, "\ndomainGroupId: ", domainGroupId);

  if (contactId == "null" || contactId.includes("undefined")) {
    console.log(contactEmail + " is not associated with a Google contact.\nCreating contact with emailId: " + contactEmail + " and name: ", name);

    // it will return id of newly created contact
    contactId = createContactUsingEmailId(contactEmail, name);
    console.log("newlyCreatedContactId: ", contactId);
  }

  if (userGroupEmail) { // if userGroupEmail is not undefined, means the user is coming from userGroup card.
    var card1 = createUserGroupContactsCard(e, userGroupEmail);
    var card = createContactInfoCard({
      e,
      contactId,
      domainGroupId,
      comingFromEmailCollaboratorsCard,
      groupEmailID
    });
    var navigation = CardService.newNavigation()
      .updateCard(card1).pushCard(card);
  } else { // domainGroupId = id of label in GCM
    console.log("fromThreadCollaboratorsCard: ", fromThreadCollaboratorsCard);
    if (allEmail && !fromThreadCollaboratorsCard) { // means user is opening contact from email collaborators(main screen)
      console.log("inside allEmail && !fromThreadCollaboratorsCard");
      var card = createContactInfoCard({
        e,
        contactId,
        domainGroupId,
        comingFromEmailCollaboratorsCard,
        groupEmailID,
        allEmail,
        mentionedEmails
      }); // passing allEmail so that we can show other collaborators below contactInfo card
      var navigation = CardService.newNavigation()
        .updateCard(card);
    } else if (allEmail && fromThreadCollaboratorsCard) { // means user is opening contact from thread collaborators card (by going into VIEW ALL or +n button)
      console.log("inside allEmail && fromThreadCollaboratorsCard");

      if (e.commonEventObject.hostApp == "GMAIL") {
        var card0 = buildEmailContactsCard({ e: e });
      } else if (e.commonEventObject.hostApp == "DRIVE") {
        var card0 = buildDriveContextualCard(e);
      } else if (e.commonEventObject.hostApp == "CALENDAR") {
        var card0 = buildCalendarContextualCard(e);
      } else if (e.commonEventObject.hostApp == "DOCS") {
        var card0 = buildDocumentContextualCard(e);
      }

      var card1 = createThreadCollaboratorsCard(e, allEmail);
      var card2 = createContactInfoCard({
        e,
        contactId,
        domainGroupId,
        comingFromEmailCollaboratorsCard,
        groupEmailID,
        allEmail: false,
        mentionedEmails
      }); // passing allEmail so that we can show other collaborators below contactInfo card
      var navigation = CardService.newNavigation().popToRoot()
        .updateCard(card0).pushCard(card1).pushCard(card2);
    } else if (routeTo == "allContactsCard") { // means user is coming from all contacts card from Dropdown menu item
      console.log("inside routeTo == allContactsCard");
      var card = createContactInfoCard({
        e,
        contactId,
        contactEmail,
        domainGroupId
      });
      var navigation = CardService.newNavigation()
        .pushCard(card);
    } else {
      console.log("inside else");
      var card = createContactInfoCard({
        e,
        contactId,
        domainGroupId,
        comingFromEmailCollaboratorsCard,
        groupEmailID,
        allEmail,
        mentionedEmails,
        labelOwnerId
      }); // passing allEmail so that we can show other collaborators below contactInfo card
      var navigation = CardService.newNavigation()
        .pushCard(card);
    }
  }

  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}