// The sample setlists (product spec setlists.md, "Sample setlist"): the sample
// songs (data/sample-songs.js) in two short sets. data/database.js writes it
// as an ordinary setlist on the very first start only (a new install, together with
// the sample songs) and again when the user resets the data (settings.md), created and
// changed at the fixed old time SAMPLE_TIME (sync.md); the setlist repository shows it from memory
// when the browser does not allow storage.

/** @type {Omit<import('../domain/setlists.js').Setlist, 'createdAt' | 'updatedAt'>[]} */
export const SAMPLE_SETLISTS = [
  {
    id: 'sample-setlist',
    name: 'Sample setlist',
    songIds: ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints', 'sample-a-od-presova'],
  },
  {
    id: 'sample-campfire-evening',
    name: 'Campfire evening',
    songIds: ['sample-oh-susanna', 'sample-tece-voda-tece', 'sample-shenandoah', 'sample-tancuj-tancuj-vykrucaj'],
  },
];
