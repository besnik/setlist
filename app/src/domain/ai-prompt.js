// The AI prompt (product spec songs.md, "Bringing songs in (M11)", AI prompt): the
// prompt the New song form offers to copy into an AI chat, so the chat answers with a
// ChordPro text the form fills itself from. It is the code block of "The AI prompt"
// in docs/product/chordpro-contract.md, word for word, in English only; a unit test
// checks the two are the same, so a change of one is a change of the other.

/** The AI prompt, without a line break at its end. */
export const AI_PROMPT = `Convert the song in the attached photo, screenshot, PDF or text into ChordPro for the Setlist app.

Header — start with these lines, one per line; leave out a line whose value you do not know:
{title: <song title>}
{artist: <artist or band>}
{key: <key, e.g. Am — written like the chords of the song>}
{x_notation: <german, international or unknown>}
{x_source: <website name, e.g. akordy.sk>}

- x_notation: german when the song writes B natural as H (H, H7, Hm); international when it writes B natural as B and B flat as Bb; unknown when you cannot tell.
- x_source: only the domain of the website the song comes from, without https:// and without a path. Leave it out for a photo, a book or a PDF.

Body:
- Put every chord in square brackets right before the syllable it is played on: [G]Amazing [C]grace.
- Write the chords exactly as in the original (H stays H, Ami stays Ami). Do not transpose, simplify or add chords. If the original has no chords, write none.
- Copy the lyrics exactly: the same language, spelling and diacritics. Do not translate, correct or complete them.
- Mark verses with {start_of_verse} and {end_of_verse}, the chorus with {start_of_chorus} and {end_of_chorus}. Where the original only says to repeat the chorus (e.g. "Chorus", "R:", "Ref."), write {chorus}.
- Put notes such as "Capo 2" or "Repeat 2×" into {comment: …}.
- Use no other directives.

Answer with the ChordPro text only, in one code block, without any explanation.`;
