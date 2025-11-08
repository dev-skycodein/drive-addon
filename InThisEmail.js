const card = CardService.newCardBuilder();
const userProperties = PropertiesService.getUserProperties();

let googleContactResponse = null;

function getEmailDetails () {
	const emailEvent = JSON.parse(userProperties.getProperty('emailEvent')) || null;

	if (emailEvent.messageMetadata) {

		let accessToken;

		try {
			accessToken = emailEvent.messageMetadata.accessToken;
		} catch (emailEvent) {
			return errorCard(lang.textSomethingWentWrongOnEmail);
		}

		GmailApp.setCurrentMessageAccessToken(accessToken);

		let messageId = emailEvent.messageMetadata.messageId;
		let senderName = GmailApp.getMessageById(messageId).getFrom();
		let senderEmail = senderName.includes('<') ? senderName.split('<')[1].slice(0, -1) : senderName;

		let message = GmailApp.getMessageById(messageId);
		let subject = message.getSubject();
		let body = message.getPlainBody();
		let date = new Date(GmailApp.getMessageById(messageId).getDate());
		let formattedDate = date.toISOString();

		console.log(emailEvent)

		return {
			"mailSignature": messageId,
			"senderName": senderName,
			"senderEmailId": senderEmail,
			"subject": subject,
			"body": body,
			"emailDate": formattedDate
		}

	} else {
		return null
	}
}

/**
 *
 * LABELS ATTACHMENT RESPONSE CARD
 *
 */

function handleAddLabel (e) {

	let attachedLabels = JSON.parse(e.parameters.attachedLabels);
	let isLabelAttached = false;

	/*attachedLabels.forEach(attachedLabel => {
	  e.formInputs.selectedLabels.forEach( selectedLabel => {
		if (selectedLabel === attachedLabel.id) {
		  isLabelAttached = true;
		}
	  })
	});*/

	let payload = null;

	if(!isLabelAttached){
		payload = {
			"labelIdsToAdd":[{
				"ownerId": getSelf(),
				"labelId": e.formInput.selectedLabel
			}],
			"contactDataList":[{
				"id":e.parameters.googleId,
				"type":"contact"
			}]
		}
	} else {
		payload = {
			"labelIdsToRemove":[{
				"ownerId": getSelf(),
				"labelId": e.formInput.selectedLabel
			}],
			"contactDataList":[{
				"id":e.parameters.googleId,
				"type":"contact"
			}]
		}
	}

	/* hitCreateSessionAPI();

	 let putLabelAttachmentUrl = gscBaseUrl + "/api/contact/membership?labelId=6&ownerId=" + getSelf();

	 let putLabelAttachmentCookieRetrieved = userProperties.getProperty('cookie');

	 let putLabelAttachmentResponse = UrlFetchApp.fetch(putLabelAttachmentUrl, {
	   "method": 'put',
	   "payload": JSON.stringify(payload),
	   'contentType': 'application/json',
	   "headers": { 'Cookie': putLabelAttachmentCookieRetrieved }
	 });*/

	/*if(putLabelAttachmentResponse.getResponseCode() === 200) {
	  putLabelAttachmentResponse = JSON.parse(putLabelAttachmentResponse.getContentText());
	}*/

	//userProperties.setProperty('addedLabelResponse', 'Labels attachment successfully updated for this contact.');

	const card = CardService.newCardBuilder()
		.addSection(
			CardService.newCardSection()
				.addWidget(
					CardService.newTextParagraph().setText(JSON.stringify(e))
				)
		)
		.build();

	return card;

}

/**
 *
 * CONTACT DATA CALL
 *
 */

function contactDataCall () {
	let emailDetails = getEmailDetails();

	hitCreateSessionAPI();

	let googleContactUrl = gscBaseUrl + "/api/v2/addon/gmail/contact";

	let googleContactCookieRetrieved = userProperties.getProperty('cookie');

	return googleContactResponse = UrlFetchApp.fetch(googleContactUrl, {
		"method": 'post',
		'payload': JSON.stringify(emailDetails),
		'contentType': 'application/json',
		"headers": { 'Cookie': googleContactCookieRetrieved }
	});
}

/**
 *
 * HEADER
 *
 */

function buildHeaderCard() {

	contactDataCall();

	if (googleContactResponse.getResponseCode() === 200) {

		googleContactResponse = JSON.parse(googleContactResponse.getContentText());

		const myHeader = CardService.newCardHeader()
			.setTitle(
				typeof(googleContactResponse.name) === "object"
					?
					googleContactResponse.name.value
						?
						googleContactResponse.name.value
						:
						googleContactResponse.name.newValue
							?
							googleContactResponse.name.newValue
							:
							googleContactResponse.name
					:
					googleContactResponse.name
			)
			.setSubtitle(
				typeof(googleContactResponse.name) === "object"
					?
					(googleContactResponse.phoneContactEntry.jobTitle.value || googleContactResponse.phoneContactEntry.jobTitle.newValue) && (googleContactResponse.phoneContactEntry.company.oldValue || googleContactResponse.phoneContactEntry.company.newValue)
						?
						(googleContactResponse.phoneContactEntry.jobTitle.value || googleContactResponse.phoneContactEntry.jobTitle.newValue) + ', ' + (googleContactResponse.phoneContactEntry.company.value || googleContactResponse.phoneContactEntry.company.newValue)
						:
						(googleContactResponse.phoneContactEntry.company.value || googleContactResponse.phoneContactEntry.company.newValue)
							?
							(googleContactResponse.phoneContactEntry.company.value || googleContactResponse.phoneContactEntry.company.newValue)
							:
							(googleContactResponse.phoneContactEntry.jobTitle.value || googleContactResponse.phoneContactEntry.jobTitle.newValue)
								?
								(googleContactResponse.phoneContactEntry.jobTitle.value || googleContactResponse.phoneContactEntry.jobTitle.newValue)
								:
								''
					:
					googleContactResponse.phoneContactEntry.jobTitle && googleContactResponse.phoneContactEntry.company
						?
						googleContactResponse.phoneContactEntry.jobTitle + ', ' + googleContactResponse.phoneContactEntry.company
						:
						googleContactResponse.phoneContactEntry.company
							?
							googleContactResponse.phoneContactEntry.company
							:
							googleContactResponse.phoneContactEntry.jobTitle
								?
								googleContactResponse.phoneContactEntry.jobTitle
								:
								''
			)
			.setImageStyle(CardService.ImageStyle.CIRCLE)
			.setImageUrl(googleContactResponse.imageString);

		card.setHeader(myHeader);

	}

}


/**
 *
 * LABELS LIST
 *
 */

function buildLabelsListCard() {

	contactDataCall();

	if (googleContactResponse.getResponseCode() === 200) {

		googleContactResponse = JSON.parse(googleContactResponse.getContentText());

		let headSection = CardService.newDecoratedText().setText("<b>Contacts in:</b>");

		let labelsListCardSection = CardService.newCardSection();

		labelsListCardSection.addWidget(headSection);

		let attachedLabels = googleContactResponse.labels;

		attachedLabels.forEach( label => {
			labelsListCardSection.addWidget(
				CardService.newDecoratedText().setStartIcon(
					CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('label'))
				).setText(label.name)
			)
		})

		/*labelsListCardSection.addWidget(CardService.newDecoratedText()
					.setButton(
					  CardService.newTextButton().setText("Update list").setOnClickAction(CardService.newAction()
				  .setFunctionName("handleAddNewLabel").setParameters({attachedLabelsParam: JSON.stringify(attachedLabels), contactIdParam: googleContactResponse.id}))
					));*/

		card.addSection(labelsListCardSection);

	}

}

/**
 *
 * HANDLE ADD NEW LABEL
 *
 */

function handleAddNewLabel ( props ) {

	hitCreateSessionAPI();

	let fetchLabelsUrl = gscBaseUrl + "/api/labels";

	let fetchLabelsCookieRetrieved = userProperties.getProperty('cookie');

	fetchLabelsResponse = UrlFetchApp.fetch(fetchLabelsUrl, {
		"method": 'get',
		'contentType': 'application/json',
		"headers": { 'Cookie': fetchLabelsCookieRetrieved }
	});

	let attachedLabels = props.parameters.attachedLabelsParam;
	let contactId = props.parameters.contactIdParam;

	let multiSelect = CardService.newSelectionInput()
		.setType(CardService.SelectionInputType.CHECK_BOX)
		.setFieldName("selectedLabel")
		.setOnChangeAction(CardService.newAction().setFunctionName("handleAddLabel").setParameters({ "googleId": contactId, "attachedLabels": attachedLabels}));

	let labelsListCardSection = CardService.newCardSection();

	if(fetchLabelsResponse.getResponseCode() === 200){

		fetchLabelsResponse = JSON.parse(fetchLabelsResponse.getContentText());

		fetchLabelsResponse.contactsGroups.forEach(group => {
			const labelExists = JSON.parse(attachedLabels).some(label => label.id === group.id);
			if(labelExists){
				multiSelect.addItem(group.name, group.id, true);
			} else {
				multiSelect.addItem(group.name, group.id, false);
			}
		})

		card.addSection(
			labelsListCardSection
				.addWidget(multiSelect)
				.addWidget(CardService.newDecoratedText()
					.setButton(
						CardService.newTextButton().setText("Get back").setOnClickAction(CardService.newAction()
							.setFunctionName("buildEmailContactsCard"))
					))
		)

	}

	return card.build();
}

/**
 *
 * CONTACT DETAILS
 *
 */

function buildContactDetailsCard() {

	contactDataCall();

	if (googleContactResponse.getResponseCode() === 200) {

		googleContactResponse = JSON.parse(googleContactResponse.getContentText());

		const currentContactDetailsSectionState = userProperties.getProperty('contactDetailsSectionState') || 'collapsed';

		if (currentContactDetailsSectionState === 'expanded') {

			let myButtonStyle = CardService.TextButtonStyle.BORDERLESS;

			let myButton = CardService.newTextButton()
				.setText("▲")
				.setTextButtonStyle(myButtonStyle)
				.setBackgroundColor('#ffffff')
				.setOnClickAction(CardService.newAction()
					.setFunctionName("handleContactDetailsSectionState"));

			let headSection = CardService.newDecoratedText()
				.setText("<b>Contact details</b>")
				.setButton(myButton);

			let contactDetailsSection = CardService.newCardSection().addWidget(headSection);

			card.addSection(contactDetailsSection);

			let contactDetailSection = CardService.newCardSection();

			if (googleContactResponse.phoneContactEntry.emailAddresses) {
				googleContactResponse.phoneContactEntry.emailAddresses.forEach(emailAddress => {
					contactDetailSection.addWidget(
						CardService.newDecoratedText()
							.setStartIcon(
								CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('email'))
							)
							.setTopLabel(
								typeof(emailAddress.label) === "object"
									?
									emailAddress.label.value
										?
										emailAddress.label.value.charAt(0).toLocaleUpperCase() + emailAddress.label.value.substr(1)
										:
										emailAddress.label.oldValue && emailAddress.label.newValue
											?
											'<font color="#cc0000"><s>' + emailAddress.label.oldValue.charAt(0).toLocaleUpperCase() + emailAddress.label.oldValue.substr(1) + '</s></font> <font color="#00cc00">' + emailAddress.label.newValue.charAt(0).toLocaleUpperCase() + emailAddress.label.newValue.substr(1) + '</font>'
											:
											emailAddress.label.charAt(0).toLocaleUpperCase() + emailAddress.label.substr(1)
									:
									emailAddress.label.charAt(0).toLocaleUpperCase() + emailAddress.label.substr(1)

							)
							.setText(
								typeof(emailAddress.email) === "object"
									?
									emailAddress.email.value
										?
										emailAddress.email.value
										:
										emailAddress.email.oldValue && emailAddress.email.newValue
											?
											'<font color="#cc0000"><s>' + emailAddress.email.oldValue + '</s></font> <font color="#00cc00">' + emailAddress.email.newValue + '</font>'
											:
											emailAddress.email
									:
									emailAddress.email
							)
					)
				})
			}

			if (googleContactResponse.phoneContactEntry.phoneNumbers) {
				googleContactResponse.phoneContactEntry.phoneNumbers.forEach(phoneNumber => {
					contactDetailSection.addWidget(
						CardService.newDecoratedText()
							.setStartIcon(
								CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('phone'))
							)
							.setTopLabel(
								typeof(phoneNumber.label) === "object"
									?
									phoneNumber.label.value
										?
										phoneNumber.label.value.charAt(0).toLocaleUpperCase() + phoneNumber.label.value.substr(1)
										:
										phoneNumber.label.oldValue && phoneNumber.label.newValue
											?
											'<font color="#cc0000"><s>' + phoneNumber.label.oldValue.charAt(0).toLocaleUpperCase() + phoneNumber.label.oldValue.substr(1) + '</s></font> <font color="#00cc00">' + phoneNumber.label.newValue.charAt(0).toLocaleUpperCase() + phoneNumber.label.newValue.substr(1) + '</font>'
											:
											phoneNumber.label.charAt(0).toLocaleUpperCase() + phoneNumber.label.substr(1)
									:
									phoneNumber.label.charAt(0).toLocaleUpperCase() + phoneNumber.label.substr(1)
							)
							.setText(
								typeof(phoneNumber.number) === "object"
									?
									phoneNumber.number.value
										?
										phoneNumber.number.value
										:
										phoneNumber.number.oldValue && phoneNumber.number.newValue
											?
											'<font color="#cc0000"><s>' + phoneNumber.number.oldValue + '</s></font> <font color="#00cc00">' + phoneNumber.number.newValue + '</font>'
											:
											phoneNumber.number
									:
									phoneNumber.number
							)
					)
				})
			}

			if(googleContactResponse.phoneContactEntry.company){
				contactDetailSection.addWidget(
					CardService.newDecoratedText()
						.setStartIcon(
							CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('domain'))
						)
						.setText(
							typeof(googleContactResponse.phoneContactEntry.company) === "object"
								?
								googleContactResponse.phoneContactEntry.company.value
									?
									googleContactResponse.phoneContactEntry.company.value
									:
									googleContactResponse.phoneContactEntry.company.oldValue && googleContactResponse.phoneContactEntry.company.newValue
										?
										'<font color="#cc0000"><s>' + googleContactResponse.phoneContactEntry.company.oldValue + '</s></font> <font color="#00cc00">' + googleContactResponse.phoneContactEntry.company.newValue + '</font>'
										:
										googleContactResponse.phoneContactEntry.company
								:
								googleContactResponse.phoneContactEntry.company
						)
				)
			}

			if(googleContactResponse.phoneContactEntry.jobTitle){
				contactDetailSection.addWidget(
					CardService.newDecoratedText()
						.setStartIcon(
							CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('work'))
						)
						.setText(
							typeof(googleContactResponse.phoneContactEntry.jobTitle) === "object"
								?
								googleContactResponse.phoneContactEntry.jobTitle.value
									?
									googleContactResponse.phoneContactEntry.jobTitle.value
									:
									googleContactResponse.phoneContactEntry.jobTitle.oldValue && googleContactResponse.phoneContactEntry.jobTitle.newValue
										?
										'<font color="#cc0000"><s>' + googleContactResponse.phoneContactEntry.jobTitle.oldValue + '</s></font> <font color="#00cc00">' + googleContactResponse.phoneContactEntry.jobTitle.newValue + '</font>'
										:
										googleContactResponse.phoneContactEntry.jobTitle
								:
								googleContactResponse.phoneContactEntry.jobTitle
						)
						.setWrapText(true)
				)
			}

			if (googleContactResponse.phoneContactEntry.postalAddresses) {
				googleContactResponse.phoneContactEntry.postalAddresses.forEach(postalAddress => {
					contactDetailSection.addWidget(
						CardService.newDecoratedText()
							.setStartIcon(
								CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('location_on'))
							)
							.setTopLabel(
								typeof(postalAddress.label) === "object"
									?
									postalAddress.label.value
										?
										postalAddress.label.value.charAt(0).toLocaleUpperCase() + postalAddress.label.value.substr(1)
										:
										postalAddress.label.oldValue && postalAddress.label.newValue
											?
											'<font color="#cc0000"><s>' + postalAddress.label.oldValue.charAt(0).toLocaleUpperCase() + postalAddress.label.oldValue.substr(1) + '</s></font> <font color="#00cc00">' + postalAddress.label.newValue.charAt(0).toLocaleUpperCase() + postalAddress.label.newValue.substr(1) + '</font>'
											:
											postalAddress.label.charAt(0).toLocaleUpperCase() + postalAddress.label.substr(1)
									:
									postalAddress.label.charAt(0).toLocaleUpperCase() + postalAddress.label.substr(1)
							)
							.setText(
								typeof(postalAddress.formattedAddress) === "object"
									?
									postalAddress.formattedAddress.value
										?
										postalAddress.formattedAddress.value
										:
										postalAddress.formattedAddress.oldValue && postalAddress.formattedAddress.newValue
											?
											'<font color="#cc0000"><s>' + postalAddress.formattedAddress.oldValue + '</s></font> <font color="#00cc00">' + postalAddress.formattedAddress.newValue + '</font>'
											:
											postalAddress.formattedAddress
									:
									postalAddress.formattedAddress
							)
							.setWrapText(true)
					)
				})
			}

			if(googleContactResponse.phoneContactEntry.birthday){
				contactDetailSection.addWidget(
					CardService.newDecoratedText()
						.setStartIcon(
							CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('cake'))
						)
						.setText(
							typeof(googleContactResponse.phoneContactEntry.birthday) === "object"
								?
								googleContactResponse.phoneContactEntry.birthday.value
									?
									googleContactResponse.phoneContactEntry.birthday.value
									:
									googleContactResponse.phoneContactEntry.birthday.oldValue && googleContactResponse.phoneContactEntry.birthday.newValue
										?
										'<font color="#cc0000"><s>' + googleContactResponse.phoneContactEntry.birthday.oldValue + '</s></font> <font color="#00cc00">' + googleContactResponse.phoneContactEntry.birthday.newValue + '</font>'
										:
										googleContactResponse.phoneContactEntry.birthday
								:
								pgoogleContactResponse.phoneContactEntry.birthday
						)
				)
			}

			if(googleContactResponse.phoneContactEntry.userDefined.length > 0){
				googleContactResponse.phoneContactEntry.userDefined.filter(filteredItem => filteredItem.value !== "").forEach( item => {
					contactDetailSection.addWidget(
						CardService.newDecoratedText()
							.setStartIcon(
								CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('bookmark'))
							)
							.setTopLabel(item.key)
							.setText(
								typeof(item.value) === "object"
									?
									item.value.value
										?
										item.value.value
										:
										item.value.oldValue && item.value.newValue
											?
											'<font color="#cc0000"><s>' + item.value.oldValue + '</s></font> <font color="#00cc00">' + item.value.newValue + '</font>'
											:
											item.value
									:
									item.value
							)
					)
				})
			}

			if(googleContactResponse.phoneContactEntry.note){
				contactDetailSection.addWidget(
					CardService.newDecoratedText()
						.setStartIcon(
							CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('description'))
						)
						.setText(
							typeof(googleContactResponse.phoneContactEntry.note) === "object"
								?
								googleContactResponse.phoneContactEntry.note.value
									?
									googleContactResponse.phoneContactEntry.note.value
									:
									googleContactResponse.phoneContactEntry.note.oldValue && googleContactResponse.phoneContactEntry.note.newValue
										?
										'<font color="#cc0000"><s>' + googleContactResponse.phoneContactEntry.note.oldValue + '</s></font> <font color="#00cc00">' + googleContactResponse.phoneContactEntry.note.newValue + '</font>'
										:
										googleContactResponse.phoneContactEntry.note
								:
								googleContactResponse.phoneContactEntry.note
						)
						.setWrapText(true)
				)
			}

			card.addSection(contactDetailSection);

			/*card.addSection(
			  CardService.newCardSection()
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('email'))
				  )
				  .setTopLabel('Office')
				  .setText("sid@getsharedcontacts.com"),
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setIconUrl(
					'https://getsharedcontacts.com/wp-content/uploads/2025/03/empty_icon.png',
					))
				  .setTopLabel('Home')
				  .setText("nicanorsidgar25@gmail.com"),
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('phone'))
				  )
				  .setTopLabel("<font color=\"#990000\"><s>Mobile</s></font>")
				  .setText("<font color=\"#990000\"><s>+1 917 555 6665</s></font>")
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setIconUrl(
					'https://getsharedcontacts.com/wp-content/uploads/2025/03/empty_icon.png',
					))
				  .setTopLabel('Mobile')
				  .setText("+1 917 555 6666")
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setIconUrl(
					'https://getsharedcontacts.com/wp-content/uploads/2025/03/empty_icon.png',
					))
				  .setTopLabel('Work')
				  .setText("+1 121 777 5401")
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('location_on'))
				  )
				  .setTopLabel('Home')
				  .setText("6532, Calle de Panama, Roda 6, Managua, MG, Nicaragua").setWrapText(true)
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('cake'))
				  )
				  .setText("1986/06/12")
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('note'))
				  )
				  .setText(
					"Sidgar is a nice guy. He sometimes work from night but wake up very early, even when there are no chicken yelling in the farm. This is why we could always get in touch with him in any occasions."
				  ).setWrapText(true)
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setStartIcon(
					CardService.newIconImage().setMaterialIcon(CardService.newMaterialIcon().setName('bookmark'))
				  )
				  .setTopLabel('Shoes size')
				  .setText(
					"42"
				  )
				)
			  .addWidget(
				CardService.newDecoratedText()
				  .setButton(
					CardService.newTextButton().setText("Edit").setOpenLink(CardService.newOpenLink().setUrl(gscBaseUrl + '/contact/'))
				  )
			  )
			  .addWidget(
				  CardService.newColumns()
					.addColumn(
					  CardService.newColumn()
						.setHorizontalSizeStyle(CardService.HorizontalSizeStyle.FILL_AVAILABLE_SPACE)
						.setHorizontalAlignment(CardService.HorizontalAlignment.CENTER)
						.setVerticalAlignment(CardService.VerticalAlignment.CENTER)
						.addWidget(CardService.newTextParagraph().setText("test"))
					)
				)
			)*/

		} else {

			let myButtonStyle = CardService.TextButtonStyle.BORDERLESS;

			let myButton = CardService.newTextButton()
				.setText("▼")
				.setTextButtonStyle(myButtonStyle)
				.setBackgroundColor('#ffffff')
				.setOnClickAction(CardService.newAction()
					.setFunctionName("handleContactDetailsSectionState"));

			let headSection = CardService.newDecoratedText()
				.setText("<b>Contact details</b>").setButton(myButton);

			let contactDetailsSection = CardService.newCardSection().addWidget(headSection);

			card.addSection(contactDetailsSection);

		}
	}
}

/**
 *
 * COMMENTS
 *
 */

function buildCommentsCard() {

	contactDataCall();

	const currentCommentsSectionState = userProperties.getProperty('commentsSectionState') || 'collapsed';

	if (currentCommentsSectionState === 'expanded') {

		let myButtonStyle = CardService.TextButtonStyle.BORDERLESS;

		let myButton = CardService.newTextButton()
			.setText("▲")
			.setTextButtonStyle(myButtonStyle)
			.setBackgroundColor('#ffffff')
			.setOnClickAction(CardService.newAction()
				.setFunctionName("handleCommentsSectionState"));

		let headSection = CardService.newDecoratedText()
			.setText("<b>Comments</b>").setButton(myButton);

		let contactDetailsSection = CardService.newCardSection().addWidget(headSection);

		card.addSection(contactDetailsSection);

		/*card.addSection(
			  CardService.newCardSection()
			  .addWidget(
				  CardService.newGrid()
					.addItem(CardService.newGridItem().setImage(
					  CardService.newImageComponent()
						.setImageUrl('https://lh3.googleusercontent.com/a-/ALV-UjWuRFt4I7frhomHUW5liX4tut8MjB1nYNPsaXhwaOZTKvrw3DbY')
						.setAltText('YOUR ALT TEXT')
						.setCropStyle(CardService.newImageCropStyle().setImageCropType(CardService.ImageCropType.CIRCLE))
					  ))
					.addItem(CardService.newGridItem().setTitle('test').setTextAlignment(CardService.HorizontalAlignment.START).setLayout(CardService.GridItemLayout.TEXT_BELOW))
					.setNumColumns(2)
				)
		  )*/

		if (googleContactResponse.getResponseCode() === 200) {

			googleContactResponse = JSON.parse(googleContactResponse.getContentText());

			hitCreateSessionAPI();

			let googleId = googleContactResponse.id;
			let contactCommentsUrl = gscBaseUrl + "/api/contact/" + googleId + "/comment";

			let contactCommentsCookieRetrieved = userProperties.getProperty('cookie');

			let contactCommentsResponse = UrlFetchApp.fetch(contactCommentsUrl, {
				"method": 'get',
				'contentType': 'application/json',
				"headers": { 'Cookie': contactCommentsCookieRetrieved }
			});

			contactCommentsResponse = JSON.parse(contactCommentsResponse.getContentText());

			const cardCommentsSection = CardService.newCardSection();

			if(contactCommentsResponse.commentResponses.length > 0){
				contactCommentsResponse.commentResponses.forEach( comment => {
					cardCommentsSection
						.addWidget(
							CardService.newDecoratedText()
								.setStartIcon(
									CardService.newIconImage()
										.setIconUrl(comment.pictureUrl)
										.setImageCropType(CardService.ImageCropType.CIRCLE)
								)
								.setTopLabel(comment.timestamp)
								.setText(comment.comment)
								.setWrapText(true)
						)
				})
			} else {
				cardCommentsSection.addWidget(
					CardService.newDecoratedText().setText('No comment found.')
				)
			}

			card.addSection(cardCommentsSection)
		}

		/*card.addSection(
		  CardService.newCardSection()
			.addWidget(
			  CardService.newDecoratedText()
				.setStartIcon(
				  CardService.newIconImage()
				  .setIconUrl("https://lh3.googleusercontent.com/a-/ALV-UjWuRFt4I7frhomHUW5liX4tut8MjB1nYNPsaXhwaOZTKvrw3DbY")
				  .setImageCropType(CardService.ImageCropType.CIRCLE)
				)
				.setTopLabel("<font color=\"#009900\">Mar 16 , 3:40 PM (AI generated)</font>")
				.setText(
				  "<font color=\"#009900\">Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</font>"
				)
			)
			.addWidget(
			  CardService.newDecoratedText()
				.setStartIcon(
				  CardService.newIconImage()
				  .setIconUrl("https://lh3.googleusercontent.com/a-/ALV-UjWuRFt4I7frhomHUW5liX4tut8MjB1nYNPsaXhwaOZTKvrw3DbY")
				  .setImageCropType(CardService.ImageCropType.CIRCLE)
				)
				.setTopLabel("Mar 16 , 3:40 PM")
				.setText(
				  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum."
				)
			)
			.addWidget(
				CardService.newDecoratedText()
				  .setButton(
					CardService.newTextButton().setText("Add a comment").setOpenLink(CardService.newOpenLink().setUrl(gscBaseUrl + '/contact/'))
				  )
			  )
		)*/

	} else {

		let myButtonStyle = CardService.TextButtonStyle.BORDERLESS;

		let myButton = CardService.newTextButton()
			.setText("▼")
			.setTextButtonStyle(myButtonStyle)
			.setBackgroundColor('#ffffff')
			.setOnClickAction(CardService.newAction()
				.setFunctionName("handleCommentsSectionState"));

		let headSection = CardService.newDecoratedText()
			.setText("<b>Comments</b>").setButton(myButton);

		let commentsSection = CardService.newCardSection().addWidget(headSection);

		card.addSection(commentsSection);

	}

}

/**
 *
 * OTHER RECIPIENTS
 *
 */

function buildOtherRecipientsCard() {

	const currentOtherRecipientsSectionState = userProperties.getProperty('otherRecipientsSectionState') || 'collapsed';

	if (currentOtherRecipientsSectionState === 'expanded') {

		let myButtonStyle = CardService.TextButtonStyle.BORDERLESS;

		let myButton = CardService.newTextButton()
			.setText("▲")
			.setTextButtonStyle(myButtonStyle)
			.setBackgroundColor('#ffffff')
			.setOnClickAction(CardService.newAction()
				.setFunctionName("handleOtherRecipientsSectionState"));

		let headSection = CardService.newDecoratedText()
			.setText("<b>Other recipients</b>").setButton(myButton);

		let contactDetailsSection = CardService.newCardSection().addWidget(headSection);

		card.addSection(contactDetailsSection);

		card.addSection(
			CardService.newCardSection()
				.addWidget(CardService.newTextParagraph().setText("Voici des informations supplémentaires visibles."))
				.addWidget(
					CardService.newDecoratedText()
						.setStartIcon(
							CardService.newIconImage()
								.setIconUrl("https://lh3.googleusercontent.com/a-/ALV-UjWuRFt4I7frhomHUW5liX4tut8MjB1nYNPsaXhwaOZTKvrw3DbY")
								.setImageCropType(CardService.ImageCropType.CIRCLE)
						)
						.setText("Stef")
						.setBottomLabel("CEO")
				)
				.addWidget(
					CardService.newDecoratedText()
						.setStartIcon(
							CardService.newIconImage()
								.setIconUrl("https://lh3.googleusercontent.com/a-/ALV-UjWuRFt4I7frhomHUW5liX4tut8MjB1nYNPsaXhwaOZTKvrw3DbY")
								.setImageCropType(CardService.ImageCropType.CIRCLE)
						)
						.setText("Stef")
						.setBottomLabel("CEO")
				)
				.addWidget(
					CardService.newDecoratedText()
						.setStartIcon(
							CardService.newIconImage()
								.setIconUrl("https://lh3.googleusercontent.com/a-/ALV-UjWuRFt4I7frhomHUW5liX4tut8MjB1nYNPsaXhwaOZTKvrw3DbY")
								.setImageCropType(CardService.ImageCropType.CIRCLE)
						)
						.setText("Stef")
						.setBottomLabel("CEO")
				)
		)

	} else {

		let myButtonStyle = CardService.TextButtonStyle.BORDERLESS;

		let myButton = CardService.newTextButton()
			.setText("▼")
			.setTextButtonStyle(myButtonStyle)
			.setBackgroundColor('#ffffff')
			.setOnClickAction(CardService.newAction()
				.setFunctionName("handleOtherRecipientsSectionState"));

		let headSection = CardService.newDecoratedText()
			.setText("<b>Other recipients</b>").setButton(myButton);

		let otherRecipientsSection = CardService.newCardSection().addWidget(headSection);

		card.addSection(otherRecipientsSection);

	}

}

/**
 *
 * CONTACT DETAILS SECTION STATES
 *
 */

function handleContactDetailsSectionState () {

	let currentContactDetailsSectionState = userProperties.getProperty('contactDetailsSectionState') || 'collapsed';  // Valeur par défaut 'collapsed'

	if (currentContactDetailsSectionState === 'expanded') {
		userProperties.setProperty('contactDetailsSectionState', 'collapsed');
	} else {
		userProperties.setProperty('contactDetailsSectionState', 'expanded');
	}

	return buildEmailContactsCard();

}

/**
 *
 * COMMENTS SECTION STATES
 *
 */

function handleCommentsSectionState () {

	let currentCommentsSectionState = userProperties.getProperty('commentsSectionState') || 'collapsed';  // Valeur par défaut 'collapsed'

	if (currentCommentsSectionState === 'expanded') {
		userProperties.setProperty('commentsSectionState', 'collapsed');
	} else {
		userProperties.setProperty('commentsSectionState', 'expanded');
	}

	return buildEmailContactsCard();

}

/**
 *
 * OTHER RECIPIENTS SECTION STATES
 *
 */

function handleOtherRecipientsSectionState () {

	let currentOtherRecipientsSectionState = userProperties.getProperty('otherRecipientsSectionState') || 'collapsed';  // Valeur par défaut 'collapsed'

	if (currentOtherRecipientsSectionState === 'expanded') {
		userProperties.setProperty('otherRecipientsSectionState', 'collapsed');
	} else {
		userProperties.setProperty('otherRecipientsSectionState', 'expanded');
	}

	return buildEmailContactsCard();

}

/**
 *
 * BUILD SECTIONS
 *
 */

function buildEmailContactsCard (props) {

	if(props !== undefined){
		if(props.e){
			userProperties.setProperty('emailEvent', JSON.stringify(props.e));
		}
	}

	//userProperties.setProperty('contactDetailsSectionState', 'collapsed');

	buildHeaderCard();
	buildLabelsListCard();
	buildContactDetailsCard();
	buildCommentsCard();
	//buildOtherRecipientsCard();

	return card.build();

}
