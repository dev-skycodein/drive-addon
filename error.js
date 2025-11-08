function errorCard(ErrorMessage) {
    
    console.log("ErrorMessage: ", ErrorMessage);

    var card = CardService.newCardBuilder()
        .addSection(CardService.newCardSection()
            .addWidget(CardService.newTextParagraph()
                .setText(lang.textAddOnError)))
        .addSection(CardService.newCardSection()
            .addWidget(CardService.newTextParagraph()
                .setText(ErrorMessage))
        ).build();
    return card;
}