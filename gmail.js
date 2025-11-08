var listOfUsersToAdd = [];
var selectedPeople = [];
var userStatus;
var loggedInUser = Session.getEffectiveUser().getEmail();

function getSelf() {
  var people = People.People.getBatchGet({
    resourceNames: ['people/me'],
    personFields: 'names,emailAddresses'
  });
  var Myself = JSON.stringify(people, null, 1);
  accountId = JSON.parse(Myself).responses[0].person.resourceName;
  accountId = accountId.split("people/")[1];
  return accountId;
}


function viewGroupMembers(e) {
  var groupEmailID = e.parameters['groupEmailID'];
  console.log("viewGroupMembers groupEmailID: ", groupEmailID);

  var userProperties = PropertiesService.getUserProperties();
  if (userProperties.getProperty('selectedMemberArray')) {
    userProperties.deleteProperty('selectedMemberArray'); // to delete all the pre selected emails from array
  }

  var card = createGroupMembersCard(groupEmailID);
  var navigation = CardService.newNavigation()
    .pushCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function viewEmailCollaborators(e) {

  // clearing selected collaborator array when user enters threadCollaborators card
  var userProperties = PropertiesService.getUserProperties();
  userProperties.deleteProperty('selectedEmailArray');

  let allEmail = e.parameters.allEmail;
  let comingFromEmailCollaboratorsCard = e.parameters.comingFromEmailCollaboratorsCard;
  console.log("allEmail: ", allEmail);
  var card = createThreadCollaboratorsCard(e, allEmail, null, "false", comingFromEmailCollaboratorsCard);
  var navigation = CardService.newNavigation()
    .pushCard(card);
  var actionResponse = CardService.newActionResponseBuilder()
    .setNavigation(navigation);
  return actionResponse.build();
}

function showSharedWithGSCPopup(e) {
  var setUrl = gscBaseUrl;
  return CardService.newActionResponseBuilder()
    .setOpenLink(CardService.newOpenLink()
      .setUrl(setUrl)
      .setOpenAs(CardService.OpenAs.OVERLAY)
      .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
    .build();
}

function openAddToContactListPopup(e) {
  var contactId = e.parameters.contactId;
  var emailId = e.parameters.emailId;
  var name = e.parameters.name == "null" ? "" : e.parameters.name;

  if (contactId.includes("base/")) {
    contactId = contactId.split("base/")[1];
  }

  console.log("contactId: ", contactId, "\nemailId: ", emailId, "\nname:", name);

  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);
  let accountId = getSelf();
  if (contactId != "null") {

    var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=add" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  } else {
    console.log("Creating contact with emailId: ", emailId);

    // it will return id of newly created contact
    let newlyCreatedContactId = createContactUsingEmailId(emailId, name);
    console.log("newlyCreatedContactId: ", newlyCreatedContactId);

    var setUrl = gscBaseUrl + "/popup/contact/" + newlyCreatedContactId + "?action=add" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  }
}

function openEditContactPopup(e) {
  var contactId = e.parameters.contactId;
  var emailId = e.parameters.emailId;
  var name = e.parameters.name == "null" ? "" : e.parameters.name;
  var domainGroupId = e.parameters.domainGroupId;
  var comingFromEmailCollaboratorsCard = e.parameters.comingFromEmailCollaboratorsCard;

  if (contactId.includes("base/")) {
    contactId = contactId.split("base/")[1];
  }

  console.log("contactId: ", contactId, "\nemailId: ", emailId, "\nname:", name);

  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);
  let accountId = getSelf();

  if (contactId != "null") {

    var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=edit" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();

  } else {
    console.log("Creating contact with emailId: ", emailId);

    // it will return id of newly created contact
    let newlyCreatedContactId = createContactUsingEmailId(emailId, name);

    console.log("newlyCreatedContactId: ", newlyCreatedContactId);

    var setUrl = gscBaseUrl + "/popup/contact/" + newlyCreatedContactId + "?action=edit" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();

  }
}

function openShareContactPopup(e) {
  console.log("openShareContactPopup e: ", e);
  var contactId = e.parameters.contactId;
  var emailId = e.parameters.emailId;
  var name = e.parameters.name == "null" ? "" : e.parameters.name;

  if (contactId.includes("base/")) {
    contactId = contactId.split("base/")[1];
  }

  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);

  let accountId = getSelf();

  if (contactId != "null") {

    var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  } else {
    console.log("Creating contact with emailId: ", emailId);

    // it will return id of newly created contact
    let newlyCreatedContactId = createContactUsingEmailId(emailId, name);
    console.log("newlyCreatedContactId: ", newlyCreatedContactId);

    var setUrl = gscBaseUrl + "/popup/contact/" + newlyCreatedContactId + "?action=share" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  }
}