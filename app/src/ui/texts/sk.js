// The Slovak texts of the app (product spec languages.md): the keys of en.js, where the
// comments tell where each text shows. The words follow the table "Vocabulary" of the spec;
// the reader is addressed informally and no text guesses whether they are a man or a woman.
// Not written yet (T-264): the live room, Settings, import, export, sync, About, messages.

/** The texts that stay in English on purpose: the Slovak word is the same. */
export const keptInEnglish = Object.freeze([
  'common.setlistLine',
  'time.date',
  'video.title',
  'video.player',
  'addToSetlist.button',
  'songForm.text',
  'songForm.video',
  // The same lyrics as in English: a song the readers know, with chords that are right.
  'help.format.plain.example',
  'help.format.chordpro.example',
  'aiPrompt.label',
]);

export default {
  // Words shared by many screens.
  'common.back': 'Späť',
  'common.cancel': 'Zrušiť',
  'common.close': 'Zavrieť',
  'common.save': 'Uložiť',
  'common.delete': 'Vymazať',
  'common.remove': 'Odobrať',
  'common.done': 'Hotovo',
  'common.reload': 'Načítať znova',
  'common.copied': 'Skopírované',
  'common.play': 'Hrať',
  'common.continue': 'Pokračovať',
  'common.saveFailed': 'Zmenu sa nepodarilo uložiť. Úložisko zariadenia je plné alebo nedostupné.',
  'common.editSong': 'Upraviť pieseň',
  'common.tags': 'Tagy',
  'common.fullScreen': 'Celá obrazovka',
  'common.songs': { one: '{count} pieseň', few: '{count} piesne', other: '{count} piesní' },
  'common.setlists': { one: '{count} setlist', few: '{count} setlisty', other: '{count} setlistov' },
  'common.songsAndSetlists': '{songs} a {setlists}',
  'common.keepBoth': 'Ponechať obe',
  'common.version': 'Verzia {version}',
  'common.unknownArtist': 'Neznámy interpret',
  'common.selected': 'Vybrané: {count}',
  'common.noSongs': 'Zatiaľ žiadne piesne.',
  'common.noSongsFound': 'Nenašli sa žiadne piesne.',

  // Days and times.
  'time.todayAt': 'dnes o {time}',
  'time.tomorrowAt': 'zajtra o {time}',
  'time.dateAt': '{date} o {time}',
  'time.today': 'dnes {time}',
  'time.yesterday': 'včera {time}',

  // What is wrong with a typed value.
  'error.titleMissing': 'Zadaj názov.',
  'error.nameMissing': 'Zadaj názov.',
  'error.nicknameMissing': 'Zadaj prezývku.',
  'error.pinIncomplete': 'Zadaj 4 číslice PIN-u.',
  'error.tooLong': {
    one: 'Príliš dlhé: {count} znak, najviac {max}.',
    few: 'Príliš dlhé: {count} znaky, najviac {max}.',
    other: 'Príliš dlhé: {count} znakov, najviac {max}.',
  },
  'error.tooManyTags': { one: 'Najviac {count} tag.', few: 'Najviac {count} tagy.', other: 'Najviac {count} tagov.' },
  'error.tooManySongs': 'Príliš veľa piesní: {count}, najviac {max}.',
  'error.noFormat': 'Vyber formát.',
  'error.noNotation': 'Vyber zápis akordov.',
  'error.notYoutube': 'Toto nie je odkaz na YouTube.',

  // The backup reminder.
  'backup.label': 'Pripomienka zálohy',
  'backup.none': 'Zatiaľ žiadna záloha',
  'backup.last': { one: 'Posledná záloha: pred {count} dňom', few: 'Posledná záloha: pred {count} dňami', other: 'Posledná záloha: pred {count} dňami' },
  'backup.why': 'Zálohuj si piesne, nech máš ich kópiu aj mimo tohto zariadenia.',
  'backup.later': 'Teraz nie',
  'backup.now': 'Zálohovať',

  // The bar at the bottom.
  'tabs.label': 'Hlavná navigácia',
  'tabs.songs': 'Piesne',
  'tabs.setlists': 'Setlisty',
  'tabs.band': 'Kapela',

  // The menu behind the button with three dots.
  'menu.more': 'Ďalšie možnosti',
  'menu.importFile': 'Importovať súbor',
  'menu.exportSongs': 'Exportovať piesne',
  'menu.exportSetlists': 'Exportovať setlisty',
  'menu.backUp': 'Zálohovať všetko',
  'menu.settings': 'Nastavenia',
  'menu.about': 'O aplikácii Setlist',
  'menu.startLiveRoom': 'Spustiť live room',
  'menu.exportSetlist': 'Exportovať setlist',
  'menu.exportSong': 'Exportovať pieseň',
  'menu.printSong': 'Vytlačiť pieseň',

  // Search and the filter by tag.
  'search.placeholder': 'Názov, interpret, tag',
  'search.label': 'Hľadať piesne',
  'tagFilter.label': 'Filtrovať podľa tagu',

  // The Songs screen.
  'songs.add': 'Pridať pieseň',
  'songs.shownOfAll': '{shown} z {all}',
  'songs.empty.title': 'Zatiaľ žiadne piesne',
  'songs.empty.text': 'Pridaj svoju prvú pieseň alebo importuj súbor z predchádzajúceho exportu.',
  'songs.noMatch.title': 'Žiadna pieseň pre „{text}“',
  'songs.noMatch.titleInTag': 'Žiadna pieseň pre „{text}“ s tagom „{tag}“',
  'songs.noMatch.text': 'Hľadá sa v názvoch, interpretoch a tagoch.',
  'songs.noMatch.clear': 'Zrušiť hľadanie',

  // The Setlists screen.
  'setlists.new': 'Nový setlist',
  'setlists.create': 'Vytvoriť',
  'setlists.name': 'Názov',
  'setlists.empty.title': 'Zatiaľ žiadne setlisty',
  'setlists.empty.text': 'V setliste sú piesne jedného koncertu v poradí, v akom ich hráš.',
  'setlists.playSetlist': 'Hrať: {name}',
  'setlists.continueSetlist': 'Pokračovať: {name}',

  // The Setlist screen.
  'setlist.back': 'Späť na setlisty',
  'setlist.addSongs': 'Pridať piesne',
  'setlist.empty.title': 'Zatiaľ žiadne piesne',
  'setlist.empty.text': 'Vyber piesne zo svojej knižnice v poradí, v akom ich hráš.',

  // Edit setlist.
  'setlistEdit.title': 'Upraviť setlist',
  'setlistEdit.back': 'Späť na setlist',
  'setlistEdit.rename': 'Premenovať setlist',
  'setlistEdit.noSongs': 'V tomto setliste nie sú žiadne piesne.',
  'setlistEdit.remove': 'Odobrať zo setlistu',
  'setlistEdit.moveUp': 'Posunúť vyššie',
  'setlistEdit.moveDown': 'Posunúť nižšie',
  'setlistEdit.delete': 'Vymazať setlist',
  'setlistEdit.delete.question': 'Vymazať „{name}“?',
  'setlistEdit.delete.text': 'Piesne zostanú v tvojej knižnici.',

  // The screen that chooses the songs of a setlist.
  'songPicker.title': 'Vybrať piesne',

  // The bar at the top of the Song view and play mode.
  'stage.columns': 'Stĺpce',
  'stage.textSize': 'Veľkosť textu',
  'stage.smallerText': 'Menší text',
  'stage.largerText': 'Väčší text',

  // The song on the Song view and in play mode.
  'song.printedKey': 'Tónina:',
  'song.source': 'Zdroj: {source}',
  'song.moreTags': { one: 'Zobraziť ešte {count} tag', few: 'Zobraziť ešte {count} tagy', other: 'Zobraziť ešte {count} tagov' },
  'songNote.more': 'Viac',
  'songNote.less': 'Menej',

  // The panel below the key of a song.
  'transpose.title': 'Transponovať',
  'transpose.down': 'Transponovať nižšie',
  'transpose.up': 'Transponovať vyššie',
  'transpose.originalKey': 'pôvodná tónina',
  'transpose.semitones': { one: '{shift} poltón', few: '{shift} poltóny', other: '{shift} poltónov' },
  'transpose.reset': 'Vrátiť',
  'transpose.resetTo': 'Vrátiť na {key}',

  // Chords the app cannot read.
  'unreadable.chord': 'Nedá sa transponovať',
  'unreadable.name': 'Akordy, ktoré sa nedajú transponovať',
  'unreadable.nameWithCount': 'Akordy, ktoré sa nedajú transponovať: {count}',
  'unreadable.heading': {
    one: '{count} akord sa nedá transponovať',
    few: '{count} akordy sa nedajú transponovať',
    other: '{count} akordov sa nedá transponovať',
  },
  'unreadable.key': 'Tónina {key}',
  'unreadable.hint.international': 'V medzinárodnom zápise H nie je názov tónu.',
  // Slovak musicians call B flat "B", the very letter the sentence explains, so it says "lowered H".
  'unreadable.hint.german': 'V nemeckom zápise už samotné B znamená znížené H.',
  'unreadable.hint.unknown': { one: 'Aplikácia tento akord nepozná.', few: 'Aplikácia tieto akordy nepozná.', other: 'Aplikácia tieto akordy nepozná.' },
  'unreadable.fixInEdit': { one: 'Oprav ho cez Upraviť pieseň.', few: 'Oprav ich cez Upraviť pieseň.', other: 'Oprav ich cez Upraviť pieseň.' },
  'unreadable.switchToInternational': 'Prepnúť na medzinárodný',
  'unreadable.switchToGerman': 'Prepnúť na nemecký',

  // The video of a song.
  'video.openInYoutube': 'Otvoriť v YouTube',
  'video.play': 'Prehrať video',
  'video.playTitle': 'Prehrať video: {title}',
  'video.offline': 'Video potrebuje pripojenie na internet.',

  // Add to setlist in the Song view.
  'addToSetlist.title': 'Pridať do setlistu',
  'addToSetlist.noSetlists': 'Zatiaľ žiadne setlisty. Vytvor si ich na obrazovke {screen}.',
  'addToSetlist.full': '{songs} · plný',

  // Play mode: the bar at the bottom.
  'play.label': 'Hranie',
  'play.previous': 'Predchádzajúca pieseň',
  'play.next': 'Ďalšia pieseň',
  'play.nextSong': 'Ďalšia: {title}',
  'play.end': 'Koniec setlistu',

  // New song and Edit song: the form.
  'songForm.new': 'Nová pieseň',
  'songForm.title': 'Názov',
  'songForm.artist': 'Interpret',
  'songForm.key': 'Tónina',
  'songForm.key.example': 'napr. Am',
  'songForm.format': 'Formát',
  'songForm.notation': 'Zápis akordov',
  'songForm.note': 'Súkromná poznámka',
  'songForm.note.example': 'napr. capo 3, pomalšie intro',
  'songForm.note.hint': 'Nepovinné. Do miestnosti (Live room) sa neposiela, ale je súčasťou exportu a syncu piesne.',
  'songForm.source': 'Zdroj',
  'songForm.source.hint': 'Nepovinné, napr. názov webu',
  'songForm.video.hint': 'Nepovinné, odkaz na YouTube, napr. https://youtu.be/…',
  'songForm.fromText': 'z textu',
  'songForm.idLine': 'ID {id} · pridaná {added}',
  'songForm.idLineEdited': 'ID {id} · pridaná {added} · upravená {edited}',
  'songForm.saveFailed': 'Pieseň sa nepodarilo uložiť. Úložisko zariadenia je plné alebo nedostupné. Tvoj text je stále tu — skopíruj si ho na bezpečné miesto.',
  'songForm.deleteFailed': 'Pieseň sa nepodarilo vymazať. Úložisko zariadenia je plné alebo nedostupné. Tvoj text je stále tu — skopíruj si ho na bezpečné miesto.',
  'songForm.delete': 'Vymazať pieseň',
  'songForm.delete.question': 'Vymazať „{title}“?',
  'songForm.delete.text': 'Toto sa nedá vrátiť späť.',
  'songForm.discard.question': 'Zahodiť zmeny?',
  'songForm.discard.keep': 'Upravovať ďalej',
  'songForm.discard': 'Zahodiť',
  'songForm.draft.title': 'Neuložené zmeny',
  'songForm.draft.edited': 'Táto pieseň má zmeny, ktoré ešte nie sú uložené.',
  'songForm.draft.new': 'Máš rozpísanú novú pieseň, ktorá ešte nie je uložená.',
  'songForm.draft.continue': 'Pokračovať v úprave',

  // The formats of a song's text.
  'format.plain': 'Akordy nad textom',

  // The chord notations: "medzinárodný" and "nemecký" belong to "zápis".
  'notation.international.choice': 'Medzinárodný — B, Bb',
  'notation.german.choice': 'Nemecký — H, B',
  'notation.unknown.choice': 'Neviem — akordy zostanú, ako sú napísané',
  'notation.international': 'Medzinárodný',
  'notation.german': 'Nemecký',
  'notation.unknown': 'Neviem',

  // The help of Format and Notation. The notes are named as Slovak musicians do: H, and "lowered H" for B flat.
  'help.name': 'Pomocník: {title}',
  'help.format.plain': '{name} — riadok akordov nad každým riadkom textu, ako na väčšine webov s piesňami:',
  'help.format.chordpro': '{name} — akordy v hranatých zátvorkách tesne pred slabikou, ku ktorej patria. Akordy zostanú pri svojich slabikách, aj keď sa riadok na malej obrazovke zalomí:',
  'help.format.directives': 'V ChordPro označujú {sov} a {eov} slohu, {soc} a {eoc} refrén a {comment} pridá komentár.',
  'help.notation.intro': 'Ktoré písmeno znamená v tejto piesni ktorý akord:',
  'help.notation.international': '{name} — {b} je H, {bb} je znížené H. Používa sa v anglických spevníkoch.',
  'help.notation.german': '{name} — {h} je H, {b} je znížené H. Používa sa v slovenských, českých a nemeckých spevníkoch.',
  'help.notation.unknown': '{name} — vyber, ak si zápisom nemáš istotu. Akordy sa vždy zobrazia tak, ako sú napísané.',
  'help.notation.why': 'Podľa zápisu aplikácia vie, čo znamená {b}, keď pieseň transponuje alebo keď ukazuje jej akordy v zápise zvolenom v Nastaveniach.',

  // The Tags field of the song form.
  'tagField.ofSong': 'Tagy tejto piesne',
  'tagField.placeholder': 'Pridať tag',
  'tagField.add': 'Pridať',
  'tagField.suggested': 'Navrhované tagy',
  'tagField.addTag': 'Pridať tag {tag}',
  'tagField.removeTag': 'Odobrať tag {tag}',

  // The block above the fields of New song.
  'startBlock.title': 'Vlož pieseň',
  'startBlock.text': 'Skopíruj text vo formáte ChordPro a vlož ho sem. Polia sa vyplnia samy.',
  'startBlock.paste': 'Vložiť zo schránky',
  'startBlock.pasteAgain': 'Vložiť znova',
  'startBlock.undo': 'Vrátiť vloženie',
  'startBlock.byHand': 'alebo vyplň pieseň ručne',
  'startBlock.typed': 'Text piesne je vo formulári.',
  'startBlock.pasted': 'Text je vložený. Vyplnené: {fields}.',
  'startBlock.pastedNothing': 'Text je vložený. Nebolo čo vyplniť.',
  'startBlock.fromFile': 'Text je zo súboru. Vyplnené: {fields}.',
  'startBlock.fromFileNothing': 'Text je zo súboru. Nebolo čo vyplniť.',
  'startBlock.clipboardEmpty': 'Schránka je prázdna. Najprv skopíruj text piesne.',
  'startBlock.clipboardFailed': 'Zo schránky sa nič nevložilo. Ťukni znova alebo vlož text do poľa {field}.',
  'startBlock.replace.question': 'Nahradiť text?',
  'startBlock.replace.text': 'Vložený text nahradí terajší text piesne.',
  'startBlock.replace': 'Nahradiť',

  // The window with the prompt for an AI chat.
  'aiPrompt.open': 'Nemáš ChordPro? Použi prompt pre AI',
  'aiPrompt.title': 'Prompt pre AI',
  'aiPrompt.text': 'Skopíruj tento prompt do chatu s AI spolu s fotkou, PDF alebo textom piesne. Potom skopíruj odpoveď a ťukni na „{button}“.',
  'aiPrompt.copy': 'Skopírovať do schránky',
  'aiPrompt.copyFailed': 'Nepodarilo sa skopírovať. Označ prompt a skopíruj ho ručne.',
};
