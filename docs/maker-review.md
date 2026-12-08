# Submit Workshop review drafts

Open **Model review drafts** in Workshop, or make a review in the globe’s **Maker Tools (This Device)**. Use **Download review drafts** to export model and battle reviews, globe placement trims and saved site plans. The download contains the changed fields for each record. A JSON `null` removes the named field.

On a branch from current `main`, open the latest `public/data/model-review.json`. Apply only the exported fields by record key, and compare any overlapping edits before changing them. Preserve other keys and fields. Commit the resulting review file, inspect the diff, and open a pull request. The downloaded file is a set of edits, so keep it outside `public/data/`. The deployed review file determines what visitors see.

Drafts can accumulate on the device across sessions and downloading leaves them available for further edits. For a subsequent PR, review the export against the latest published file and use the fields intended for that submission.

The site removes the former maker credential from this browser’s storage when it loads. Anyone who previously entered a repository write token can revoke it in GitHub settings when it is no longer needed. [Personal access tokens](https://github.com/settings/personal-access-tokens)
