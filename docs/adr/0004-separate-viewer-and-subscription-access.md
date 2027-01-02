# Manage web access and calendar subscriptions independently

The Calendar Owner can grant, expire or revoke access to the [Published Calendar](0003-separate-saving-from-publishing.md) independently for each recipient and delivery method. Calendar Viewers have read-only access after verifying their invited email address without a password or paid account. External apps use individual subscription URLs that can be forwarded, so treat each URL as a credential and explain that anyone holding it may read the feed.

## Visibility

Preview each recipient’s view before granting access. Show assignments, Exchange times and Holiday names by default, subject to the subscription filter. Parent names are configurable. Hide Children’s names, One-Time Change descriptions, summaries and rule explanations by default. Drafts and publication history stay private to the owner.

Offer optional publication emails linking to a review of changes within the recipient’s permissions. Omit sensitive schedule details from email. External calendar apps control when they refresh.

## Withdrawal

After withdrawal, require the owner to explicitly select which previous recipients regain access when republishing. Keep revoked access revoked. This prevents a corrected publication from silently restoring unintended access.
