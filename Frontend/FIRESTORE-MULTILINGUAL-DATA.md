# Roy Bari — multilingual Firestore data

The site supports English (`en`), Bengali (`bn`) and Hindi (`hi`). UI labels are translated by `translations.js`. Firebase/Firestore content now uses `SiteI18n.pick(data, "field")` in the page scripts.

## Add translations to Firestore

Keep the existing English field so older records and the English language continue to work. Add language suffixes for Bengali and Hindi for each visitor-facing text field.

Example document in `events`:

```json
{
  "title": "Durga Puja",
  "title_bn": "দুর্গাপুজো",
  "title_hi": "दुर्गा पूजा",
  "description": "Annual Durga Puja celebration",
  "description_bn": "বার্ষিক দুর্গাপুজো উদযাপন",
  "description_hi": "वार्षिक दुर्गा पूजा उत्सव",
  "location": "Nohari",
  "location_bn": "নোহারি",
  "location_hi": "नोहारी"
}
```

Apply the same pattern to visitor-facing fields such as `name`, `description`, `details`, `story`, `content`, `category`, `address`, `parking`, `railOne`, `railTwo`, `guide`, `visitorGuide`, `timings`, `pujaTimings`, `person`, `about`, `caption`, `summary`, and `bio`, wherever those fields exist in a collection.

## Important notes

- Add the suffixed fields to the relevant documents in Firestore; code cannot automatically translate text stored only in English.
- If a translation is missing, the original English field is used as a fallback.
- Images, URLs, phone numbers, dates, timestamps and other non-language data should generally remain shared across languages.
- Switching language reloads the current page so Firebase-backed data is fetched and rendered in the selected language. Save any form in progress before changing languages.
- Check every collection and field used by your admin dashboard; this ZIP contains the public frontend, not the admin panel.
