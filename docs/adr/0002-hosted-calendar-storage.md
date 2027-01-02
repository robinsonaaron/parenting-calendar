# Store Families and Calendars in a hosted database

The web application will use a hosted database as the authoritative store so a signed-in owner can access the same Family across devices and subscribers can retrieve the Published Calendar while the owner’s computer is offline. The web application and a future native iOS client will share the scheduling engine through a backend API. Family JSON remains useful for import, export, backups and local development.

Visitors can build and preview a Calendar before registering. Their schedule data stays on their device during the trial, so the browser must be able to calculate the preview locally. The [first browser release](../../.scratch/family-setup-and-regular-rotation/spec.md) keeps the trial in memory and discards it on leaving or refreshing. Saving permanently to the hosted service, publishing and sharing require a Calendar Owner account.
