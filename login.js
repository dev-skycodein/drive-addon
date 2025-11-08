function createSigninCard(e) {
  
  var accountId = getSelf();
  
  var openURL = gscBaseUrl + "/contacts?src=gsminstallgmailaddon&landingSite=" + landingSite + "&landingPage=Listing&form=[Inbox-Install]" + "&userId=" + accountId + "&login_hint=" + Session.getEffectiveUser().getEmail() + "&userEmail=" + Session.getEffectiveUser().getEmail() + "&userLanguage=" + userLanguage;
  console.log("signUpAction URL HIT: ", openURL);

  var image1 = CardService.newImage().setImageUrl("https://gmailaddon.gmailsharedcontacts.com/images/signInScreenImage1.png")

  var text1 = CardService.newDecoratedText()
    .setText(lang.textEmpowerWorkspace)
    .setWrapText(true);

  var image3 = CardService.newImage().setImageUrl("https://gmailaddon.gmailsharedcontacts.com/images/signInScreenImage3.png")

  var signinButton = CardService.newImage().setImageUrl("https://gmailaddon.gmailsharedcontacts.com/images/signInScreenImage4.jpg")
    .setOpenLink(CardService.newOpenLink()
      .setUrl(openURL)
      .setOpenAs(CardService.OpenAs.FULL_SIZE)
      .setOnClose(CardService.OnClose.RELOAD_ADD_ON));

  var textForAddon = CardService.newDecoratedText()
    .setStartIcon(CardService.newIconImage()
      .setIconUrl("https://gmailaddon.gmailsharedcontacts.com/images/signin_botton_icon.png")
    )
    .setText(lang.textGSCisBestWay)
    .setWrapText(true);

  var card = CardService.newCardBuilder()
    .addSection(CardService.newCardSection()
      .addWidget(image1)
      .addWidget(text1)
      .addWidget(image3)
      .addWidget(signinButton)
      .addWidget(textForAddon))
    .build();
  return card;
}