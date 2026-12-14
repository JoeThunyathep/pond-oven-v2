// The shelf: the books that can be played, their levels and pages. Levels (1 to 30) and pages (1 to 6) are counted through all books; save.days and the server know only
// the level's number. A book is open when the one before it is finished, which the stars say by themselves, so a player who finished book 1 long ago finds book 2 open.
import { BOOK, PAGES as PAGES1 } from "./levels/book01.js?v=20261214r33";
import { BOOK2, PAGES2 } from "./levels/book02.js?v=20261214r33";

export const BOOKS = [BOOK, BOOK2];
export const LEVELS = BOOKS.flatMap((b) => b.levels);
export const PAGES = [...PAGES1, ...PAGES2];
export const BOOK1_END = BOOK.levels.length;
const first = (b) => b.levels[0].index, last = (b) => b.levels[b.levels.length - 1].index;
export const bookById = (id) => BOOKS.find((b) => b.id === id) || null;
export const bookOfLevel = (n) => BOOKS.find((b) => n <= last(b)) || BOOKS[BOOKS.length - 1];
export const bookOfPage = (p) => bookOfLevel(p * 5);
/** the book's pages as the player counts them: page 5 is page 1 of book 2 */
export const pagesOf = (b) => ({ from: Math.ceil(first(b) / 5), to: Math.ceil(last(b) / 5), count: b.levels.length / 5 });
export const pageInBook = (p) => p - pagesOf(bookOfPage(p)).from + 1;
export const isOpen = (b, days) => b === BOOKS[0] || (days?.[first(b) - 1] || 0) >= 1;
/** the last page the player can turn to */
export const lastPage = (days) => Math.max(...BOOKS.filter((b) => isOpen(b, days)).map((b) => pagesOf(b).to));
export const starsOf = (b, days) => b.levels.reduce((a, L) => a + Math.min(3, days?.[L.index] || 0), 0);
export const bookDone = (b, days) => b.levels.every((L) => days?.[L.index] >= 1);
