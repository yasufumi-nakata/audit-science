// One entry per completed review. A paper may have no findings.
// Required fields: title, journal, year, doi, reviewer, checked, reviewed,
// findings (an array of { title, summary }).
// reviewer: the AI system, and its version, that wrote the review.
// checked: what a person checked before publication, in plain text. Write "None." when nobody checked it.
// reviewed: the date the review was written, as YYYY-MM-DD.
// Optional: id for a custom permanent path. Otherwise it is derived from the DOI.
export const reviews = [];
