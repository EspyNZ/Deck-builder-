# Talambh games

Two games set in Talambh. Play them at https://espynz.github.io/talambh-games/

## Heroes of Talambh

A demo of a real-time strategy game in pixel art, open to anyone: https://espynz.github.io/talambh-games/heroes/

The files are in `heroes/`. It is plain JavaScript with no build step.

## Cathair

A password-protected playtest build of a co-op deckbuilding card game: https://espynz.github.io/talambh-games/cards/

Open the link on each phone and enter the group password. One phone hosts a game and gets a 4 letter room code; the others join with that code. Phones connect directly to each other using PeerJS (MIT licence).

The page is encrypted with StatiCrypt, so this repository holds only the encrypted file.

The classic version is at https://espynz.github.io/talambh-games/cards/classic.html (also linked from Cathair's start screen).

The files are in `cards/`. The `index.html` at the top of the repository is the menu for both games.
