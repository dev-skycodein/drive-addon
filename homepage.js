function buildHomepage(e) {
  console.log("Current Logged in user: ", Session.getEffectiveUser().getEmail());
  return createHomepage(e);
}

function createHomepage(e) {

  var homepageImageUp = CardService.newImage().setImageUrl("https://gmailaddon.gmailsharedcontacts.com/images/homeScreenLogoAndArrow.png");
  var homepageUpText;
  if (e.commonEventObject.hostApp == "DRIVE") {
    homepageUpText = CardService.newDecoratedText()
      .setText(lang.textClickOnDrive)
      .setWrapText(true);
  }

  var addressBookIcon = CardService.newImage().setImageUrl('https://gmailaddon.gmailsharedcontacts.com/images/addressBookIcon.png').setOnClickAction(CardService.newAction().setFunctionName("openAddressBook"))
  var textOpenAddressBook = CardService.newDecoratedText()
    .setText(lang.textOpenAddressBook)
    .setWrapText(true);

  var usersListIcon = CardService.newImage().setImageUrl("https://gmailaddon.gmailsharedcontacts.com/images/usersListIcon.png").setOnClickAction(CardService.newAction().setFunctionName("openUsersList"))
  var textSeeDomain = CardService.newDecoratedText()
    .setText(lang.textSeeDomain)
    .setWrapText(true);

  var card = CardService.newCardBuilder()
    .addSection(CardService.newCardSection()
      .addWidget(homepageImageUp)
      .addWidget(homepageUpText)
      .addWidget(addressBookIcon)
      .addWidget(textOpenAddressBook)
      .addWidget(usersListIcon)
      .addWidget(textSeeDomain))
    .build();
  return card;
}

function openAddressBook(e) {

  var userStatus = getUserStatusFromGSC();
  console.log("openAddressBook userStatus: ", userStatus);

  if (userStatus.responseCode == "200" && userStatus.status == "registeredGranted") {

    /********************** Hit Engagement api for registered user*/
    var userProperties = PropertiesService.getUserProperties();
    var isHit = userProperties.getProperty('isEngagementAPIHit');
    console.log("isHit: ", isHit);
    if (isHit) {
      console.log("Engagement API already hit");
    } else {
      console.log("hitting engagement API");
      hitCreateSessionAPI();
      var url = gscBaseUrl + "/account/engagement/install?landingSite=" + landingSite;
      console.log("engagement api url: ", url);

      var cookieRetrieved = userProperties.getProperty('cookie');

      var header = { 'Cookie': cookieRetrieved };
      var options = {
        "method": 'post',
        'contentType': 'application/json',
        "headers": header
      };

      var response = UrlFetchApp.fetch(url, options);
      console.log("engagement api getResponseCode(): ", response.getResponseCode());

      if (response.getResponseCode() == "200") {
        var responseData = response.getContentText()
        responseData = JSON.parse(responseData)
        console.log("engagement api response: ", responseData);
      }

      userProperties.setProperty('isEngagementAPIHit', true);
    }
    /********************** /Engagement api */

    /************Below code is for hitting profile API to save the value of User's Plan*********** */
    hitCreateSessionAPI();
    var url = gscBaseUrl + "/v10/api/profile?authUser=" + loggedInUser;
    console.log("profile api url: ", url);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log("profile api getResponseCode(): ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
      var profileData = JSON.parse(response.getContentText());
      console.log("profileData: ", profileData);

      var userProperties = PropertiesService.getUserProperties();
      userProperties.setProperty('versionFromApi', profileData.version);
      userProperties.setProperty('status', profileData.status);
      var versionFromApi = userProperties.getProperty('versionFromApi');
      var status = userProperties.getProperty('status');
      console.log("homepage.js versionFromApi: ", versionFromApi);
      console.log("homepage.js status: ", status);
    }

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
      var homeScreen = "true";
      if (groupName.length == 0) {

        console.log("homepage.js response.systemGroups: ", response.systemGroups);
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
        return createLabelCard({ e: e, composeEmail: composeEmail, homeScreen: homeScreen });
      }
    }
  } else if (userStatus.responseCode == "200" && userStatus.status != "registeredGranted") {
    return createSigninCard(e);
  }
}

function openUsersList(e) {

  var userStatus = getUserStatusFromGSC();
  console.log("openAddressBook userStatus: ", userStatus);

  if (userStatus.responseCode == "200" && userStatus.status == "registeredGranted") {

    /********************** Hit Engagement api for registered user*/
    var userProperties = PropertiesService.getUserProperties();
    var isHit = userProperties.getProperty('isEngagementAPIHit');
    console.log("isHit: ", isHit);
    if (isHit) {
      console.log("Engagement API already hit");
    } else {
      console.log("hitting engagement API");
      hitCreateSessionAPI();
      var url = gscBaseUrl + "/account/engagement/install?landingSite=" + landingSite;
      console.log("engagement api url: ", url);

      var cookieRetrieved = userProperties.getProperty('cookie');

      var header = { 'Cookie': cookieRetrieved };
      var options = {
        "method": 'post',
        'contentType': 'application/json',
        "headers": header
      };

      var response = UrlFetchApp.fetch(url, options);
      console.log("engagement api getResponseCode(): ", response.getResponseCode());

      if (response.getResponseCode() == "200") {
        var responseData = response.getContentText()
        responseData = JSON.parse(responseData)
        console.log("engagement api response: ", responseData);
      }

      userProperties.setProperty('isEngagementAPIHit', true);
    }
    /********************** /Engagement api */

    /************Below code is for hitting profile API to save the value of User's Plan*********** */
    hitCreateSessionAPI();
    var url = gscBaseUrl + "/v10/api/profile?authUser=" + loggedInUser;
    console.log("profile api url: ", url);

    var userProperties = PropertiesService.getUserProperties();
    var cookieRetrieved = userProperties.getProperty('cookie');

    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'get',
      'contentType': 'application/json',
      "headers": header
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log("profile api getResponseCode(): ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
      var profileData = JSON.parse(response.getContentText());
      console.log("profileData: ", profileData);

      var userProperties = PropertiesService.getUserProperties();
      userProperties.setProperty('versionFromApi', profileData.version);
      userProperties.setProperty('status', profileData.status);
      var versionFromApi = userProperties.getProperty('versionFromApi');
      var status = userProperties.getProperty('status');
      console.log("homepage.js versionFromApi: ", versionFromApi);
      console.log("homepage.js status: ", status);
    }

    var composeEmail = "false";
    var card = createUserGroupsCard({ e: e, composeEmail: composeEmail, homeScreen: "true" });
    var navigation = CardService.newNavigation()
      .pushCard(card);
    var actionResponse = CardService.newActionResponseBuilder()
      .setNavigation(navigation);
    return actionResponse.build();

  } else if (userStatus.responseCode == "200" && userStatus.status != "registeredGranted") {
    return createSigninCard(e);
  }
}