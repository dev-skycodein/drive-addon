//var gscBaseUrl = "https://staging-app.gmailsharedcontacts.com";
var gscBaseUrl = "https://app.getsharedcontacts.com";
console.log("gscBaseUrl: ", gscBaseUrl);
var landingSite = "GSC_DRIVE_ADDON";
var emailAddress = Session.getEffectiveUser().getEmail(); //currently logged in user in gmail
var gcmURL = "https://contacts.google.com/?authuser=" + emailAddress;

// Log the language setting of the person running the script.
console.log("language:", Session.getActiveUserLocale());

function setAvatar(i, name) {
  var backgroundColor;
  if (i % 2 == 0) {
    backgroundColor = "0D8ABC";
  } else if (i % 3 == 0) {
    backgroundColor = "fa583b";
  } else {
    backgroundColor = "ED4F7A";
  }
  return "https://ui-avatars.com/api/?background=" + backgroundColor + "&color=fff&bold=true&size=128&font-size=0.6&length=1&rounded=true&name=" + name;
}

function validateEmail(email) {
  let re = new RegExp(/^([\w\-.]+)@([\w\-.]+)\.([\w]{1,4})$/);
  return re.test(email);
}

function hitCreateSessionAPI() {
  var accountId = getSelf();
  var createSessionUrl = gscBaseUrl + "/user/session/create?code=" + loggedInUser + ":" + accountId;
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    'muteHttpExceptions': true
  };
  var createSessionUrl_response = UrlFetchApp.fetch(createSessionUrl, options);
  console.log("createSession api response: ", createSessionUrl_response.getContentText());

  var cookie = createSessionUrl_response.getAllHeaders()['Set-Cookie'];

  var userProperties = PropertiesService.getUserProperties();
  userProperties.setProperty('cookie', cookie);
}

function checkForInstantSharingApiHitNeed() {
  hitCreateSessionAPI();
  var url = gscBaseUrl + "/api/labels?";// standalone API
  console.log("url: ", url);

  var userProperties = PropertiesService.getUserProperties();
  var cookieRetrieved = userProperties.getProperty('cookie');
  console.log("cookieRetrieved: ", cookieRetrieved);

  var header = { 'Cookie': cookieRetrieved };
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var response = UrlFetchApp.fetch(url, options);

  response = JSON.parse(response.getContentText());
  var data = response.contactsGroups;
  console.log("data: ", data);

  for (var i = 0; i < data.length; i++) {
    if (data[i].status == "SHARED") {
      hitInstantSharingApi(data[i].id);
      break;
    }
  }
}

function hitInstantSharingApi(groupId) {
  console.log("hitInstantSharingApi groupId: ", groupId);
  hitCreateSessionAPI();
  var url = gscBaseUrl + "/chrome/ext/instant/sharing?groupId=" + groupId;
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
  console.log("response.getResponseCode(): ", response.getResponseCode());

  if (response.getResponseCode() == "200") {
    var responseData = response.getContentText();
    responseData = JSON.parse(responseData)
    console.log("instant sharing responseData: ", responseData);
  }
}

var cardAction;
function setPlanNameInHeader() {

  var userProperties = PropertiesService.getUserProperties();
  var versionFromApi = userProperties.getProperty('versionFromApi');
  var status = userProperties.getProperty('status');
  console.log("common.js status: ", status);
  console.log("common.js versionFromApi: ", versionFromApi);

  var planNameToShow;
  if (status == "EVAL") {
    planNameToShow = lang.textEvaluation;
  } else if (status == "EXPIRED") {
    planNameToShow = lang.expiredText;
  } else if (status == "EXPIRED_EVAL") {
    planNameToShow = lang.expiredevaluationText;
  } else if (status == "EXPIRED_PAID") {
    planNameToShow = "Expired paid";
  } else {
    planNameToShow = versionFromApi.toUpperCase();
  }

  console.log("planNameToShow: ", planNameToShow);

  /*
  var words = planNameToShow.split(" ");
  for (let i = 0; i < words.length; i++) { // to make first lette of each word in upper case and rest in lowercase
    words[i] = words[i][0].toUpperCase() + words[i].substr(1).toLowerCase();
  }
  words = words.join(" "); //it will replace commas with spaces

  var planName = words;
  */
  cardAction = CardService.newCardAction()
    .setText(lang.textViewInGCM)
    .setOpenLink(CardService.newOpenLink()
      .setUrl(gcmURL))

  return planNameToShow;
}

function planNameFunction() {
  //Do Nothing
}

function showNotification(notificationText) {
  return CardService.newActionResponseBuilder()
    .setNotification(CardService.newNotification()
      .setText(notificationText)
      .setType(CardService.NotificationType.INFO))
    .build();
}

function getUserStatusFromGSC() {

  var accountId = getSelf();
  console.log('accountId: %s\nloggedInUser: %s ', accountId, loggedInUser);

  //below api returns the userStatus
  var url = gscBaseUrl + "/user/info?authuser=" + loggedInUser + "&id=" + accountId;
  console.log("url: ", url);
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    'muteHttpExceptions': true
  };
  var response = UrlFetchApp.fetch(url, options);
  console.log("user info response: ", response);
  console.log("user info STATUS Code: ", response.getResponseCode());
  var userStatus;
  if (response.getResponseCode() == "200") {
    var data = response.getContentText();
    console.log("data.status", JSON.parse(data).status);
    userStatus = {
      "status": JSON.parse(data).status,
      "responseCode": response.getResponseCode()
    }
  } else {
    userStatus = {
      "responseCode": response.getResponseCode()
    }
  }
  return userStatus;
}

function getUnique(array) {
  var uniqueArray = [];
  // Loop through array values
  for (var value of array) {
    if (uniqueArray.indexOf(value) === -1) {
      uniqueArray.push(value);
    }
  }
  return uniqueArray;
}

function createContactUsingEmailId(emailId, name) {
  console.log("createContactUsingEmailId emailId, name: ", emailId, " : ", name);

  hitCreateSessionAPI();
  var urlAddonAPI = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + emailId;
  console.log("addon api url: ", urlAddonAPI);

  var userProperties = PropertiesService.getUserProperties();
  var cookieRetrieved = userProperties.getProperty('cookie');

  var header = { 'Cookie': cookieRetrieved };
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var responseAddonAPI = UrlFetchApp.fetch(urlAddonAPI, options);
  console.log("addon api getResponseCode(): ", responseAddonAPI.getResponseCode());
  let orgName = "";
  let userName = "";
  if (responseAddonAPI.getResponseCode() == "200") {
    let responseData = responseAddonAPI.getContentText()
    responseData = JSON.parse(responseData)
    console.log("addon api responseData: ", responseData);
    if (responseData[0].sharingType == "DIRECTORY") {
      orgName = responseData[0].usersInfo[0].orgName;
      userName = responseData[0].usersInfo[0].userName;
    } else {
      userName = name; // this name will be from email received 
    }

    var givenName = "";
    var familyName = "";

    if (userName.includes(" ")) {
      [givenName, ...familyName] = userName.split(" ");
      familyName = familyName.join(" ");
    } else {
      givenName = userName;
    }

    console.log("createContactUsingEmailId \ngivenName: ", givenName, "\nfamilyName: ", familyName, "\norgName: ", orgName, "\nemailId: ", emailId);

    hitCreateSessionAPI();
    var cookieRetrieved = userProperties.getProperty('cookie');
    console.log("cookieRetrieved: ", cookieRetrieved);

    let payload = {
      "labels": [6],
      "imageString": "",
      "phoneContactEntry": {
        "givenName": givenName,
        "middleName": "",
        "familyName": familyName,
        "company": orgName,
        "jobTitle": "",
        "emailAddresses": [
          {
            "email": emailId,
            "label": "other",
          }
        ],
        "note": "",
        "phoneNumbers": [],
        "postalAddresses": [],
        "displayName": "",
        "rawContactId": "",
        "urlAddresses": [],
        "hasThumbnail": false,
        "thumbnailPath": "",
        "prefix": "",
        "suffix": "",
        "department": "",
        "recordID": "",
        "birthday": {}
      }
    }
    var url = gscBaseUrl + "/mb/contact";
    console.log("create contact API url in common.js file: ", url);

    console.log("create contact PAYLOAD: ", JSON.stringify(payload));
    var header = { 'Cookie': cookieRetrieved };
    var options = {
      "method": 'post',
      "payload": JSON.stringify(payload),
      'contentType': 'application/json',
      "headers": header,
      "muteHttpExceptions": true
    };

    var response = UrlFetchApp.fetch(url, options);
    console.log("STATUS Code: ", response.getResponseCode());

    if (response.getResponseCode() == "200") {
      console.log("Contact Created Successfully\nNewly Created Contact's Id: ", JSON.parse(response.getContentText()));
      return JSON.parse(response.getContentText());
    }
  }
}

function commentSectionMethod({ contactId, contactEmail }) {

  console.log("commentSectionMethod contactId, contactEmail: ", contactId, contactEmail);
  // this method return false if comments are not found, else returns comments section

  var commentsSection = CardService.newCardSection();

  hitCreateSessionAPI();
  if (contactId.includes("/base/")) {
    contactId = contactId.split("/base/")[1]
  }

  var url = gscBaseUrl + "/api/contact/" + contactId + "/comment/?pageSize=50&page=1";

  console.log("Comment API url: ", url);
  let userProperties = PropertiesService.getUserProperties();
  let cookieRetrieved = userProperties.getProperty('cookie');

  var header = { 'Cookie': cookieRetrieved };
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var response = UrlFetchApp.fetch(url, options);
  console.log("Comment api response.getResponseCode(): ", response.getResponseCode());

  if (response.getResponseCode() == "200") {
    var totalComments = JSON.parse(response.getContentText()).pagesInfo.totalRecords;
    console.log("totalComments: ", totalComments);

    let addCommentButton = CardService.newTextButton()
      .setText("<font color='#4a84f2'>" + lang.textAddComment + "</font>")
      .setOnClickAction(CardService.newAction()
        .setFunctionName("addCommentClick")
        .setParameters({
          'contactId': contactId,
          'emailId': contactEmail
        }))

    if (totalComments > 0) {
      let commentResponses = JSON.parse(response.getContentText()).commentResponses;
      let commentSectionHeader = CardService.newDecoratedText()
        .setStartIcon(CardService.newIconImage()
          .setIconUrl("https://gmailaddon.gmailsharedcontacts.com/images/chat-icon-square.png"))
        .setText(lang.textLastComments)
        .setWrapText(true);
      commentsSection.addWidget(commentSectionHeader);

      let commentCount = 0;
      commentResponses.map(comment => {
        if (commentCount < 2) {
          console.log("Comment: ", comment);
          let commentWidget = CardService.newDecoratedText()
            .setStartIcon(CardService.newIconImage()
              .setIconUrl(comment.pictureUrl)
              .setImageCropType(CardService.ImageCropType.CIRCLE))
            .setText(comment.authorName + ", " + comment.timestamp)
            .setWrapText(true)
            .setBottomLabel(comment.comment)
          commentsSection.addWidget(commentWidget);
          commentCount++;
        } else {
          return
        }
      })

      let commentSectionBottom = CardService.newDecoratedText()
        .setText("<font color='#4a84f2'><b>" + lang.textViewAll + "</b></font>")
        .setOnClickAction(CardService.newAction()
          .setFunctionName("seeAllClick")
          .setParameters({
            'contactId': contactId,
            'emailId': contactEmail
          }))
        .setButton(addCommentButton);

      commentsSection.addWidget(commentSectionBottom);

    } else {
      let commentSectionHeader = CardService.newDecoratedText()
        .setStartIcon(CardService.newIconImage()
          .setIconUrl("https://gmailaddon.gmailsharedcontacts.com/images/chat-icon-square.png"))
        .setText(lang.textNoComment)
        .setWrapText(true);
      commentsSection.addWidget(commentSectionHeader);

      let commentSectionBottom = CardService.newDecoratedText()
        .setText(" ")
        .setButton(addCommentButton);

      commentsSection.addWidget(commentSectionBottom);
    }
    return commentsSection;
  }
}

function contextualCard(e, composeEmail = "false") {

  var accountId = getSelf();
  console.log('accountId: %s\nloggedInUser: %s ', accountId, loggedInUser);

  //below api returns the userStatus
  var url = gscBaseUrl + "/user/info?authuser=" + loggedInUser + "&id=" + accountId;
  console.log("url: ", url);
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    'muteHttpExceptions': true
  };
  var response = UrlFetchApp.fetch(url, options);
  console.log("user info STATUS Code: " + response.getResponseCode());

  if (response.getResponseCode() == "200") {
    var data = response.getContentText();

    userStatus = JSON.parse(data).status;
    console.log("userStatus: ", userStatus);
    if (userStatus == "registeredGranted") {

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

      var checkSessionUrl = gscBaseUrl + "/user/session?accountId=" + accountId;
      console.log("checkSessionUrl: ", checkSessionUrl);
      var options = {
        "method": 'get',
        'contentType': 'application/json'
      };
      var checkSessionUrl_response = UrlFetchApp.fetch(checkSessionUrl, options);
      console.log("checkSessionUrl_response: ", checkSessionUrl_response.getContentText());
      if (checkSessionUrl_response == true) {
        if (e.commonEventObject.hostApp == "DRIVE") {
          return buildDriveContextualCard(e);
        }
      } else {
        var createSessionUrl = gscBaseUrl + "/user/session/create?code=" + loggedInUser + ":" + accountId;
        console.log("createSessionUrl: ", createSessionUrl);
        var options = {
          "method": 'get',
          'contentType': 'application/json'
        };
        var createSessionUrl_response = UrlFetchApp.fetch(createSessionUrl, options);
        console.log("createSessionUrl_response: ", createSessionUrl_response.getContentText());

        var cookie = createSessionUrl_response.getAllHeaders()['Set-Cookie'];

        var userProperties = PropertiesService.getUserProperties();
        userProperties.setProperty('cookie', cookie);

        if (createSessionUrl_response) {

          /************Below code is for hitting profile API to save the value of User's Plan*********** */

          // hitCreateSessionAPI();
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
            console.log("gmail.js versionFromApi: ", versionFromApi);
            console.log("gmail.js status: ", status);
          }
          if (e.commonEventObject.hostApp == "DRIVE") {
            return buildDriveContextualCard(e);
          }
        }
      }
    } else {
      return createSigninCard(e);
    }
  }
}

function ownerSectionMethod({ e, ownerObject, ownerEmail, comingFromEmailCollaboratorsCard = "false" }) {
  console.log("ownerSectionMethod ownerObject: ", ownerObject)

  hitCreateSessionAPI();
  let url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + ownerEmail;
  console.log("ownerSectionMethod addon api url: ", url);

  let userProperties = PropertiesService.getUserProperties();
  let cookieRetrieved = userProperties.getProperty('cookie');

  let header = { 'Cookie': cookieRetrieved };
  let options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var response = UrlFetchApp.fetch(url, options);
  console.log("addon api getResponseCode(): ", response.getResponseCode());

  if (response.getResponseCode() == "200") {
    var responseData = response.getContentText()
    responseData = JSON.parse(responseData)
    console.log("Owner responseData: ", responseData);
    sender = responseData[0];
  }

  console.log("sender: ", sender);

  var sectionSender = CardService.newCardSection();

  let senderObject = {};
  let senderName = "";
  let senderCompanyName = "";
  let senderJobTitle = "";
  let senderPhoneNumber = "";
  let senderMobileNumber = "";
  let senderAddress = "";
  let senderNotes = "";
  let senderPhotoUrl = "";
  senderObject.email = ownerEmail;

  let sharingType = sender.sharingType;

  if (sender.usersInfo.length > 0) {

    var senderUserInfo = sender.usersInfo[0];

    var shareable = senderUserInfo.sharable;
    var deletable = senderUserInfo.deletable;
    var editable = senderUserInfo.editable;
    console.log("permissions SDE: ", shareable, deletable, editable); // string return type

    var senderContactId = senderUserInfo.googleId;
    console.log("senderContactId: ", senderContactId);

    if (senderUserInfo.photoUrl) {
      senderPhotoUrl = senderUserInfo.photoUrl;
    }

    if (senderUserInfo.jobTitle) {
      senderJobTitle = senderUserInfo.jobTitle;
      senderObject.jobTitle = senderUserInfo.jobTitle
    }

    if (senderUserInfo.orgName) {
      senderCompanyName = senderUserInfo.orgName;
      senderObject.organizarion = senderUserInfo.orgName;
    }

    if (senderUserInfo.mobile) {
      senderMobileNumber = senderUserInfo.mobile;
      senderObject.mobile = senderUserInfo.mobile;
    }

    if (senderUserInfo.phone) {
      senderPhoneNumber = senderUserInfo.phone;
      senderObject.phone = senderUserInfo.phone;
    }

    if (!senderUserInfo.mobile && !senderUserInfo.phone) {
      if (senderUserInfo.otherPhoneNumber1) {
        senderMobileNumber = senderUserInfo.otherPhoneNumber1;
        senderObject.mobile = senderUserInfo.otherPhoneNumber1;
      }
      if (senderUserInfo.otherPhoneNumber2) {
        senderPhoneNumber = senderUserInfo.otherPhoneNumber2;
        senderObject.phone = senderUserInfo.otherPhoneNumber2;
      }

    } else if (!senderUserInfo.mobile || !senderUserInfo.phone) {
      if (senderUserInfo.phone && senderUserInfo.otherPhoneNumber1) {
        senderMobileNumber = senderUserInfo.otherPhoneNumber1;
        senderObject.mobile = senderUserInfo.otherPhoneNumber1;
      } else if (senderUserInfo.mobile && senderUserInfo.otherPhoneNumber2) {
        senderPhoneNumber = senderUserInfo.otherPhoneNumber2;
        senderObject.phone = senderUserInfo.otherPhoneNumber2;
      }
    }

    if (senderUserInfo.address) {
      senderAddress = senderUserInfo.address;
    }

    if (senderUserInfo.notes) {
      senderNotes = senderUserInfo.notes;
      senderObject.notes = senderUserInfo.notes;
    }

    if (senderUserInfo.userName) {
      senderName = senderUserInfo.userName;
      senderObject.name = senderUserInfo.userName;
    }
  } else {
    var senderContactId = null; // if the email is not a google contact then senderContactId will be null
  }

  var senderIconUrl = senderName;

  if (senderIconUrl) {
    senderIconUrl = senderIconUrl.replace(/\s/g, "+");
    senderIconUrl = setAvatar(0, senderIconUrl);
  } else {
    senderIconUrl = senderObject.name ? senderObject.name : senderObject.email;
    senderIconUrl = senderIconUrl.replace(/"/g, "");
    senderIconUrl = senderIconUrl.replace(/\s/g, "+");
    senderIconUrl = setAvatar(0, senderIconUrl);
    // senderIconUrl = setAvatar(0, ownerEmail);
  }

  var senderContent;
  var isNotesShown = false;
  var isPhoneShown = false;
  if (senderObject.jobTitle && senderObject.organizarion) {
    senderContent = senderObject.jobTitle + ", " + senderObject.organizarion;
  } else if (senderObject.jobTitle) {
    senderContent = senderObject.jobTitle;
  } else if (senderObject.organizarion) {
    senderContent = senderObject.organizarion;
  } else {
    senderContent = "";
  }
  if (senderContent.length == 0) {
    senderContent = " ";
    if (senderObject.notes) {
      isNotesShown = true;
      senderContent = senderObject.notes;
    }
  }

  console.log("senderContent: ", senderContent);

  var senderFieldNameValue = (senderContactId == null || senderContactId.includes("undefined")) ? ownerEmail : senderContactId; // if id is not avilable then add email address
  console.log("senderFieldNameValue: ", senderFieldNameValue);
  let domainGroupId = "false"; // false means the user is not standing inside any domain group

  var cropStyle = CardService.newImageCropStyle()
    .setImageCropType(CardService.ImageCropType.CIRCLE);

  var borderStyle = CardService.newBorderStyle()
    .setType(CardService.BorderType.NO_BORDER)
    .setCornerRadius(8)
    .setStrokeColor("#00FF00FF");

  var imageComponent = CardService.newImageComponent()
    .setImageUrl(senderPhotoUrl ? senderPhotoUrl : senderIconUrl)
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

  var emptyGrid = CardService.newGridItem()
    .setTitle(" ")
  var name;
  if (e.commonEventObject.hostApp == "GMAIL") {
    ownerObject = JSON.parse(ownerObject)
    console.log("716 ownerObject: ", ownerObject);
    name = senderObject.name ? senderObject.name : ownerObject.name ? ownerObject.name : "null";
  } else {
    name = senderObject.name ? senderObject.name : "null";
  }

  var grid = CardService.newGrid()
    .addItem((sharingType == "UNKNOWN" || sharingType == "DIRECTORY" || shareable == 'true') ? gridItem1 : emptyGrid)
    .addItem(gridItem2)
    .addItem((sharingType == "UNKNOWN" || sharingType == "DIRECTORY" || editable == 'true') ? gridItem3 : emptyGrid)
    .setNumColumns(3)
    .setOnClickAction(CardService.newAction()
      .setFunctionName("gridClick")
      .setParameters({
        'name': name,
        'emailId': ownerEmail,
        'contactId': senderContactId == null ? "null" : senderContactId,
        'domainGroupId': domainGroupId,
        'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard
      }) // added null condition because in email collaborators card, there can be a email which is not a contact and hence contactId does not exist
      .setLoadIndicator(CardService.LoadIndicator.SPINNER));
  sectionSender.addWidget(grid);

  var textGridItem = CardService.newGridItem()
    .setIdentifier("item_senderDetail")
    .setTitle(name != "null" ? name : senderObject.email)
    .setTextAlignment(CardService.HorizontalAlignment.CENTER);
  if (senderContent != " ") {
    textGridItem.setSubtitle(senderContent)
  }

  var textGrid = CardService.newGrid()
    .addItem(textGridItem)
    .setNumColumns(1)
  sectionSender.addWidget(textGrid);
  console.log("senderMobileNumber || senderPhoneNumber: ", senderMobileNumber || senderPhoneNumber);
  if (senderMobileNumber || senderPhoneNumber) {
    let gridNumberText = "";
    if (senderMobileNumber) {
      gridNumberText = "📞 " + senderMobileNumber;
    } else if (senderPhoneNumber) {
      gridNumberText = "📞 " + senderPhoneNumber;
    }

    var phoneGridItem = CardService.newGridItem()
      .setIdentifier("item_001")
      .setTitle(gridNumberText)
      .setTextAlignment(CardService.HorizontalAlignment.CENTER);

    var phoneGrid = CardService.newGrid()
      .addItem(phoneGridItem)
      .setNumColumns(1)
    sectionSender.addWidget(phoneGrid);
  }
  if (!isNotesShown && senderNotes) {
    var senderNotesWidget = CardService.newDecoratedText()
      .setText(senderNotes)
      .setWrapText(true);
    sectionSender.addWidget(senderNotesWidget);
  }

  if (sharingType == "UNKNOWN" || sharingType == "DIRECTORY") {
    let moreDetails = CardService.newDecoratedText()
      .setText("<u><font color='#4a84f2'>" + lang.textMoreDetails + "</u></font>")
      .setOnClickAction(CardService.newAction()
        .setFunctionName("moreDetails")
        .setParameters({
          'emailId': ownerEmail,
          'contactId': senderContactId == null ? "null" : senderContactId,
          "name": name,
          'domainGroupId': domainGroupId,
          'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard
        }) // added null condition because in email collaborators card, there can be a email which is not a contact and hence contactId does not exist
        .setLoadIndicator(CardService.LoadIndicator.SPINNER))
      .setButton(CardService.newTextButton()
        .setText("<font color='#4a84f2'>" + lang.textAddToAContact + "</font>")
        .setOnClickAction(CardService.newAction()
          .setFunctionName("addToAContactClick")
          .setParameters({
            'emailId': ownerEmail,
            'name': name
          })));
    sectionSender.addWidget(moreDetails);

    let createNewContactBtn = CardService.newTextButton()
      .setText("<font color='#4a84f2'>" + lang.textCreateANewContact + "</font>")
      .setOnClickAction(CardService.newAction()
        .setFunctionName("createNewContactClick")
        .setParameters({
          'emailId': ownerEmail,
          'name': name
        })
      )
    let contactSectionBottom = CardService.newDecoratedText()
      .setText(" ")
      .setButton(createNewContactBtn);

    sectionSender.addWidget(contactSectionBottom);
  } else if (sharingType == "USER") {
    let moreDetails = CardService.newDecoratedText()
      .setText("<u><font color='#4a84f2'>" + lang.textMoreDetails + "</u></font>")
      .setOnClickAction(CardService.newAction()
        .setFunctionName("moreDetails")
        .setParameters({
          'emailId': ownerEmail,
          'contactId': senderContactId == null ? "null" : senderContactId,
          "name": name,
          'domainGroupId': domainGroupId,
          'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard
        }) // added null condition because in email collaborators card, there can be a email which is not a contact and hence contactId does not exist
        .setLoadIndicator(CardService.LoadIndicator.SPINNER))
      .setButton(CardService.newTextButton()
        .setText("<font color='#4a84f2'>" + lang.addbtnText2 + "</font>")
        .setOnClickAction(CardService.newAction()
          .setFunctionName("addToLabel")
          .setParameters({
            'emailId': ownerEmail,
            "name": name,
            'contactId': senderContactId == null ? "null" : senderContactId
          })));
    sectionSender.addWidget(moreDetails);
  }

  return sectionSender;
}

function collaboratorSectionMethod({ e, ownerEmail, collaboratorsEmails, comingFromEmailCollaboratorsCard = "false" }) {

  var mentionedEmails = "";
  let userProperties = PropertiesService.getUserProperties();

  if (e.commonEventObject.hostApp == "DOCS") { // sp that we can get the mentioned emails from docs and show them in contactInfo card when a user clicks one of the collaborators from the collaborators list from main screen.
    var doc = DocumentApp.getActiveDocument();
    var body = doc.getBody().getText();
    console.log("body: ", body);

    function extractEmails(text) {
      return text.match(/([a-zA-Z0-9._+-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi);
    }

    if (extractEmails(body) != null) { // extractEmails(body) is null when there is no mentioned emails in the doc
      mentionedEmails = extractEmails(body);
    }
    console.log("collaboratorSectionMethod mentionedEmails: ", mentionedEmails);
  }

  var sectionCollaboratorImage = CardService.newCardSection();
  let collaboratorsIconButtonSet = CardService.newButtonSet();

  let collaboratorsHeader = CardService.newDecoratedText()
    .setText(lang.textCollaborators);

  var collaboratorCounter = 0;

  hitCreateSessionAPI();
  let url = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + collaboratorsEmails;
  console.log("collaboratorSectionMethod addon api URL: ", url);

  let cookieRetrieved = userProperties.getProperty('cookie');

  let header = { 'Cookie': cookieRetrieved };
  let options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };
  var response = UrlFetchApp.fetch(url, options);
  if (response.getResponseCode() == "200") {
    var responseData = response.getContentText()
    responseData = JSON.parse(responseData)
    console.log("addon api responseData: ", responseData);
  }

  var name = "";
  for (let i = 0; i < responseData.length; i++) {
    let collaboratorIconUrl;
    console.log("responseData[", i, "] : ", responseData[i]);

    if (responseData[i].usersInfo.length > 0) {

      if (responseData[i].sharingType == "GROUP") {
        collaboratorIconUrl = "https://gmailaddon.gmailsharedcontacts.com/images/GroupEmailIcon.png";
      } else if (responseData[i].usersInfo[0].photoUrl) {
        collaboratorIconUrl = responseData[i].usersInfo[0].photoUrl;
      } else {
        collaboratorIconUrl = setAvatar(i, responseData[i].userOrGroupEmailId);
      }

    } else if (responseData[i].sharingType == "GROUP") {
      collaboratorIconUrl = "https://gmailaddon.gmailsharedcontacts.com/images/GroupEmailIcon.png";
    } else {
      collaboratorIconUrl = setAvatar(i, responseData[i].userOrGroupEmailId);
    }

    let collaboratorContactId;
    if (responseData[i].usersInfo.length > 0) {
      collaboratorContactId = responseData[i].usersInfo[0].googleId;
    } else {
      collaboratorContactId = null;
    }

    if (responseData[i].userOrGroupEmailId.toLowerCase() != ownerEmail.toLowerCase()) { // to show images of only first five collaborators and image of sender is not one of them
      collaboratorCounter++;
      if (collaboratorCounter <= 5) {
        if (responseData[i].sharingType == "USER" || responseData[i].sharingType == "UNKNOWN" || responseData[i].sharingType == "DIRECTORY") {

          name = (responseData[i].usersInfo.length > 0 && responseData[i].usersInfo[0].userName) ?
            responseData[i].usersInfo[0].userName : "null";

          console.log("collaboratorSectionMethod name [", i, "]: ", name);

          let addButtonWidget = CardService.newImageButton()
            .setAltText(responseData[i].userOrGroupEmailId)
            .setIconUrl(collaboratorIconUrl)
            .setOnClickAction(CardService.newAction()
              .setFunctionName('contactInfo')
              .setParameters({
                'name': name,
                'contactEmail': responseData[i].userOrGroupEmailId,
                'contactId': collaboratorContactId == null ? "null" : collaboratorContactId,
                'domainGroupId': "false",
                'comingFromEmailCollaboratorsCard': comingFromEmailCollaboratorsCard.toString(),
                "allEmail": collaboratorsEmails.toString(),
                "mentionedEmails": mentionedEmails.toString()
              }))
          collaboratorsIconButtonSet.addButton(addButtonWidget);
        } else if (responseData[i].sharingType == "GROUP") {
          let addButtonWidget = CardService.newImageButton()
            .setAltText(responseData[i].userOrGroupEmailId)
            .setIconUrl(collaboratorIconUrl)
            .setOnClickAction(CardService.newAction()
              .setFunctionName("viewGroupMembers")
              .setParameters({ "groupEmailID": responseData[i].userOrGroupEmailId }))
          collaboratorsIconButtonSet.addButton(addButtonWidget);
        }
      }
    }
    if (responseData[i].userOrGroupEmailId.toLowerCase() != ownerEmail.toLowerCase() && collaboratorCounter > 5) {
      /*
      let iconUrl = "https://ui-avatars.com/api/?background=" + "F5F5F5" + "&color=2A3D51&bold=true&size=128&font-size=0.6&length=2&rounded=true&name=" + "+" + (responseData.length - 5);
      let addButtonWidget = CardService.newImageButton()
          .setAltText((responseData.length - 5) + " Others") // remaining collaborators
          .setIconUrl(iconUrl)
          .setOnClickAction(CardService.newAction().setFunctionName('viewEmailCollaborators').setParameters({ "allEmail": allEmail.toString(), "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard }))
          */

      let addButtonWidget = CardService.newTextButton()
        .setText("+" + (responseData.length - 6))
        .setOnClickAction(CardService.newAction().
          setFunctionName('viewEmailCollaborators')
          .setParameters({
            "allEmail": collaboratorsEmails.toString(),
            "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard
          }))

      collaboratorsIconButtonSet.addButton(addButtonWidget);
      break; // for only one numbered avatar for remaining collaborators
    }
  }

  if (collaboratorCounter > 0 && collaboratorCounter <= 5) {
    let addButtonWidget = CardService.newTextButton()
      .setText("<font color='#4a84f2'>" + lang.textViewAll + "</font>")
      .setOnClickAction(CardService.newAction()
        .setFunctionName('viewEmailCollaborators')
        .setParameters({
          "allEmail": collaboratorsEmails.toString(),
          "comingFromEmailCollaboratorsCard": comingFromEmailCollaboratorsCard.toString()
        }))
    collaboratorsIconButtonSet.addButton(addButtonWidget);
  }

  if (e.commonEventObject.hostApp == "DOCS" && collaboratorCounter > 0) {
    sectionCollaboratorImage.addWidget(collaboratorsHeader);
  }

  sectionCollaboratorImage.addWidget(collaboratorsIconButtonSet);
  return sectionCollaboratorImage;
}

function addCommentClick(e) {

  var contactId = e.parameters.contactId;
  var emailId = e.parameters["emailId"];
  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);

  console.log("addCommentClick emailId: ", emailId);
  userProperties.setProperty('currentCollaborator', emailId);
  if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
    userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
  }

  let accountId = getSelf();

  var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=addNotes" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

  return CardService.newActionResponseBuilder()
    .setOpenLink(CardService.newOpenLink()
      .setUrl(setUrl)
      .setOpenAs(CardService.OpenAs.OVERLAY)
      .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
    .build();

}

function seeAllClick(e) {

  var contactId = e.parameters.contactId;
  var emailId = e.parameters.emailId;
  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("versionFromApi: ", versionFromApi);

  console.log("seeAllClick emailId: ", emailId);
  userProperties.setProperty('currentCollaborator', emailId);
  if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
    userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
  }

  let accountId = getSelf();

  var setUrl = gscBaseUrl + "/popup/contact/" + contactId + "?action=viewNotes" + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;

  return CardService.newActionResponseBuilder()
    .setOpenLink(CardService.newOpenLink()
      .setUrl(setUrl)
      .setOpenAs(CardService.OpenAs.OVERLAY)
      .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
    .build();
}

function addToLabel(e) {
  console.log("addToLabel e: ", e);
  var contactId = e.parameters.contactId;
  var emailId = e.parameters.emailId;
  var name = e.parameters.name == "null" ? "" : e.parameters.name;

  if (contactId.includes("base/")) {
    contactId = contactId.split("base/")[1];
  }

  console.log("contactId: ", contactId, "\nemailId: ", emailId);

  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);

  console.log("addToLabel emailId: ", emailId);
  userProperties.setProperty('currentCollaborator', emailId);
  if (e.commonEventObject.hostApp == "DRIVE" && e.drive.activeCursorItem && e.drive.activeCursorItem.id) {
    userProperties.setProperty('activeCursorItemId', e.drive.activeCursorItem.id);
  }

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

function addToAContactClick(e) {
  console.log("addToAContactClickDrive e: ", e);
  var emailId = e.parameters.emailId;
  var name = e.parameters.name == "null" ? "" : e.parameters.name;

  console.log("emailId: ", emailId, "\nname:", name);

  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);
  let accountId = getSelf();

  hitCreateSessionAPI();
  var urlAddonAPI = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + emailId;
  console.log("addon api url: ", urlAddonAPI);

  var cookieRetrieved = userProperties.getProperty('cookie');

  var header = { 'Cookie': cookieRetrieved };
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var responseAddonAPI = UrlFetchApp.fetch(urlAddonAPI, options);
  console.log("addon api getResponseCode(): ", responseAddonAPI.getResponseCode());
  let orgName = "";
  let userName = "";
  if (responseAddonAPI.getResponseCode() == "200") {
    let responseData = responseAddonAPI.getContentText()
    responseData = JSON.parse(responseData)
    console.log("addon api responseData: ", responseData);
    if (responseData[0].sharingType == "DIRECTORY") {
      orgName = responseData[0].usersInfo[0].orgName;
      userName = responseData[0].usersInfo[0].userName;
    } else {
      userName = name;
    }

    var givenName = "";
    var familyName = "";

    if (userName.includes(" ")) {
      [givenName, ...familyName] = userName.split(" ");
      familyName = familyName.join(" ");
    } else {
      givenName = userName;
    }

    let contactObject = {
      contactEmail: emailId
    }

    if (givenName) {
      contactObject.contactGivenName = givenName;
    }
    if (familyName) {
      contactObject.contactFamilyName = familyName;
    }
    if (orgName) {
      contactObject.contactOrgName = orgName;
    }

    console.log("givenName: ", givenName, "\nfamilyName: ", familyName, "\norgName: ", orgName, "\nemailId: ", emailId);
    console.log("contactObject: ", contactObject);
    var queryString = Object.keys(contactObject).map(key => key + '=' + contactObject[key]).join('&');
    console.log("queryString: ", queryString);

    var setUrl = gscBaseUrl + "/popup/contact/?action=addToAContact&" + queryString + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
    console.log("setUrl: ", setUrl);
    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  }
}

function createNewContactClick(e) {
  console.log("createNewContactClick e: ", e);

  var emailId = e.parameters.emailId;
  var name = e.parameters.name == "null" ? "" : e.parameters.name;

  console.log("emailId: ", emailId, "\nname:", name);

  let userProperties = PropertiesService.getUserProperties();
  let versionFromApi = userProperties.getProperty('versionFromApi');
  let status = userProperties.getProperty('status');
  console.log("common.js versionFromApi: ", versionFromApi);
  let accountId = getSelf();

  hitCreateSessionAPI();
  var urlAddonAPI = gscBaseUrl + "/api/gmailAddOn/contacts?emailList=" + emailId;
  console.log("addon api url: ", urlAddonAPI);

  var cookieRetrieved = userProperties.getProperty('cookie');

  var header = { 'Cookie': cookieRetrieved };
  var options = {
    "method": 'get',
    'contentType': 'application/json',
    "headers": header
  };

  var responseAddonAPI = UrlFetchApp.fetch(urlAddonAPI, options);
  console.log("addon api getResponseCode(): ", responseAddonAPI.getResponseCode());
  let orgName = "";
  let userName = "";
  if (responseAddonAPI.getResponseCode() == "200") {
    let responseData = responseAddonAPI.getContentText()
    responseData = JSON.parse(responseData)
    console.log("addon api responseData: ", responseData);
    if (responseData[0].sharingType == "DIRECTORY") {
      orgName = responseData[0].usersInfo[0].orgName;
      userName = responseData[0].usersInfo[0].userName;
    } else {
      userName = name;
    }

    var givenName = "";
    var familyName = "";

    if (userName.includes(" ")) {
      [givenName, ...familyName] = userName.split(" ");
      familyName = familyName.join(" ");
    } else {
      givenName = userName;
    }

    let contactObject = {
      contactEmail: emailId
    }

    if (givenName) {
      contactObject.contactGivenName = givenName;
    }
    if (familyName) {
      contactObject.contactFamilyName = familyName;
    }
    if (orgName) {
      contactObject.contactOrgName = orgName;
    }

    console.log("givenName: ", givenName, "\nfamilyName: ", familyName, "\norgName: ", orgName, "\nemailId: ", emailId);
    console.log("contactObject: ", contactObject);
    var queryString = Object.keys(contactObject).map(key => key + '=' + contactObject[key]).join('&');
    console.log("queryString: ", queryString);


    var setUrl = gscBaseUrl + "/popup/contact/?action=createNewContact&" + queryString + "&userId=" + accountId + "&plan=" + versionFromApi + "&status=" + status + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
    console.log("setUrl: ", setUrl);
    return CardService.newActionResponseBuilder()
      .setOpenLink(CardService.newOpenLink()
        .setUrl(setUrl)
        .setOpenAs(CardService.OpenAs.OVERLAY)
        .setOnClose(CardService.OnClose.RELOAD_ADD_ON))
      .build();
  }
}