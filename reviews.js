// One entry per completed review. A paper may have no findings.
// Required fields: title, journal, year, doi, reviewer, reviewed,
// findings (an array of { title, summary }).
// reviewer: the AI system, and its version, that wrote the review.
// reviewed: the date the review was written, as YYYY-MM-DD.
// Optional: checked, what the editor checked before publication, in plain text.
//   Leave it out (or set false) when the editor did not check the review; the page then says "Not checked".
// Optional: id for a custom permanent path. Otherwise it is derived from the DOI.
export const reviews = [];
